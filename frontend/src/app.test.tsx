import { describe, test, expect, mock, beforeEach } from "bun:test";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/preact";
import JSON5 from "json5";
import type { Script } from "botc-script-checker";
import { App } from "./app";
import { logTransFlagMock, logUsageMock } from "./test/setup";
import {
  makeEntry,
  makeScript,
  metaOf,
  readLibrary,
  readStoredOptions,
  readStoredScript,
  writeLibrary,
} from "./test/fixtures";
import { TITLE_FONT_DEFAULTS } from "./types/options";
import type { SavedScript } from "./hooks/useSavedScripts";

function editorScript(): Script {
  const textarea = document.querySelector<HTMLTextAreaElement>(
    ".script-editor-textarea",
  );
  if (!textarea) throw new Error("Script editor not rendered");
  return JSON5.parse(textarea.value);
}

const saveButton = () => document.querySelector<HTMLElement>(".save-button")!;

/** The open collapsible section with this title, to scope label queries */
function section(title: string): HTMLElement {
  const header = screen
    .getAllByRole("button", { name: title })
    .find((el) => el.classList.contains("collapsible-header"));
  if (!header) throw new Error(`No section titled ${title}`);
  return header.closest(".collapsible-section") as HTMLElement;
}

const sizingSelect = () =>
  within(section("Character Sheet")).getByLabelText(
    "Sizing",
  ) as HTMLSelectElement;

/** Pastes text anywhere on the page, like ctrl/cmd+V */
function paste(text: string) {
  const event = new Event("paste", { bubbles: true });
  Object.defineProperty(event, "clipboardData", {
    value: { getData: () => text },
  });
  document.dispatchEvent(event);
}
const isSaveGlowing = () => saveButton().classList.contains("glow");

function setUrl(search: string, path = "/") {
  window.history.replaceState(null, "", `${path}${search}`);
}

function scriptParam(script: Script) {
  return `script=${encodeURIComponent(JSON.stringify(script))}`;
}

async function loadExample() {
  fireEvent.click(screen.getByRole("button", { name: "Load Example Script" }));
  await screen.findByRole("button", { name: "Generate PDF" });
}

async function openLibrary() {
  const button =
    document.querySelector<HTMLElement>(".library-button") ??
    screen.getByRole("button", { name: /Open Library/ });
  fireEvent.click(button);
  return screen.findByRole("heading", { name: "Library" });
}

/** Opens the library and imports a .botcscripts file through the UI */
async function importLibraryFile(
  entries: SavedScript[],
  mode: "merge" | "replace",
) {
  if (!document.querySelector(".saved-scripts-panel")) await openLibrary();
  const file = new File(
    [
      JSON.stringify({
        format: "botcscripts",
        version: 1,
        exportedAt: new Date().toISOString(),
        scripts: entries.map((e) => ({
          ...e,
          savedAt: new Date(e.savedAt).toISOString(),
        })),
      }),
    ],
    "library.botcscripts",
  );
  const input = document.querySelector<HTMLInputElement>(
    ".saved-scripts-panel input[type=file]",
  )!;
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  fireEvent.change(input);

  const dialog = await screen.findByRole("dialog");
  if (mode === "replace") {
    fireEvent.click(within(dialog).getByLabelText(/Replace/));
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Replace library" }),
    );
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "Yes, replace library",
      }),
    );
  } else {
    fireEvent.click(within(dialog).getByRole("button", { name: /^Import \d/ }));
  }
  fireEvent.click(await screen.findByRole("button", { name: "Done" }));
}

describe("App", () => {
  describe("with no script", () => {
    test("shows the upload placeholder and changelog", () => {
      render(<App />);
      expect(
        screen.getByText(/Upload a JSON script file or paste JSON/),
      ).toBeTruthy();
      expect(document.querySelector(".changelog-container")).toBeTruthy();
      expect(document.querySelector(".preview-section")).toBeNull();
      expect(document.title).toBe("Blood on the Clocktower - Script PDF Maker");
    });
  });

  describe("loading scripts", () => {
    test("the example script renders a preview and is saved for reloads", async () => {
      render(<App />);
      await loadExample();

      expect(document.querySelector(".preview-section")).toBeTruthy();
      expect(document.querySelector(".teensy-preview")).toBeNull();
      expect(document.querySelector(".changelog-container")).toBeNull();
      expect(document.title).toBe("Blending In Fancy");
      expect(metaOf(readStoredScript()).name).toBe("Blending In");
      // Colour and logo are taken from the script's metadata
      expect(readStoredOptions().color).toBe("#0a6621");
      expect(readStoredOptions().logo).toContain("blending-in-logo.png");
      expect(isSaveGlowing()).toBe(true);
    });

    test("the Teensyville example switches to the teensy preview", async () => {
      render(<App />);
      fireEvent.click(
        screen.getByRole("button", { name: "Load Example Teensyville" }),
      );
      await waitFor(() =>
        expect(document.querySelector(".teensy-preview")).toBeTruthy(),
      );
      expect(readStoredOptions().teensy).toBe(true);
      expect(
        (screen.getByLabelText("Script type") as HTMLSelectElement).value,
      ).toBe("teensy");
    });

    test("a ?script= URL parameter loads that script", async () => {
      setUrl(`?${scriptParam(makeScript("From URL"))}`);
      render(<App />);
      await waitFor(() => expect(document.title).toBe("From URL Fancy"));
      expect(metaOf(editorScript()).name).toBe("From URL");
    });

    test("URL colour and logo parameters override the script's metadata", async () => {
      const script = makeScript("Coloured", {
        colour: "#111111",
        logo: "https://example.com/a.png",
      });
      setUrl(
        `?${scriptParam(script)}&color=${encodeURIComponent("#abcdef")}&logo=${encodeURIComponent("https://example.com/b.png")}`,
      );
      render(<App />);
      await waitFor(() =>
        expect(metaOf(editorScript()).colour).toBe("#abcdef"),
      );
      expect(metaOf(editorScript()).logo).toBe("https://example.com/b.png");
      expect(readStoredOptions().color).toBe("#abcdef");
      expect(readStoredOptions().logo).toBe("https://example.com/b.png");
    });

    test("an icon URL template in the metadata is applied, and reset when absent", async () => {
      const template = "https://example.com/icons/{id}.png";
      setUrl(
        `?${scriptParam(makeScript("Icons", { iconUrlTemplate: template }))}`,
      );
      render(<App />);
      await waitFor(() =>
        expect(readStoredOptions().iconUrlTemplate).toBe(template),
      );
      expect(screen.getByLabelText("Icon URL")).toBeTruthy();

      paste(JSON.stringify(makeScript("No icons")));
      await waitFor(() =>
        expect(readStoredOptions().iconUrlTemplate).not.toBe(template),
      );
      expect(screen.queryByLabelText("Icon URL")).toBeNull();
    });

    test("a script without a logo clears the previous logo", async () => {
      render(<App />);
      await loadExample();
      expect(readStoredOptions().logo).not.toBe("");

      paste(JSON.stringify(makeScript("No logo")));
      await waitFor(() => expect(readStoredOptions().logo).toBe(""));
    });

    test("the last script is restored on reload", async () => {
      const first = render(<App />);
      await loadExample();
      first.unmount();

      render(<App />);
      await waitFor(() => expect(document.title).toBe("Blending In Fancy"));
    });

    test("options are restored on reload", async () => {
      const first = render(<App />);
      await loadExample();
      fireEvent.change(sizingSelect(), {
        target: { value: "compact" },
      });
      await waitFor(() =>
        expect(readStoredOptions().appearance).toBe("compact"),
      );
      first.unmount();

      render(<App />);
      await screen.findByRole("button", { name: "Generate PDF" });
      expect(sizingSelect().value).toBe("compact");
    });

    test("editing the JSON updates the preview after a pause", async () => {
      render(<App />);
      await loadExample();
      const textarea = document.querySelector<HTMLTextAreaElement>(
        ".script-editor-textarea",
      )!;
      fireEvent.change(textarea, {
        target: { value: JSON.stringify(makeScript("Edited")) },
      });
      await waitFor(() => expect(document.title).toBe("Edited Fancy"));
    });
  });

  describe("options", () => {
    test("changing the colour writes it into the script metadata", async () => {
      render(<App />);
      await loadExample();
      fireEvent.input(screen.getByLabelText("Colour 1"), {
        target: { value: "#ff0000" },
      });
      await waitFor(() =>
        expect(metaOf(editorScript()).colour).toBe("#ff0000"),
      );
      expect(readStoredOptions().color).toBe("#ff0000");
      expect(metaOf(readStoredScript()).colour).toBe("#ff0000");
    });

    test("gradient colours can be edited, added and removed", async () => {
      setUrl(
        `?${scriptParam(makeScript("Gradient", { colour: ["#111111", "#222222"] }))}`,
      );
      render(<App />);
      await screen.findByLabelText("Colour 2");

      fireEvent.input(screen.getByLabelText("Colour 2"), {
        target: { value: "#333333" },
      });
      await waitFor(() =>
        expect(metaOf(editorScript()).colour).toEqual(["#111111", "#333333"]),
      );

      fireEvent.click(screen.getByRole("button", { name: "Add colour" }));
      await waitFor(() =>
        expect((metaOf(editorScript()).colour as string[]).length).toBe(3),
      );

      // Removing down to one colour turns the gradient back into a colour
      fireEvent.click(
        screen.getAllByRole("button", { name: "Remove this colour" })[2],
      );
      fireEvent.click(
        screen.getAllByRole("button", { name: "Remove this colour" })[1],
      );
      await waitFor(() =>
        expect(metaOf(editorScript()).colour).toBe("#111111"),
      );
      expect(screen.queryByLabelText("Colour 2")).toBeNull();
    });

    test("clearing the logo removes it from the script metadata", async () => {
      render(<App />);
      await loadExample();
      fireEvent.click(screen.getByRole("button", { name: "Clear logo" }));
      await waitFor(() => expect("logo" in metaOf(editorScript())).toBe(false));
      expect(readStoredOptions().logo).toBe("");
    });

    test("typing a logo URL writes it into the script metadata", async () => {
      render(<App />);
      await loadExample();
      fireEvent.input(screen.getByLabelText("Logo URL"), {
        target: { value: "https://example.com/new.png" },
      });
      await waitFor(() =>
        expect(metaOf(editorScript()).logo).toBe("https://example.com/new.png"),
      );
    });

    test("picking a sizing sets the matching icon scale", async () => {
      render(<App />);
      await loadExample();
      fireEvent.change(sizingSelect(), {
        target: { value: "super-compact" },
      });
      await waitFor(() => expect(readStoredOptions().iconScale).toBe(1.5));
    });

    test("picking a title font loads its spacing defaults", async () => {
      render(<App />);
      await loadExample();
      fireEvent.change(screen.getByLabelText("Title font"), {
        target: { value: "Anglican" },
      });
      await waitFor(() =>
        expect(readStoredOptions().titleStyle.font).toBe("Anglican"),
      );
      expect(readStoredOptions().titleStyle).toMatchObject(
        TITLE_FONT_DEFAULTS.Anglican,
      );
    });

    test("sorting an unsorted script stops the Sort button glowing", async () => {
      setUrl(
        `?${scriptParam(makeScript("Unsorted", {}, ["imp", "washerwoman"]))}`,
      );
      render(<App />);
      const sort = await screen.findByRole("button", { name: "Sort Script" });
      expect(sort.classList.contains("glow")).toBe(true);
      expect(screen.getByText(/Script Not Sorted/)).toBeTruthy();

      fireEvent.click(sort);
      await waitFor(() => expect(sort.classList.contains("glow")).toBe(false));
      expect(editorScript().slice(1)).toEqual(["washerwoman", "imp"]);
    });
  });

  describe("output", () => {
    beforeEach(() => {
      window.print = mock(() => {});
      // Generating calls the API; leave the request pending
      globalThis.fetch = mock(
        () => new Promise<Response>(() => {}),
      ) as unknown as typeof fetch;
    });

    test("Browser Print logs usage and opens the print dialog", async () => {
      render(<App />);
      await loadExample();
      fireEvent.click(screen.getByRole("button", { name: "Browser Print" }));
      expect(window.print).toHaveBeenCalledTimes(1);
      expect(logUsageMock).toHaveBeenCalledTimes(1);
      const [script, details] = logUsageMock.mock.calls[0] as unknown as [
        { metadata: { name: string } },
        { method: string },
      ];
      expect(script.metadata.name).toBe("Blending In");
      expect(details.method).toBe("print");
    });

    test("Generate PDF logs usage and posts the script to the API", async () => {
      render(<App />);
      await loadExample();
      fireEvent.click(screen.getByRole("button", { name: "Generate PDF" }));
      expect(logUsageMock).toHaveBeenCalledTimes(1);
      expect(
        (
          logUsageMock.mock.calls[0] as unknown as [unknown, { method: string }]
        )[1].method,
      ).toBe("generate");
      await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
      expect(String((globalThis.fetch as any).mock.calls[0][0])).toContain(
        "/api/",
      );
    });

    test("Download as Image logs usage with the image method", async () => {
      render(<App />);
      await loadExample();
      fireEvent.click(
        screen.getByRole("button", { name: "Download as Image" }),
      );
      expect(
        (
          logUsageMock.mock.calls[0] as unknown as [unknown, { method: string }]
        )[1].method,
      ).toBe("image");
    });
  });

  describe("library", () => {
    test("Save adds the script to the library and stops the glow", async () => {
      render(<App />);
      await loadExample();
      fireEvent.click(saveButton());

      await waitFor(() => expect(readLibrary()).toHaveLength(1));
      expect(readLibrary()[0].name).toBe("Blending In");
      expect(metaOf(readLibrary()[0].script).name).toBe("Blending In");
      expect(isSaveGlowing()).toBe(false);
      expect(
        screen.getByRole("button", { name: /Library \(1\)/ }),
      ).toBeTruthy();
    });

    test("changes to an open entry are auto-saved", async () => {
      render(<App />);
      await loadExample();
      fireEvent.click(saveButton());
      await waitFor(() => expect(readLibrary()).toHaveLength(1));

      fireEvent.input(screen.getByLabelText("Colour 1"), {
        target: { value: "#00ff00" },
      });
      await waitFor(() =>
        expect(readLibrary()[0].options.color).toBe("#00ff00"),
      );
      expect(metaOf(readLibrary()[0].script).colour).toBe("#00ff00");
    });

    test("loading a new script closes the open entry without changing it", async () => {
      render(<App />);
      await loadExample();
      fireEvent.click(saveButton());
      await waitFor(() => expect(isSaveGlowing()).toBe(false));

      paste(JSON.stringify(makeScript("Pasted")));
      await waitFor(() => expect(document.title).toBe("Pasted Fancy"));
      expect(isSaveGlowing()).toBe(true);
      expect(readLibrary()).toHaveLength(1);
      expect(readLibrary()[0].name).toBe("Blending In");
      expect(metaOf(readLibrary()[0].script).name).toBe("Blending In");
    });

    test("clicking an entry loads its script and options", async () => {
      writeLibrary([
        makeEntry("a", "Entry A", {
          options: { showNightSheet: true, color: "#123456" },
        }),
      ]);
      render(<App />);
      await openLibrary();
      fireEvent.click(screen.getByText("Entry A"));

      await waitFor(() => expect(document.title).toBe("Entry A Fancy"));
      expect(readStoredOptions().showNightSheet).toBe(true);
      expect(
        document
          .querySelector(".saved-script-item.active")
          ?.textContent?.includes("Entry A"),
      ).toBe(true);
      // Still showing the library until Edit is chosen
      expect(screen.getByRole("heading", { name: "Library" })).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: "Edit Entry A" }));
      await screen.findByRole("button", { name: "Generate PDF" });
      expect(isSaveGlowing()).toBe(false);
      expect(screen.getByText("Night Sheet")).toBeTruthy();
    });

    test("invalid options in an entry are reset and reported", async () => {
      writeLibrary([
        makeEntry("a", "Entry A", {
          options: { appearance: "gigantic" as never },
        }),
      ]);
      render(<App />);
      await openLibrary();
      fireEvent.click(screen.getByRole("button", { name: "Edit Entry A" }));
      await screen.findByRole("button", { name: "Generate PDF" });
      expect(readStoredOptions().appearance).toBe("normal");
      expect(document.querySelector(".script-issues, .issues")).toBeTruthy();
    });

    test("the open entry is reopened after a reload", async () => {
      writeLibrary([makeEntry("a", "Entry A")]);
      const first = render(<App />);
      await openLibrary();
      fireEvent.click(screen.getByRole("button", { name: "Edit Entry A" }));
      await screen.findByRole("button", { name: "Generate PDF" });
      first.unmount();

      render(<App />);
      await waitFor(() => expect(document.title).toBe("Entry A Fancy"));
      expect(isSaveGlowing()).toBe(false);
    });

    test("deleting the open entry closes it", async () => {
      writeLibrary([makeEntry("a", "Entry A"), makeEntry("b", "Entry B")]);
      render(<App />);
      await openLibrary();
      fireEvent.click(screen.getByText("Entry A"));
      fireEvent.click(screen.getByRole("button", { name: "Delete Entry A" }));
      fireEvent.click(screen.getByRole("button", { name: "Delete" }));

      await waitFor(() => expect(readLibrary()).toHaveLength(1));
      fireEvent.click(screen.getByRole("button", { name: "Back to controls" }));
      expect(isSaveGlowing()).toBe(true);
    });

    test("importing a newer copy of the open entry reloads it in the editor", async () => {
      writeLibrary([makeEntry("a", "Entry A", { savedAt: 1 })]);
      render(<App />);
      await openLibrary();
      fireEvent.click(screen.getByText("Entry A"));
      await waitFor(() => expect(document.title).toBe("Entry A Fancy"));

      await importLibraryFile(
        [
          makeEntry("a", "Entry A v2", {
            // Opening an entry auto-saves it, which stamps it with now
            savedAt: Date.now() + 60_000,
            options: { color: "#654321" },
          }),
        ],
        "merge",
      );

      await waitFor(() => expect(document.title).toBe("Entry A v2 Fancy"));
      expect(readStoredOptions().color).toBe("#654321");
      expect(readLibrary()).toHaveLength(1);
      expect(readLibrary()[0].name).toBe("Entry A v2");
    });

    test("an import that removes the open entry closes it", async () => {
      writeLibrary([makeEntry("a", "Entry A")]);
      render(<App />);
      await openLibrary();
      fireEvent.click(screen.getByText("Entry A"));
      await waitFor(() => expect(document.title).toBe("Entry A Fancy"));

      await importLibraryFile([makeEntry("b", "Entry B")], "replace");

      expect(readLibrary().map((e) => e.id)).toEqual(["b"]);
      fireEvent.click(screen.getByRole("button", { name: "Back to controls" }));
      expect(isSaveGlowing()).toBe(true);
      // The editor keeps the script, but no longer saves it into the library
      fireEvent.input(screen.getByLabelText("Colour 1"), {
        target: { value: "#0000ff" },
      });
      await waitFor(() => expect(readStoredOptions().color).toBe("#0000ff"));
      expect(readLibrary().map((e) => e.name)).toEqual(["Entry B"]);
    });
  });

  describe("view mode", () => {
    test("/view/:id renders the read-only viewer instead of the editor", () => {
      setUrl("", "/view/abc123");
      render(<App />);
      expect(
        screen.queryByRole("button", { name: "Load Example Script" }),
      ).toBeNull();
      expect(screen.getByText(/Loading shared script/)).toBeTruthy();
    });
  });
});

describe("Trans flag easter egg", () => {
  test("applies trans pride styling and undoes it", async () => {
    // The flag renders into index.html's site header
    const slot = document.createElement("div");
    slot.id = "site-header-slot";
    document.body.append(slot);
    render(<App />);
    await loadExample();
    const before = readStoredOptions();

    fireEvent.click(
      screen.getByRole("button", { name: "Apply trans pride styling" }),
    );
    await waitFor(() =>
      expect(readStoredOptions().color).toEqual([
        "#5bcefa",
        "#ffffff",
        "#f5a9b8",
      ]),
    );
    expect(logTransFlagMock).toHaveBeenCalledTimes(1);
    expect(logUsageMock).not.toHaveBeenCalled();
    const applied = readStoredOptions();
    expect(applied.solidTitle).toBe(true);
    expect(applied.titleShadowColor).toBe("#262626");
    expect(
      within(section("Character Sheet")).getByLabelText("Title shadow"),
    ).toHaveProperty("value", "85");
    expect(metaOf(editorScript()).colour).toEqual(applied.color);

    fireEvent.click(
      screen.getByRole("button", { name: "Undo trans pride styling" }),
    );
    await waitFor(() =>
      expect(readStoredOptions().color).toEqual(before.color),
    );
    const undone = readStoredOptions();
    expect(undone.solidTitle).toBe(before.solidTitle);
    expect(undone.titleShadowColor).toBe(before.titleShadowColor);
    expect(
      screen.queryByRole("button", { name: "Undo trans pride styling" }),
    ).toBeNull();
  });
});
