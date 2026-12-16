import { useState, useEffect, useCallback } from "preact/hooks";

interface UseMobileControlsOptions {
  sheetWidthMm: number;
  hasScript: boolean;
  /** Preview layout on narrow desktops; defaults to the sheet at full size. */
  desktopPreview?: DesktopPreview;
}

export function useMobileControls({
  sheetWidthMm,
  hasScript,
  desktopPreview,
}: UseMobileControlsOptions) {
  const [isOpen, setIsOpen] = useState(true);

  // Close mobile controls when a script is loaded
  useEffect(() => {
    if (hasScript) {
      setIsOpen(false);
    }
  }, [hasScript]);

  usePreviewScale(sheetWidthMm, desktopPreview);

  const toggle = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const controlsClassName = hasScript
    ? isOpen
      ? "mobile-expanded"
      : "mobile-collapsed"
    : "";

  return {
    isOpen,
    toggle,
    controlsClassName,
  };
}

const MOBILE_BREAKPOINT = 1024;
const MOBILE_PADDING = 40; // 10px on each side of .app + 10px padding on preview
const MM_TO_PX = 3.7795275591; // 96 DPI: 1 inch = 25.4mm = 96px

// Narrow desktop: keep the controls panel at least this wide (matches
// `.controls` min-width in app.css) and shrink the preview to fit beside it.
const CONTROLS_MIN_WIDTH = 420;
// 20px .app padding on each side + 20px gap + 30px preview padding each side
const DESKTOP_CHROME = 40 + 20 + 60;

export interface DesktopPreview {
  /** Width of the previewed document (a teensy spread is landscape). */
  widthMm: number;
  /** Largest scale to show it at when there's room (teensy shows at 0.8). */
  maxScale: number;
}

/**
 * Scales the preview to fit the viewport. On mobile (stacked layout) it sets
 * `--mobile-preview-scale`, so the sheet fits the screen width. On desktop it
 * sets `--desktop-preview-scale`, so on narrow screens the sheet shrinks to
 * fit beside the controls panel instead of squashing it.
 */
export function usePreviewScale(
  sheetWidthMm: number,
  desktopPreview: DesktopPreview = { widthMm: sheetWidthMm, maxScale: 1 },
) {
  const { widthMm: desktopWidthMm, maxScale: desktopMaxScale } = desktopPreview;

  const calculateScale = useCallback(() => {
    const root = document.documentElement;

    if (window.innerWidth > MOBILE_BREAKPOINT) {
      root.style.removeProperty("--mobile-preview-scale");
      const availableWidth =
        root.clientWidth - DESKTOP_CHROME - CONTROLS_MIN_WIDTH;
      const scale = Math.min(
        desktopMaxScale,
        availableWidth / (desktopWidthMm * MM_TO_PX),
      );
      root.style.setProperty("--desktop-preview-scale", String(scale));
      return;
    }

    root.style.removeProperty("--desktop-preview-scale");
    const sheetWidthPx = sheetWidthMm * MM_TO_PX;
    const availableWidth = window.innerWidth - MOBILE_PADDING;
    const scale = Math.min(1, availableWidth / sheetWidthPx);
    root.style.setProperty("--mobile-preview-scale", String(scale));
  }, [sheetWidthMm, desktopWidthMm, desktopMaxScale]);

  useEffect(() => {
    calculateScale();
    window.addEventListener("resize", calculateScale);
    return () => window.removeEventListener("resize", calculateScale);
  }, [calculateScale]);
}
