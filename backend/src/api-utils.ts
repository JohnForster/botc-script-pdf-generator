import { NetworkPayload, ParsedScript } from "botc-character-sheet";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const isServerless =
  !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;

export const MAX_PAYLOAD_SIZE = 500 * 1024; // 500KB
export const MAX_CHARACTERS = 100;

export const API_KEY = process.env.PDF_API_KEY;

export function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (origin.includes("localhost") || origin.includes("127.0.0.1")) return true;
  if (origin === "https://fancy.ravenswoodstudio.xyz") return true;
  if (origin === "https://pdf.ravenswoodstudio.xyz") return true;
  if (origin.endsWith(".vercel.app")) return true;
  return false;
}

async function launchBrowser() {
  if (isServerless) {
    return puppeteer.launch({
      args: [...chromium.args, "--hide-scrollbars", "--disable-web-security"],
      executablePath: await chromium.executablePath(),
      headless: "shell",
      ignoreHTTPSErrors: true,
    });
  } else {
    const puppeteerModule = await import("puppeteer");
    const puppeteer = puppeteerModule.default;

    return puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-web-security",
        // Match production (@sparticuz/chromium), which must run Chromium in
        // single-process mode, so process-model bugs show up locally too.
        "--single-process",
        "--no-zygote",
      ],
    });
  }
}

type Browser = Awaited<ReturnType<typeof launchBrowser>>;
type BrowserPage = Awaited<ReturnType<Browser["newPage"]>>;

// The browser is cached at module scope so that warm invocations of the
// serverless function reuse it instead of launching Chromium again.
//
// NOTE: Chromium runs with --single-process, where creating pages in a new
// browser context (createBrowserContext) crashes the browser, and closing the
// last open page shuts it down. So requests use pages in the default context,
// and the blank page Chromium starts with is never closed.
let browserPromise: Promise<Browser> | null = null;
let cachedBrowser: Browser | null = null;

/** Errors that mean the browser itself is dead, not just this request. */
const BROWSER_DEAD_ERROR = /Target closed|Connection closed|Session closed/i;

function discardBrowser(browser: Browser) {
  // Only clear the cache if another request hasn't already replaced it.
  if (cachedBrowser === browser) {
    cachedBrowser = null;
    browserPromise = null;
  }
  browser.close().catch(() => {});
}

async function getBrowser(): Promise<Browser> {
  if (browserPromise) {
    const browser = await browserPromise.catch(() => null);
    if (browser?.connected) {
      console.log("Reusing warm browser");
      return browser;
    }
  }
  const startTime = Date.now();
  const launch = launchBrowser();
  browserPromise = launch;
  try {
    const browser = await launch;
    console.log(`Launched browser in ${Date.now() - startTime} ms`);
    if (browserPromise === launch) cachedBrowser = browser;
    browser.once("disconnected", () => discardBrowser(browser));
    return browser;
  } catch (error) {
    if (browserPromise === launch) browserPromise = null;
    throw error;
  }
}

/**
 * Runs `fn` with a fresh page, then closes the page. If the cached browser
 * turns out to be dead (e.g. the instance was frozen between invocations), it
 * relaunches Chromium and retries once.
 */
export async function withPage<T>(
  fn: (page: BrowserPage) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const browser = await getBrowser();
    let page: BrowserPage | null = null;
    try {
      page = await browser.newPage();
      return await fn(page);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const browserDead =
        !browser.connected || BROWSER_DEAD_ERROR.test(message);
      if (browserDead) discardBrowser(browser);
      if (browserDead && attempt === 1) {
        console.warn("Browser died mid-request, relaunching:", message);
        page = null;
        continue;
      }
      throw error;
    } finally {
      await page?.close().catch(() => {});
    }
  }
}

// Fonts and images from frontend/public are bundled with the serverless
// function (see `includeFiles` in vercel.json), so Chromium can load them from
// disk instead of fetching them over the network from the frontend origin.
// Where the bundled files end up varies by platform, so check several places.
const moduleDir = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR_CANDIDATES = [
  ...new Set([
    join(moduleDir, "../../frontend/public"), // this file is backend/src/*
    join(moduleDir, "../frontend/public"), // if bundled into api/*
    join(process.cwd(), "frontend/public"), // cwd is the project root
    join(process.cwd(), "../frontend/public"), // local dev (cwd is backend/)
    ...(process.env.LAMBDA_TASK_ROOT
      ? [join(process.env.LAMBDA_TASK_ROOT, "frontend/public")]
      : []),
  ]),
];
const publicDir = PUBLIC_DIR_CANDIDATES.find((dir) =>
  existsSync(join(dir, "fonts")),
);
if (publicDir) {
  console.log(`Serving bundled assets from ${publicDir}`);
} else {
  console.warn(
    `Bundled assets not found (cwd ${process.cwd()}). Checked:\n  ${PUBLIC_DIR_CANDIDATES.join("\n  ")}`,
  );
}

const BUNDLED_PREFIXES = ["/fonts/", "/images/"];

const CONTENT_TYPES: Record<string, string> = {
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

// Limits on resources fetched from user-supplied URLs (custom fonts, character
// icons, logos), so a huge or slow file can't exhaust the function's memory,
// time or bandwidth.
const MAX_RESOURCE_BYTES = 20 * 1024 * 1024;
const MAX_TOTAL_BYTES = 60 * 1024 * 1024; // per render
const RESOURCE_TIMEOUT_MS = 15_000;
// Decoded size guard against "decompression bombs": small files with enormous
// dimensions that need gigabytes of memory once Chromium decodes them.
const MAX_IMAGE_PIXELS = 50_000_000;

class ResourceRejected extends Error {}

/**
 * Downloads `url`, aborting as soon as it exceeds MAX_RESOURCE_BYTES, the
 * render's shared byte budget is spent, or it takes longer than
 * RESOURCE_TIMEOUT_MS. Every byte received counts against `budget`, including
 * bytes of downloads that are then rejected, so it bounds actual bandwidth.
 */
async function fetchCapped(url: string, budget: { used: number }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RESOURCE_TIMEOUT_MS);
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const response = await fetch(url, { signal: controller.signal });
    const declared = Number(response.headers.get("content-length"));
    if (declared > MAX_RESOURCE_BYTES) {
      throw new ResourceRejected(`declared size ${declared} bytes`);
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    reader = response.body?.getReader();
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      budget.used += value.byteLength;
      if (size > MAX_RESOURCE_BYTES) {
        throw new ResourceRejected(`exceeded ${MAX_RESOURCE_BYTES} bytes`);
      }
      if (budget.used > MAX_TOTAL_BYTES) {
        throw new ResourceRejected(`render exceeded ${MAX_TOTAL_BYTES} bytes`);
      }
      chunks.push(value);
    }
    return {
      status: response.status,
      contentType:
        response.headers.get("content-type") ?? "application/octet-stream",
      body: Buffer.concat(chunks),
    };
  } finally {
    clearTimeout(timer);
    // If we stopped early, close the connection so the server stops sending.
    reader?.cancel().catch(() => {});
    controller.abort();
  }
}

/** Rejects raster images whose decoded size would be excessive. */
async function checkImageDimensions(body: Buffer, contentType: string) {
  if (!contentType.startsWith("image/") || contentType.includes("svg")) return;
  let pixels: number;
  try {
    const {
      width = 0,
      height = 0,
      pages = 1,
    } = await sharp(body, {
      limitInputPixels: false,
    }).metadata();
    pixels = width * height * pages;
  } catch {
    return; // Format sharp can't read; the byte cap still applies
  }
  if (pixels > MAX_IMAGE_PIXELS) {
    throw new ResourceRejected(`image too large (${pixels} pixels)`);
  }
}

/**
 * Intercepts every request the page makes:
 * - `${assetBase}/fonts/*` and `${assetBase}/images/*` are served from the
 *   bundled copy of frontend/public when present.
 * - Other http(s) requests (e.g. custom fonts and character icons) are fetched
 *   by the server with size, time and image-dimension limits.
 * - Everything else (file:, ftp:, non-GET, ...) is blocked.
 */
export async function serveBundledAssets(page: BrowserPage, assetBase: string) {
  const root = publicDir;
  let served = 0;
  const budget = { used: 0 };
  await page.setRequestInterception(true);
  page.on("request", async (request) => {
    if (request.isInterceptResolutionHandled()) return;
    const url = request.url();
    const parsed = URL.canParse(url) ? new URL(url) : null;

    if (parsed?.protocol === "data:" || parsed?.protocol === "blob:") {
      request.continue();
      return;
    }
    if (
      !parsed ||
      !["http:", "https:"].includes(parsed.protocol) ||
      request.method() !== "GET"
    ) {
      console.warn(`Blocked request: ${request.method()} ${url}`);
      request.abort("blockedbyclient").catch(() => {});
      return;
    }

    const path = decodeURIComponent(parsed.pathname);
    const isAssetPath = BUNDLED_PREFIXES.some((prefix) =>
      path.startsWith(prefix),
    );
    if (isAssetPath && root && url.startsWith(assetBase + "/")) {
      const filePath = normalize(join(root, path));
      if (filePath.startsWith(root + sep) && existsSync(filePath)) {
        served++;
        request
          .respond({
            status: 200,
            contentType:
              CONTENT_TYPES[extname(filePath).toLowerCase()] ??
              "application/octet-stream",
            headers: { "Access-Control-Allow-Origin": "*" },
            body: readFileSync(filePath),
          })
          .catch(() => {});
        return;
      }
      console.warn(`Asset not in bundle, using network: ${url}`);
    }

    try {
      const resource = await fetchCapped(url, budget);
      await checkImageDimensions(resource.body, resource.contentType);
      await request.respond({
        status: resource.status,
        contentType: resource.contentType,
        headers: { "Access-Control-Allow-Origin": "*" },
        body: resource.body,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`Rejected resource ${url}: ${reason}`);
      request
        .abort(error instanceof ResourceRejected ? "blockedbyclient" : "failed")
        .catch(() => {});
    }
  });
  page.once("load", () =>
    console.log(
      `Served ${served} bundled assets, fetched ${(budget.used / 1048576).toFixed(1)} MB`,
    ),
  );
}

export function corsHeaders(origin: string | null): HeadersInit {
  if (!origin || !isAllowedOrigin(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-API-Key",
  };
}

export function jsonResponse(
  data: object,
  status: number,
  origin: string | null,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders(origin),
    },
  });
}

export function validateScript(script: ParsedScript): void {
  if (!script || !script.characters || !script.characters.length) {
    throw new Error("Invalid script format");
  }

  const characterCount = script.characters.filter(
    (el: any) =>
      typeof el === "string" || (typeof el === "object" && el.id !== "_meta"),
  ).length;

  if (characterCount > MAX_CHARACTERS) {
    throw new Error(`Too many characters. Maximum is ${MAX_CHARACTERS}`);
  }
}

export async function handleApiRequest(
  request: Request,
  handler: (body: NetworkPayload, origin: string | null) => Promise<Response>,
): Promise<Response> {
  const origin = request.headers.get("origin");
  const originAllowed = isAllowedOrigin(origin);
  console.log("origin, isAllowedOrigin:", origin, originAllowed);

  // Handle CORS preflight
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders(origin),
    });
  }

  // Only allow POST requests
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, origin);
  }

  // Check origin
  if (origin && !originAllowed) {
    return jsonResponse({ error: "Forbidden: Invalid origin" }, 403, origin);
  }

  // Optional API key check
  if (API_KEY && request.headers.get("x-api-key") !== API_KEY) {
    return jsonResponse(
      { error: "Unauthorized: Invalid API key" },
      401,
      origin,
    );
  }

  try {
    const body = (await request.json()) as NetworkPayload;

    // Validate payload size
    const payloadSize = JSON.stringify(body).length;
    if (payloadSize > MAX_PAYLOAD_SIZE) {
      return jsonResponse(
        {
          error: `Payload too large. Maximum size is ${MAX_PAYLOAD_SIZE / 1024}KB`,
        },
        413,
        origin,
      );
    }

    try {
      validateScript(body.script);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown Error";
      return new Response(message, {
        status: 400,
        headers: corsHeaders(origin),
      });
    }

    return await handler(body, origin);
  } catch (error) {
    console.error("API request error:", error);
    return jsonResponse(
      {
        error: "Request failed",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      500,
      origin,
    );
  }
}
