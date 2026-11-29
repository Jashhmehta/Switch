import PdfPrinter from 'pdfmake';
import vfs from 'pdfmake/build/vfs_fonts.js';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';

/**
 * Node-side rendering, used by the fixture test. The browser renders through
 * resume-pdf.browser.ts instead; both feed the same document definition, so
 * what the test checks is the layout that ships.
 *
 * pdfmake ships its Roboto fonts only as base64 in the browser vfs bundle, so
 * they are decoded back into buffers here rather than read off disk.
 */
const fonts = vfs as unknown as Record<string, string>;

function font(name: string): Buffer {
  const encoded = fonts[name];
  if (!encoded) {
    throw new Error(`pdfmake vfs is missing ${name}`);
  }
  return Buffer.from(encoded, 'base64');
}

export function renderPdfBuffer(docDefinition: TDocumentDefinitions): Promise<Buffer> {
  const printer = new PdfPrinter({
    Roboto: {
      normal: font('Roboto-Regular.ttf'),
      bold: font('Roboto-Medium.ttf'),
      italics: font('Roboto-Italic.ttf'),
      bolditalics: font('Roboto-MediumItalic.ttf'),
    },
  });

  return new Promise((resolve, reject) => {
    const doc = printer.createPdfKitDocument(docDefinition);
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}
