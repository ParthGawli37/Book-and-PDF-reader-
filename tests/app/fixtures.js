// Builds one small file of every type the reader opens, and a stand-in voice
// that records what it is asked to say.

import { PDFDocument, StandardFonts } from 'pdf-lib';
import { strToU8, zipSync } from 'fflate';

export async function pdfFile(pages) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  for (const lines of pages) {
    const page = pdf.addPage([612, 792]);
    for (const { text, x = 72, y, size = 12, strong } of lines) page.drawText(text, { x, y, size, font: strong ? bold : regular });
  }
  return file('sample.pdf', Buffer.from(await pdf.save()));
}

export const storyPdf = () => pdfFile([
  [
    { text: 'The Long Walk', y: 755, size: 9 },
    { text: 'Chapter 1', y: 690, size: 22, strong: true },
    { text: 'Dr. Smith opened the door. The hall was dark, and some-', y: 650 },
    { text: 'where above him a clock was ticking.', y: 634 },
    { text: '“Who is there?” he asked.', y: 602 },
    { text: '1', x: 300, y: 30, size: 9 },
  ],
  [],
  [
    { text: 'The Long Walk', y: 755, size: 9 },
    { text: 'Nobody answered.', y: 650 },
    { text: '3', x: 300, y: 30, size: 9 },
  ],
]);

const chapter = (body) => `<?xml version="1.0" encoding="utf-8"?><!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml"><head><title>x</title></head><body>${body}</body></html>`;

export function epubFile() {
  const files = {
    'META-INF/container.xml': '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>',
    'OEBPS/book.opf': `<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Two Tales</dc:title></metadata>
      <manifest><item id="b" href="text/two%20b.xhtml"/><item id="a" href="text/one.xhtml"/><item id="n" href="nav.xhtml" properties="nav"/></manifest>
      <spine><itemref idref="n"/><itemref idref="a"/><itemref idref="b"/></spine></package>`,
    'OEBPS/nav.xhtml': chapter('<p>Contents page</p>'),
    'OEBPS/text/one.xhtml': chapter('<h1>The Fox</h1><p>A fox saw some <em>ripe</em> grapes.</p>'),
    'OEBPS/text/two b.xhtml': chapter('<h1>The Hare</h1><p>A hare laughed at a tortoise.</p>'),
  };
  return file('tales.epub', zip(files));
}

export function docxFile() {
  const paragraph = (text, style) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t>${text}</w:t></w:r></w:p>`;
  return file('letter.docx', zip({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraph('A letter home', 'Heading1')}${paragraph('Dear Asha, the café is open.')}</w:body></w:document>`,
  }));
}

export const file = (name, content) => ({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(content) });
const zip = (files) => zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));

// voicesReady: true gives voices straight away, false delivers them later.
export async function useTestVoice(page, { voicesReady = true, error = null, pace = 15 } = {}) {
  await page.addInitScript(({ voicesReady, error, pace }) => {
    const voices = [
      { name: 'Anna', lang: 'en-US', voiceURI: 'anna', default: true, localService: true },
      { name: 'Ben', lang: 'en-GB', voiceURI: 'ben', default: false, localService: true },
    ];
    let ready = voicesReady;
    let timer;
    window.spoken = [];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    const synth = {
      speaking: false,
      pending: false,
      getVoices: () => (ready ? voices : []),
      speak(utterance) {
        window.spoken.push({ text: utterance.text, voice: utterance.voice?.name, rate: utterance.rate });
        this.speaking = true;
        timer = setTimeout(() => {
          this.speaking = false;
          if (error) utterance.onerror({ error });
          else utterance.onend({});
        }, pace);
      },
      cancel() { clearTimeout(timer); this.speaking = false; },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: synth });
    if (!voicesReady) setTimeout(() => { ready = true; synth.onvoiceschanged?.(); }, 300);
  }, { voicesReady, error, pace });
}

export const spokenText = (page) => page.evaluate(() => window.spoken.map((s) => s.text));
