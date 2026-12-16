import type { Script } from "botc-script-checker";
import type {
  NightOrders,
  ParsedScript,
  ScriptOptions,
} from "botc-character-sheet";
import { logUsage } from "../utils/logger";
import { usePdfGeneration } from "./usePdfGeneration";
import { useImageGeneration } from "./useImageGeneration";
import { useShare } from "./useShare";

interface UseOutputActionsProps {
  script: ParsedScript | null;
  rawScript: Script | null;
  options: ScriptOptions;
  nightOrders: NightOrders;
}

/** Ways to get the sheet out of the editor: print, PDF, images and sharing */
export function useOutputActions({
  script,
  rawScript,
  options,
  nightOrders,
}: UseOutputActionsProps) {
  const pdf = usePdfGeneration();
  const images = useImageGeneration();
  const share = useShare();
  const name = script?.metadata?.name;

  const print = () => {
    if (script) logUsage(script, { method: "print", options });
    window.print();
  };

  const generatePDF = () => {
    if (!rawScript || !script) return;
    logUsage(script, { method: "generate", options });
    pdf.generatePDF(script, options, nightOrders);
  };

  const generateImages = () => {
    if (!rawScript || !script) return;
    logUsage(script, { method: "image", options });
    images.generateImages(script, options, nightOrders);
  };

  const shareScript = () => {
    if (!rawScript) return;
    share.clearShareState();
    share.handleShare(rawScript, options);
  };

  return {
    print,
    generatePDF,
    generateImages,
    shareScript,
    share: {
      isSharing: share.isSharing,
      shareUrl: share.shareUrl,
      shareError: share.shareError,
    },
    pdfModal: {
      isOpen: pdf.showPdfModal,
      isLoading: pdf.pdfLoading,
      pdfUrl: pdf.pdfUrl,
      error: pdf.pdfError,
      onClose: pdf.closePdfModal,
      onDownload: () => pdf.downloadPDF(name),
    },
    imageModal: {
      isOpen: images.showImageModal,
      isLoading: images.imageLoading,
      characterSheetUrl: images.characterSheetUrl,
      infoSheetUrl: images.infoSheetUrl,
      error: images.imageError,
      onClose: images.closeImageModal,
      onDownloadCharacterSheet: () => images.downloadCharacterSheet(name),
      onDownloadInfoSheet: () => images.downloadInfoSheet(name),
    },
  };
}
