// Opens any supported file and returns a document the reader can show and read.
// Readers for each type are loaded only when that type is first opened.

import { OpenError } from './errors.js';
import { FlowDocument } from './flow.js';
import { blocksFromText, decodeText } from './text.js';

export { OpenError };

export const ACCEPT = '.pdf,.epub,.docx,.txt,.text,.md,.markdown,.html,.htm,.xhtml';

const TYPES = {
  pdf: 'pdf', epub: 'epub', docx: 'docx', txt: 'text', text: 'text',
  md: 'markdown', markdown: 'markdown', html: 'html', htm: 'html', xhtml: 'html',
};

export async function openFile(file) {
  const name = file.name.replace(/\.[^.]+$/, '') || file.name;
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!bytes.length) throw new OpenError('This file is empty.');
  const type = detectType(file.name, bytes);
  if (type === 'pdf') return (await import('./pdf.js')).openPdf(bytes, name);

  const { title, blocks } = await readBlocks(type, bytes);
  if (!blocks.length) throw new OpenError('There is no text to read in this file.');
  return new FlowDocument(title || name, blocks);
}

function detectType(fileName, bytes) {
  const extension = fileName.split('.').pop().toLowerCase();
  // The contents win over the name for PDFs, which are often saved wrongly.
  if (String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-') return 'pdf';
  const type = TYPES[extension];
  if (extension === 'doc') throw new OpenError('This is an older Word file. Save it as .docx and open that.');
  if (!type) throw new OpenError('This type of file is not supported yet. Try a PDF, EPUB, Word, text, Markdown or web page file.');
  return type;
}

async function readBlocks(type, bytes) {
  if (type === 'epub') return (await import('./epub.js')).readEpub(bytes);
  if (type === 'text') return { blocks: blocksFromText(decodeText(bytes)) };

  const { blocksFromHtml } = await import('./html-blocks.js');
  if (type === 'docx') {
    const { default: mammoth } = await import('mammoth/mammoth.browser.js');
    try {
      const { value } = await mammoth.convertToHtml({ arrayBuffer: bytes.buffer });
      return { blocks: blocksFromHtml(value) };
    } catch {
      throw new OpenError('This Word file could not be opened. The file may be damaged.');
    }
  }
  if (type === 'markdown') {
    const { marked } = await import('marked');
    const source = decodeText(bytes).replace(/^---\n[\s\S]*?\n---\n/, '');
    return { blocks: blocksFromHtml(await marked.parse(source, { breaks: true })) };
  }
  const html = decodeText(bytes);
  const title = new DOMParser().parseFromString(html, 'text/html').title.trim();
  return { title, blocks: blocksFromHtml(html) };
}
