import {
  FancyDoc,
  TeensyDoc,
  type NightOrders,
  type ParsedScript,
  type ScriptOptions,
} from "botc-character-sheet";

interface SheetPreviewProps {
  script: ParsedScript | null;
  options: ScriptOptions;
  nightOrders: NightOrders;
  error: string | null;
}

/** The teensy sheet is half a page turned sideways */
export function teensyOptions(options: ScriptOptions): ScriptOptions {
  return {
    ...options,
    dimensions: {
      ...options.dimensions,
      width: options.dimensions.height / 2,
      height: options.dimensions.width,
    },
  };
}

/** The editor's preview of the sheets, or a prompt to load a script */
export function SheetPreview({
  script,
  options,
  nightOrders,
  error,
}: SheetPreviewProps) {
  if (script && options.teensy) {
    return (
      <div className="preview-section teensy-preview">
        <TeensyDoc
          script={script}
          options={teensyOptions(options)}
          nightOrders={nightOrders}
        />
      </div>
    );
  }

  if (script) {
    return (
      <div className="preview-section">
        <FancyDoc script={script} options={options} nightOrders={nightOrders} />
      </div>
    );
  }

  if (error) return null;

  return (
    <div className="placeholder">
      <svg
        className="placeholder-icon"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
        />
      </svg>
      <p className="placeholder-text">
        Upload a JSON script file or paste JSON anywhere on the page
      </p>
    </div>
  );
}
