import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export interface PdfExportOptions {
  /** Base filename (with or without .pdf extension) */
  filename: string;
  /** Optional orientation override (defaults to portrait A4) */
  orientation?: 'portrait' | 'landscape';
  /** Optional custom scale factor for rasterization (defaults to 2 for sharp 192 DPI print quality) */
  scale?: number;
}

const A4_WIDTH_PX = 794; // 210mm at 96 DPI
const A4_HEIGHT_PX = 1123; // 297mm at 96 DPI
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

/**
 * Waits for all images inside a DOM container to finish loading/decoding
 * so logos, QR codes, and watermarks never render blank in the PDF.
 */
async function waitForImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const done = () => {
            img.removeEventListener('load', done);
            img.removeEventListener('error', done);
            resolve();
          };
          img.addEventListener('load', done);
          img.addEventListener('error', done);
          // Safety timeout so broken external images never hang export
          setTimeout(done, 2500);
        })
    )
  );
}

/**
 * Exports a printable DOM element (or .print-a4-sheet inside it) into a genuine,
 * high-precision A4 PDF file that matches the physical hardcopy printout.
 * Isolates the cloned DOM from Dark Mode and Windows 11 Liquid Glass transparency
 * so PDFs always render with crisp pure-white paper and sharp print contrast.
 */
export async function exportElementAsPdf(
  sourceElement: HTMLElement,
  options: PdfExportOptions
): Promise<void> {
  const safeName =
    options.filename.replace(/[^a-z0-9\-_]/gi, '_').replace(/_+/g, '_').toLowerCase() ||
    'ahc_document';
  const finalFilename = safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`;

  // Target the inner A4 sheet when exporting from a modal wrapper
  const sheetElement =
    (sourceElement.classList.contains('print-a4-sheet')
      ? sourceElement
      : (sourceElement.querySelector('.print-a4-sheet') as HTMLElement | null)) || sourceElement;

  await waitForImages(sheetElement);
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Create an offscreen pure-white A4 capture stage so screen scroll/zoom/viewport never clip the layout
  const stage = document.createElement('div');
  stage.setAttribute('data-pdf-capture-stage', 'true');
  stage.style.position = 'fixed';
  stage.style.left = '-10000px';
  stage.style.top = '0';
  stage.style.width = `${A4_WIDTH_PX}px`;
  stage.style.minHeight = `${A4_HEIGHT_PX}px`;
  stage.style.backgroundColor = '#ffffff';
  stage.style.color = '#000000';
  stage.style.margin = '0';
  stage.style.padding = '0';
  stage.style.boxSizing = 'border-box';
  stage.style.zIndex = '-1';
  stage.style.overflow = 'visible';

  const clonedSheet = sheetElement.cloneNode(true) as HTMLElement;
  clonedSheet.style.margin = '0 auto';
  clonedSheet.style.boxShadow = 'none';
  // Ensure the sheet does not clip bottom banners if slightly tall, while keeping A4 width
  if (clonedSheet.classList.contains('print-a4-sheet')) {
    clonedSheet.style.width = clonedSheet.classList.contains('max-w-md') ? '448px' : `${A4_WIDTH_PX}px`;
    clonedSheet.style.maxWidth = `${A4_WIDTH_PX}px`;
    if (!clonedSheet.classList.contains('max-w-md')) {
      clonedSheet.style.minHeight = `${A4_HEIGHT_PX}px`;
    }
  } else {
    clonedSheet.style.width = `${A4_WIDTH_PX}px`;
    clonedSheet.style.padding = '28px';
    clonedSheet.style.backgroundColor = '#ffffff';
  }

  stage.appendChild(clonedSheet);
  document.body.appendChild(stage);

  try {
    const canvas = await html2canvas(stage, {
      scale: options.scale ?? 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: A4_WIDTH_PX,
      windowWidth: 1024, // Guarantees desktop/A4 sm: and md: Tailwind grid columns apply
      windowHeight: A4_HEIGHT_PX,
      onclone: (clonedDoc) => {
        // Strip Dark Mode and Windows 11 Liquid Glass classes in the cloned virtual DOM
        const root = clonedDoc.documentElement;
        root.classList.remove('dark', 'theme-liquid', 'liquid');
        root.classList.add('light');
        root.style.backgroundColor = '#ffffff';
        root.style.backgroundImage = 'none';
        root.style.colorScheme = 'light';

        clonedDoc.body.style.backgroundColor = '#ffffff';
        clonedDoc.body.style.backgroundImage = 'none';
        clonedDoc.body.style.color = '#000000';

        // Inject crisp A4 paper overrides matching @media print
        const styleEl = clonedDoc.createElement('style');
        styleEl.textContent = `
          html, body {
            background: #ffffff !important;
            background-image: none !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          [data-pdf-capture-stage="true"] .no-print {
            display: none !important;
          }
          [data-pdf-capture-stage="true"] .bg-white {
            background-color: #ffffff !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
          }
          [data-pdf-capture-stage="true"] .print-a4-sheet {
            background-color: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
          }
        `;
        clonedDoc.head.appendChild(styleEl);
      },
    });

    const orientation = options.orientation || 'portrait';
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidthMm = orientation === 'portrait' ? A4_WIDTH_MM : A4_HEIGHT_MM;
    const pageHeightMm = orientation === 'portrait' ? A4_HEIGHT_MM : A4_WIDTH_MM;

    const imgData = canvas.toDataURL('image/png', 1.0);
    const renderedHeightMm = (canvas.height * pageWidthMm) / canvas.width;

    // Single-page fit guard: if within 105% of A4 height, scale cleanly onto 1 A4 page
    // so bills/prescriptions never spill an awkward 2-3mm onto a blank page 2.
    if (renderedHeightMm <= pageHeightMm * 1.05) {
      const fitScale = renderedHeightMm > pageHeightMm ? pageHeightMm / renderedHeightMm : 1;
      const drawWidth = pageWidthMm * fitScale;
      const drawHeight = renderedHeightMm * fitScale;
      const offsetX = (pageWidthMm - drawWidth) / 2;
      pdf.addImage(imgData, 'PNG', offsetX, 0, drawWidth, drawHeight, undefined, 'FAST');
    } else {
      // Multi-page document pagination (e.g. long medical dossiers or stock lists)
      let heightLeftMm = renderedHeightMm;
      let positionMm = 0;

      pdf.addImage(imgData, 'PNG', 0, positionMm, pageWidthMm, renderedHeightMm, undefined, 'FAST');
      heightLeftMm -= pageHeightMm;

      while (heightLeftMm > 2) {
        positionMm -= pageHeightMm;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, positionMm, pageWidthMm, renderedHeightMm, undefined, 'FAST');
        heightLeftMm -= pageHeightMm;
      }
    }

    pdf.save(finalFilename);
  } finally {
    if (document.body.contains(stage)) {
      document.body.removeChild(stage);
    }
  }
}

/**
 * Generates a high-precision A4 PDF directly from archived HTML content
 * (used by SavedDocumentsArchive when downloading previously archived bills/reports).
 */
export async function exportHtmlAsPdf(contentHtml: string, filename: string): Promise<void> {
  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = `${A4_WIDTH_PX}px`;
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.innerHTML = contentHtml;

  document.body.appendChild(wrapper);
  try {
    await exportElementAsPdf(wrapper, { filename });
  } finally {
    if (document.body.contains(wrapper)) {
      document.body.removeChild(wrapper);
    }
  }
}
