// Reads headings, paragraphs, lists and verse out of HTML. Only the text is
// kept, so nothing in an opened file can run or load anything.

import { looksLikePlay, looksLikeVerse, playBlocks } from '../text/units.js';

const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'NAV', 'HEAD', 'TITLE', 'SVG', 'MATH', 'IFRAME', 'OBJECT', 'BUTTON', 'FORM', 'SELECT', 'TEXTAREA', 'AUDIO', 'VIDEO', 'CANVAS']);
const BLOCK = new Set(['P', 'DIV', 'SECTION', 'ARTICLE', 'MAIN', 'ASIDE', 'HEADER', 'FOOTER', 'BLOCKQUOTE', 'LI', 'UL', 'OL', 'DL', 'DT', 'DD', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'PRE', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TD', 'TH', 'FIGURE', 'FIGCAPTION', 'HR', 'BODY', 'HGROUP', 'ADDRESS', 'DETAILS', 'SUMMARY', 'CAPTION']);

export function blocksFromHtml(html, type = 'text/html') {
  let doc = new DOMParser().parseFromString(html, type);
  if (type !== 'text/html' && doc.querySelector('parsererror')) doc = new DOMParser().parseFromString(html, 'text/html');
  const root = mainContent(doc);
  return root ? blocksFromNode(root) : [];
}

// Saved web pages carry menus and adverts. The article is what people want read.
function mainContent(doc) {
  const body = doc.body ?? doc.querySelector('body') ?? doc.documentElement;
  const articles = [...(body?.querySelectorAll('article') ?? [])];
  const main = body?.querySelector('main, [role="main"]');
  const candidate = articles.length === 1 ? articles[0] : main;
  return candidate && candidate.textContent.trim().length > 400 ? candidate : body;
}

export function blocksFromNode(root) {
  const blocks = [];
  let text = '';
  let context = { type: 'paragraph' };

  const flush = () => {
    const lines = text.split('\n').map((l) => l.replace(/[\s\u00a0]+/g, ' ').trim());
    text = '';
    const real = lines.filter(Boolean);
    if (!real.length) return;
    if (context.type === 'paragraph' && looksLikeVerse(real)) {
      blocks.push({ type: 'verse', text: real.join('\n'), lines: real });
    } else {
      const block = { type: context.type, text: real.join(' ') };
      if (context.level) block.level = context.level;
      blocks.push(block);
    }
  };

  const walk = (node, within) => {
    if (node.nodeType === 3 || node.nodeType === 4) {
      // Only <br> and <pre> make real line breaks.
      text += within.pre ? node.data : node.data.replace(/\s+/g, ' ');
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.localName.toUpperCase();
    if (SKIP.has(tag) || node.getAttribute('aria-hidden') === 'true' || node.hasAttribute('hidden')) return;
    if (/(?:^|\s)(?:pagebreak|noteref)(?:\s|$)/.test(node.getAttribute('epub:type') ?? '')) return;
    if (tag === 'BR') { text += '\n'; return; }
    if (!BLOCK.has(tag)) {
      node.childNodes.forEach((child) => walk(child, within));
      return;
    }
    flush();
    if (tag === 'TR') {
      const cells = [...node.children].map((cell) => cell.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
      // A table that only lays out the page is read as ordinary text.
      const layout = node.querySelector('table, h1, h2, h3, h4, li, br') || node.querySelectorAll('p').length > node.children.length;
      if (cells.length > 1 && !layout && cells.every((cell) => cell.length < 200)) { blocks.push({ type: 'row', text: `${cells.join(', ')}.`.replace(/([.!?])\.$/, '$1') }); return; }
    }
    if (tag === 'PRE' && node.querySelector('code, samp, kbd')) {
      const code = node.textContent.replace(/^\n|\s+$/g, '');
      if (code.trim()) blocks.push({ type: 'code', text: code });
      return;
    }
    const heading = /^H([1-6])$/.exec(tag);
    let inner = within;
    if (heading) inner = { type: 'heading', level: Number(heading[1]) };
    else if (tag === 'LI') inner = { type: 'list' };
    else if (tag === 'PRE') inner = { ...within, pre: true };
    context = inner;
    node.childNodes.forEach((child) => {
      context = inner;
      walk(child, inner);
    });
    context = inner;
    flush();
    context = within;
  };

  walk(root, context);
  flush();
  return stage(joinStanzas(blocks));
}

// Sets out a play as speakers, lines and stage directions.
function stage(blocks) {
  const lines = (block) => (block.type === 'paragraph' || block.type === 'verse' ? block.lines ?? [block.text] : null);
  if (!looksLikePlay(blocks.map(lines).filter(Boolean))) return blocks;
  return blocks.flatMap((block) => (lines(block) && playBlocks(lines(block))) || block);
}

// Many ebooks set each line of a poem as its own paragraph, one after another.
function joinStanzas(blocks) {
  const joined = [];
  let run = [];
  const flushRun = () => {
    const lines = run.map((b) => b.text);
    const stops = lines.filter((l) => /[.!?]["”’']?$/.test(l)).length / lines.length;
    const speaks = lines.some((l) => /["“”]/.test(l));
    if (run.length >= 4 && looksLikeVerse(lines) && stops < 0.4 && !speaks) {
      joined.push({ type: 'verse', text: lines.join('\n'), lines });
    } else {
      joined.push(...run);
    }
    run = [];
  };
  for (const block of blocks) {
    if (block.type === 'paragraph' && block.text.length <= 60) run.push(block);
    else { flushRun(); joined.push(block); }
  }
  flushRun();
  return joined;
}
