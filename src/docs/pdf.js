import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { inMargin, layoutPage, marginKey, rectsFor } from './pdf-layout.js';
import { unitsFromBlocks } from '../text/units.js';
import { OpenError } from './errors.js';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export async function openPdf(bytes, name) {
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: bytes, isEvalSupported: false, wasmUrl: new URL('pdf/', document.baseURI).href }).promise;
  } catch (error) {
    if (error.name === 'PasswordException') {
      throw new OpenError('This PDF is locked with a password. Save a copy without the password and open that.');
    }
    throw new OpenError('This PDF could not be opened. The file may be damaged.');
  }
  const info = await pdf.getMetadata().catch(() => null);
  return new PdfDocument(pdf, info?.info?.Title?.trim() || name);
}

class PdfDocument {
  kind = 'pdf';

  constructor(pdf, title) {
    this.pdf = pdf;
    this.title = title;
    this.pageCount = pdf.numPages;
    this.pages = new Map();
    this.texts = new Map();
  }

  getPage(number) {
    if (!this.pages.has(number)) {
      const page = this.readPage(number);
      page.catch(() => this.pages.delete(number));
      this.pages.set(number, page);
    }
    return this.pages.get(number);
  }

  // The words of a page without drawing anything, for reading a whole book fast.
  // Which words are bold is not known this way, so some headings are missed.
  async getUnits(number) {
    if (this.pages.has(number)) return (await this.pages.get(number)).units;
    const [page, items, repeated] = await Promise.all([this.pdf.getPage(number), this.getItems(number), this.repeatedMargins(number)]);
    const [x0, y0, x1, y1] = page.view;
    return unitsFromBlocks(layoutPage({ items, width: x1 - x0, height: y1 - y0, repeated }));
  }

  async readPage(number) {
    const [page, items, repeated] = await Promise.all([
      this.pdf.getPage(number), this.getItems(number), this.repeatedMargins(number),
    ]);
    const [x0, y0, x1, y1] = page.view;
    const isBold = await this.boldFonts(page);
    for (const item of items) item.bold = isBold(item.font);
    const blocks = layoutPage({ items, width: x1 - x0, height: y1 - y0, repeated });
    const units = unitsFromBlocks(blocks);
    for (const unit of units) unit.rects = rectsFor(blocks[unit.blockIndex], unit.start, unit.end);
    return { page, units };
  }

  getItems(number) {
    if (!this.texts.has(number)) this.texts.set(number, this.readItems(number));
    return this.texts.get(number);
  }

  async readItems(number) {
    const page = await this.pdf.getPage(number);
    const content = await page.getTextContent();
    const [x0, y0] = page.view;
    return content.items.filter((it) => it.str).map((it) => {
      const [a, b, , , x, y] = it.transform;
      return {
        text: it.str, x: x - x0, y: y - y0, width: it.width,
        size: Math.hypot(a, b) || it.height || 10, angle: Math.atan2(b, a), font: it.fontName,
        mono: content.styles[it.fontName]?.fontFamily === 'monospace',
      };
    });
  }

  // What each font is called, which says whether it is bold, is only known once
  // the page's drawing instructions have been read.
  async boldFonts(page) {
    await page.getOperatorList();
    return (id) => {
      const font = page.commonObjs.has(id) ? page.commonObjs.get(id) : null;
      return Boolean(font && (font.bold || font.black || /bold|black|heavy/i.test(font.name ?? '')));
    };
  }

  // Text at the edge that also appears on a nearby page is a running header.
  async repeatedMargins(number) {
    const nearby = [number - 2, number - 1, number + 1, number + 2].filter((n) => n >= 1 && n <= this.pageCount);
    const keysOn = async (n) => {
      const [page, items] = await Promise.all([this.pdf.getPage(n), this.getItems(n)]);
      const height = page.view[3] - page.view[1];
      const rows = new Map();
      for (const item of items) {
        if (!inMargin(item.y, height)) continue;
        const row = Math.round(item.y);
        rows.set(row, [...(rows.get(row) ?? []), item]);
      }
      return new Set([...rows.values()].map((row) =>
        marginKey(row.sort((p, q) => p.x - q.x).map((p) => p.text).join(' '))));
    };
    const all = await Promise.all(nearby.map((n) => keysOn(n).catch(() => new Set())));
    return new Set(all.flatMap((keys) => [...keys]));
  }

  close() {
    this.pdf.loadingTask.destroy();
  }
}
