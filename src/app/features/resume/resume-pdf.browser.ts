import type { TDocumentDefinitions } from 'pdfmake/interfaces';

/**
 * Browser-side rendering. Loaded only when a resume is actually generated, so
 * pdfmake and its embedded fonts stay out of every other route's download.
 *
 * The document definition comes from resume-pdf.ts, which the fixture test
 * renders through the Node path. Both produce the same layout.
 */
export async function downloadResumePdf(
  docDefinition: TDocumentDefinitions,
  fileName: string,
): Promise<void> {
  const [{ default: pdfMake }, vfs] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts.js'),
  ]);

  // pdfmake 0.2 reads its fonts out of a virtual file system it keeps on the
  // module itself. The shipped types say the module exports `vfs`, but it
  // actually exports the font map as the default, so both shapes are handled.
  const fontModule = vfs as unknown as {
    default?: Record<string, string>;
    vfs?: Record<string, string>;
  };
  const fonts = fontModule.vfs ?? fontModule.default ?? {};
  (pdfMake as unknown as { vfs: Record<string, string> }).vfs = fonts;

  pdfMake.createPdf(docDefinition).download(fileName);
}
