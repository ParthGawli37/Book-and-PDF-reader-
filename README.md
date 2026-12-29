# Book Reader

Open a book or document and have it read aloud. The sentence being read lights up on the page, and pages turn by themselves.

Everything happens on your own device. Files you open are not uploaded by Book Reader, and there is no account or key to set up.

## Start it

You need [Node.js](https://nodejs.org) 22.13 or newer.

```sh
git clone https://github.com/ParthGawli37/Book-and-PDF-reader-.git
cd Book-and-PDF-reader-
npm install
npm start
```

Your browser opens with Book Reader ready. Choose a file, then press the yellow play button.

## What it opens

| Type | Files |
| --- | --- |
| Books and documents | `.pdf`, `.epub`, `.docx` |
| Text | `.txt`, `.md` |
| Saved web pages | `.html`, `.htm` |

Scanned PDFs that are only pictures of pages can't be read yet, and neither can books with copy protection.

## How it reads

- Two-column pages are read one column at a time.
- Page numbers and repeated headers are skipped.
- Words split across two lines are joined again.
- Poems are read line by line, with a pause that follows the punctuation.
- Headings, paragraphs and list items each get their own pause.

Click any sentence to start from there. Voice, speed and text size are at the bottom of the screen.

For now the voices are the ones your browser and computer provide, so they differ between devices. Some browsers also list online voices, and those send the text being read to the browser's maker. If no voice is listed, try Chrome, Edge or Safari.

## Known limits

- Computer code, formulas and tables in PDFs are read as plain text, which can sound odd.
- Books are not saved yet. You open the file again each time.

## Coming next

1. Expressive storyteller voices that run on your device, and a library that saves your books and your place.
2. An optional teacher that answers questions about the open book.
3. A link that opens the app with nothing to install.

## For developers

```sh
npm test            # everything
npm run test:unit   # text and layout rules
npm run test:app    # the real app in Chromium
npm run build       # static site in dist/
```

The app tests need a browser once: `npx playwright install chromium`. To use a browser you already have, set `CHROME_PATH` to it.

| Folder | What it does |
| --- | --- |
| `src/docs` | Opens each file type and turns it into headings, paragraphs, lists and verse |
| `src/text` | Splits sentences, prepares them for speech and sets the pauses |
| `src/narration` | Reads sentences in order through a voice that can be swapped |
