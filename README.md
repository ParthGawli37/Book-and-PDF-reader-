# Book Reader

Open a book or document and have it read aloud. The sentence being read lights up on the page, and pages turn by themselves. A built-in teacher explains what you are reading.

Everything happens on your own device. Book Reader does not upload the files you open, and there is no account or key to set up.

## Install it on Windows

Open PowerShell from the Start menu, paste this line and press Enter:

```powershell
irm https://raw.githubusercontent.com/ParthGawli37/Book-and-PDF-reader-/main/install.ps1 | iex
```

It is a download of about 20 MB. You need nothing else installed, and no admin rights.

| To | Type in any terminal |
| --- | --- |
| Open it | `bookreader` |
| Remove it | `bookreader remove` |
| Update it | the install line again |

You can also open it from the Start menu. It uses Microsoft Edge, or Google Chrome if Edge is missing, in a window of its own that is separate from your normal browsing.

Removing it deletes the app, its Start menu entry, the `bookreader` command and any library you chose to keep. The only trace left is what Windows itself records, such as the commands typed in your terminal.

You can read [the install script](install.ps1) before running it.

## Run it on a Mac or Linux

There is no installer for these yet. You need [Node.js](https://nodejs.org) 22.13 or newer.

```sh
git clone --depth 1 https://github.com/ParthGawli37/Book-and-PDF-reader-.git
cd Book-and-PDF-reader-
npm install
npm start
```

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
- Plays in e-books, Word, web and text files are set out as speakers, lines and stage directions. In a PDF they are read as ordinary text.
- Tables in those files are read a row at a time.
- Amounts, temperatures and fractions are said naturally: ½ is "half a" and 180°C is "180 degrees Celsius".
- Headings, paragraphs and list items each get their own pause.
- Code and formulas are announced ("There is some code here") instead of being spelled out. Notes printed beside code are read after it.

Click any sentence to start from there. Voice, speed and text size are at the bottom of the screen.

## Voices

**Storyteller** voices say several sentences in one breath, so the tone carries from one to the next. There are eight, American and British, listed alphabetically. Bella is used until you choose another, and your choice stays until you change it. They run on your device, and the text never leaves it. The voice is a 92 MB download from Hugging Face, and Book Reader asks before getting it. It speaks English only.

**This browser** lists the voices your browser and computer provide. They start at once, and other languages use them. Some browsers also list online voices, which send the text to the browser's maker.

## The teacher

Choose **Ask the teacher** while a book is open. You can ask a question, or have the page or sentence you are on explained in simpler words. Under each answer to a question are the lines it came from, with a page number you can click.

It works out what kind of writing is open and explains it to suit: a story, a poem, a play, a textbook, advice such as a money book, or a news article. You can change that under **Explain it as**.

Everything runs on your device, with no account, key or outside AI service. The first time you open it, Book Reader asks before downloading its two small models from Hugging Face (564 MB together). It needs about 2 GB of free memory. On a computer without a graphics card an answer can take 5 to 15 seconds to begin, and up to 30 while it is still reading a very long book. Browsers other than Edge and Chrome may be slower.

**It can be wrong.** It is a small model. When we tried it on two books and four short texts it usually found the right pages, but it sometimes explained them wrongly, most of all with poems and old plays. Check it against the lines from the book. It warns you when an answer has a number or name that is not in those lines.

### Built on DocIntel

The teacher is an agent built with [DocIntel](https://github.com/ParthGawli37/docintel-platform). DocIntel's own code, unchanged, cuts up the book, indexes it, searches it by words and meaning together, and cites the passages. It runs in the browser on [Pyodide](https://pyodide.org). [`book_teacher.py`](src/teacher/book_teacher.py) supplies the pieces DocIntel leaves open: the open book as the source, memory instead of Qdrant, and the two small models instead of NVIDIA's.

## What stays on your device

Books, your place in them, settings, your questions and the downloaded voice and teacher are held in memory. Closing Book Reader clears them all, so the voice and teacher download again and your choices go back to the defaults next time.

If you would rather keep them, turn on **Keep my library on this device** at the bottom of the library. Turning it off again deletes everything it saved.

On Windows, the installed app also deletes its whole browser profile when you close it, so no history or cache is left. If the computer shuts down while Book Reader is open, that happens the next time you open it.

If you run it with `npm start` instead, your normal browser records the page address in its history, and may keep small compiled copies of the app's own scripts, as it does for any website.

## Books in the library

| Book | Authors | Licence |
| --- | --- | --- |
| [Dive into Deep Learning](https://d2l.ai) | Aston Zhang, Zachary C. Lipton, Mu Li, Alexander J. Smola | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [The Nature of Code](https://natureofcode.com) | Daniel Shiffman | [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/), non-commercial use only |

They are unchanged copies, kept on the [`books`](https://github.com/ParthGawli37/Book-and-PDF-reader-/tree/books) branch and downloaded only when someone opens one.

## Known limits

- One voice reads everything. It does not change for each character or for a sad or funny scene.
- The teacher works best in English.
- Tables in PDFs are read as plain text, which can sound odd. Unusual formulas can still slip through as text.
- On slow computers and phones the storyteller voice may leave gaps. Book Reader says so when that happens.

## For developers

```sh
npm test            # everything
npm run test:unit   # text and layout rules
npm run test:app    # the real app in Chromium
npm run build       # static site in dist/
```

GitHub runs all of these on every push, then installs, uses and removes the app on a real Windows machine. When `main` passes, the ready-made app goes to the `app` branch, which the installer downloads.

The app tests need a browser once: `npx playwright install chromium`. To use a browser you already have, set `CHROME_PATH` to it.

| Folder | What it does |
| --- | --- |
| `src/docs` | Opens each file type and turns it into headings, paragraphs, lists and verse |
| `src/text` | Splits sentences, prepares them for speech and sets the pauses |
| `src/narration` | Reads sentences in order through a voice that can be swapped |
| `src/narration/story` | The storyteller voice: sounds, speech and cutting it into sentences |
| `src/teacher` | The teacher: its panel, kinds of writing, models, and the agent built on DocIntel |
| `scripts/fetch-parts.mjs` | Gathers DocIntel, its Python packages and the PDF picture decoders before a build, at fixed versions |
| `src/storage.js` | The only place that writes to the device, and only when asked |
| `install.ps1`, `windows` | The Windows installer, and the launcher that opens, clears up and removes the app |
| `public/_headers` | What a web host should send: no stored copies, and several processor cores for the voice |

## Credits

The teacher's answers come from [Qwen3.5 0.8B](https://huggingface.co/Qwen/Qwen3.5-0.8B) (Apache 2.0) and its search from [BGE small](https://huggingface.co/BAAI/bge-small-en-v1.5) (MIT). They run on [wllama](https://github.com/ngxson/wllama) and [llama.cpp](https://github.com/ggml-org/llama.cpp) (MIT), and DocIntel runs on [Pyodide](https://pyodide.org) (MPL 2.0).

The storyteller voice is [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), run with [ONNX Runtime](https://onnxruntime.ai) (MIT). Pronunciation comes from [phonemizer.js](https://github.com/xenova/phonemizer.js), which contains [eSpeak NG](https://github.com/espeak-ng/espeak-ng) (GPL 3.0).
