import { download } from './storage.js';

// Openly licensed books that come with the library. Each is fetched only when
// someone opens it.

const HOME = 'https://raw.githubusercontent.com/ParthGawli37/Book-and-PDF-reader-/books/';

export const INCLUDED = [
  {
    id: 'dive-into-deep-learning',
    title: 'Dive into Deep Learning',
    authors: 'Aston Zhang, Zachary C. Lipton, Mu Li and Alexander J. Smola',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    source: 'https://d2l.ai',
    file: 'dive-into-deep-learning.pdf',
    bookId: 'b3129f44c4a26b534176bb0f83d85e1e', // so a copy someone uploads is recognised
    bytes: 44_685_994,
  },
  {
    id: 'the-nature-of-code',
    title: 'The Nature of Code',
    authors: 'Daniel Shiffman',
    licence: 'CC BY-NC 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-nc/3.0/',
    source: 'https://natureofcode.com',
    file: 'the-nature-of-code.pdf',
    bookId: 'e78989cf8cf6bad3201b25eb26680a17',
    bytes: 17_548_905,
  },
];

export const fetchIncluded = async (book, onProgress) =>
  new File([await download(HOME + book.file, onProgress, book.bytes)], book.file);
