import { useState, useEffect } from "preact/hooks";

const CHECK_DELAY_MS = 500;

const CORS_MESSAGE =
  "Failed to load custom font. The URL might be incorrect, or the server has not allowed this font to be loaded by other websites.";

/**
 * Fetches a custom font URL to check that it can actually be used, returning
 * a user-friendly error message if not. The sheet loads the font through CSS
 * `@font-face`, which fails silently, so without this check a blocked font
 * just falls back to the default with no explanation.
 */
export function useFontLoadError(url: string): string | null {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    if (!url) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      let response: Response;
      try {
        response = await fetch(url, { signal: controller.signal });
      } catch {
        if (controller.signal.aborted) return;
        // fetch() rejects without detail on CORS failures (including 4xx
        // responses that lack CORS headers), which is the common case here.
        setError(CORS_MESSAGE);
        return;
      }

      if (!response.ok) {
        setError(
          `Failed to load custom font. The server responded with an error (${response.status}). Check the URL is correct.`,
        );
        return;
      }

      try {
        const data = await response.arrayBuffer();
        await new FontFace("FontLoadCheck", data).load();
      } catch {
        if (controller.signal.aborted) return;
        setError(
          "Failed to load custom font. The file at this URL doesn't appear to be a valid font.",
        );
      }
    }, CHECK_DELAY_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url]);

  return error;
}
