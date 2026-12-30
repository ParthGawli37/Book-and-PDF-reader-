// Documents without fixed pages: ebooks, Word files, text and web pages.

import { unitsFromBlocks } from '../text/units.js';

const PAGE_LETTERS = 2600;

export class FlowDocument {
  kind = 'flow';

  constructor(title, blocks) {
    this.title = title;
    this.pages = paginate(blocks).map((page) => ({ blocks: page, units: unitsFromBlocks(page) }));
    this.pageCount = this.pages.length;
  }

  async getPage(number) {
    return this.pages[number - 1];
  }

  async getUnits(number) {
    return this.pages[number - 1].units;
  }

  close() {}
}

// A chapter always starts a page. A page ends between paragraphs, and a
// heading is never left alone at the bottom.
export function paginate(blocks, limit = PAGE_LETTERS) {
  const pages = [];
  let page = [];
  let letters = 0;
  const turn = () => {
    if (page.length) pages.push(page);
    page = [];
    letters = 0;
  };
  blocks.forEach((block, i) => {
    const heading = block.type === 'heading';
    const afterHeading = page.at(-1)?.type === 'heading';
    const chapter = block.chapterStart || (heading && block.level <= 2 && !afterHeading && letters > limit * 0.15);
    const full = letters > 0 && letters + block.text.length > limit && !afterHeading;
    const wouldStrand = heading && letters + block.text.length + (blocks[i + 1]?.text.length ?? 0) > limit;
    if (page.length && (chapter || full || wouldStrand)) turn();
    page.push(block);
    letters += block.text.length;
  });
  turn();
  return pages;
}
