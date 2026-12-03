export const CUSTOM_TITLE_FONT = "CustomTitleFont";

/** Escapes a value for use inside a double-quoted CSS string in a <style>. */
function cssString(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/[\n\r\f]/g, "")
    .replace(/</g, "\\3c ");
}

/**
 * Declares the user's custom title font. Uses dangerouslySetInnerHTML because
 * preact-render-to-string HTML-escapes text children, even inside <style>
 * (turning `"` into `&quot;`), which breaks the CSS in server-rendered PDFs.
 * cssString() keeps the URL from escaping the string or the <style> element.
 */
export function CustomFontFace({ url }: { url: string }) {
  const css = `@font-face { font-family: "${CUSTOM_TITLE_FONT}"; src: url("${cssString(url)}"); }`;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
