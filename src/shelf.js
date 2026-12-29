// The shelf of books on the first screen.

import { INCLUDED } from './included-books.js';

const CLOTHS = ['#7a2e2a', '#2c4a6e', '#5b4a1f', '#3d3a5c', '#17403a', '#6b3a56', '#8a4b20'];
const clothFor = (title) => CLOTHS[[...title].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 9973, 7) % CLOTHS.length];

const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

export const megabytes = (bytes) => `${Math.round(bytes / 1_000_000)} MB`;

function cover(title, share, onOpen) {
  const button = make('button', { type: 'button', className: 'cover', onclick: onOpen }, make('span', { textContent: title }));
  button.style.background = clothFor(title);
  if (share) button.append(make('i', { ariaHidden: 'true', style: `width:${Math.max(3, share * 100)}%` }));
  return button;
}

export function drawShelf(list, books, { onOpen, onOpenIncluded, onRemove }) {
  const saved = books.map((book) => {
    const credit = INCLUDED.find((entry) => entry.id === book.included);
    const share = book.pageCount > 1 ? (book.page - 1) / (book.pageCount - 1) : 0;
    const place = book.pageCount > 1 ? `Page ${book.page} of ${book.pageCount}` : 'One page';
    return make('li', {},
      cover(book.title, share, () => onOpen(book)),
      make('p', { textContent: place }),
      ...(credit ? [creditFor(credit)] : []),
      make('button', { type: 'button', className: 'remove', textContent: 'Remove', ariaLabel: `Remove ${book.title}`, onclick: () => onRemove(book) }));
  });
  const waiting = INCLUDED.filter((entry) => !books.some((book) => book.included === entry.id)).map((entry) => make('li', {},
    cover(entry.title, 0, () => onOpenIncluded(entry)),
    make('p', { textContent: `Free to read, downloads ${megabytes(entry.bytes)}` }),
    creditFor(entry)));
  list.replaceChildren(...saved, ...waiting);
}

const link = (href, textContent) => make('a', { href, textContent, target: '_blank', rel: 'noopener' });

const creditFor = ({ authors, licence, licenceUrl, source }) => make('p', { className: 'credit' },
  `By ${authors}. `, link(source, 'Source'), ', ', link(licenceUrl, licence));
