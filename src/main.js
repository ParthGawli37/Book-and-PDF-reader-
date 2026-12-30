import '@fontsource-variable/literata';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './styles.css';
import { ACCEPT, OpenError, openFile } from './docs/open.js';
import { VoiceError } from './narration/browser-voice.js';
import { fetchIncluded } from './included-books.js';
import * as library from './library.js';
import { Narrator } from './narration/narrator.js';
import { MODEL } from './narration/story/downloads.js';
import { Voices } from './narration/voices.js';
import { PageView } from './page-view.js';
import { TeacherPanel } from './teacher/panel.js';
import { loadSettings, saveSettings } from './settings.js';
import { drawShelf, megabytes } from './shelf.js';
import { isKeeping, startKeeping, stopKeeping } from './storage.js';

const $ = (id) => document.getElementById(id);
const settings = loadSettings();
const engine = new Voices();
const { browser, story } = engine;
let doc = null;
let book = null; // where the open document is kept on the shelf
let page = 1;
let opening = 0;

const view = new PageView($('page'), (unit) => {
  view.light(unit.index);
  narrator.moveTo(page, unit.index);
  play();
});

const teacher = new TeacherPanel({
  place: () => ({ page, unit: view.units?.[view.lit] }),
  onAsk: () => narrator.pause(),
  onPage: async (number, sentence) => {
    await turnTo(number);
    if (page === number) view.lightText(sentence);
  },
  onToggle: () => { if (doc?.kind === 'pdf') redraw(); },
});

const narrator = new Narrator({
  engine,
  onUnit: (at, unit) => {
    if (at === page) view.light(unit?.index, true);
    keepPlace(at, unit?.index ?? 0);
  },
  onPage: (number) => showPage(number),
  onState: (playing) => {
    document.body.classList.toggle('reading', playing);
    teacher.rest(playing && Boolean(narrator.voice?.story));
    $('play').setAttribute('aria-label', playing ? 'Pause' : 'Read aloud');
  },
  onError: (error) => {
    if (!(error instanceof VoiceError)) console.error(error);
    notify(error instanceof VoiceError
      ? `${error.message} Try another voice, or reload the page.`
      : 'This page could not be read. Try the next one.');
  },
});

// Opening

async function open(file, { included } = {}) {
  if (!file) return;
  const attempt = ++opening;
  narrator.pause();
  notify(`Opening ${file.name}…`, false);
  let next;
  try {
    next = await openFile(file);
  } catch (error) {
    if (attempt !== opening) return;
    if (!(error instanceof OpenError)) console.error(error);
    notify(error instanceof OpenError ? error.message : 'This file could not be opened. The file may be damaged.');
    return;
  }
  if (attempt !== opening) {
    next.close();
    return;
  }
  const kept = await keep(file, next, included);
  if (attempt !== opening) {
    next.close();
    return;
  }
  doc?.close();
  doc = next;
  book = kept;
  narrator.load(doc);
  notify('');
  $('library').hidden = $('ask').hidden = false;
  $('welcome').hidden = true;
  $('controls').hidden = false;
  // The tab keeps its plain name, because browsers write tab names in the history.
  $('title').textContent = doc.title;
  $('count').textContent = `of ${doc.pageCount}`;
  view.lit = undefined;
  const at = Math.min(kept?.page ?? 1, doc.pageCount);
  narrator.moveTo(at, kept?.index ?? 0);
  await showPage(at);
  teacher.setBook(doc, at);
  if (kept?.index && page === at) view.light(kept.index, true);
  warnIfNoText(next);
  offerStory();
}

// The library

// Puts a book on the shelf. Reading carries on even if there is no room.
async function keep(file, opened, included) {
  try {
    return await library.addBook(file, { title: opened.title, pageCount: opened.pageCount, included });
  } catch (error) {
    console.warn('This book could not be put on the shelf.', error);
    return null;
  }
}

function keepPlace(at, index) {
  if (book) library.savePlace(book.id, at, index).catch(() => {});
}

async function showLibrary() {
  opening += 1;
  narrator.pause();
  $('page').hidden = $('controls').hidden = $('library').hidden = $('ask').hidden = $('offer').hidden = true;
  $('welcome').hidden = false;
  $('title').textContent = 'Book Reader';
  notify('');
  doc?.close();
  doc = book = null;
  teacher.setBook(null);
  narrator.load(null);
  $('desk').scrollTop = 0;
  await refreshShelf();
}

async function refreshShelf() {
  await library.loadShelf().catch((error) => console.warn(error));
  drawShelf($('shelf'), library.listBooks(), {
    onOpen: async (saved) => {
      const file = await library.getFile(saved.id).catch(() => null);
      if (file) open(file);
      else notify('This book is no longer on this device. Open the file again.');
    },
    onOpenIncluded: async (entry) => {
      const attempt = ++opening;
      const say = (part) => {
        if (attempt === opening) notify(`Getting ${entry.title}… ${Math.round(part * 100)}%`, false);
      };
      say(0);
      try {
        const file = await fetchIncluded(entry, say);
        if (attempt === opening) open(file, { included: entry.id });
      } catch {
        if (attempt === opening) notify(`${entry.title} could not be downloaded. Check your connection and try again.`);
      }
    },
    onRemove: async (saved) => {
      await library.removeBook(saved.id);
      refreshShelf();
    },
  });
}

async function warnIfNoText(opened) {
  for (let n = 1; n <= Math.min(opened.pageCount, 5); n += 1) {
    if ((await opened.getPage(n)).units.length || opened !== doc) return;
  }
  notify('The first pages have no readable text. They may be pictures of pages, which can’t be read aloud yet.');
}

function notify(message, isProblem = true) {
  $('notice').textContent = message;
  $('notice').hidden = !message;
  $('notice').classList.toggle('problem', isProblem);
}

// Moving around

async function showPage(number) {
  page = number;
  teacher.setPlace(number);
  $('number').value = number;
  $('previous').disabled = number <= 1;
  $('next').disabled = number >= doc.pageCount;
  view.lit = undefined;
  try {
    if (await view.show(doc, number, settings.zoom)) $('desk').scrollTop = 0;
  } catch (error) {
    console.error(error);
    notify('This page could not be shown.');
  }
}

async function turnTo(number) {
  if (!doc || !Number.isFinite(number)) return;
  const target = Math.min(Math.max(Math.round(number), 1), doc.pageCount);
  if (target === page) {
    $('number').value = page;
    return;
  }
  const playing = narrator.playing;
  narrator.pause();
  await showPage(target);
  if (page !== target) return; // turned again while this page was drawing
  narrator.moveTo(target);
  keepPlace(target, 0);
  if (playing) narrator.play();
}

function redraw() {
  if (doc) view.show(doc, page, settings.zoom);
}

function zoom(step) {
  settings.zoom = Math.min(2.5, Math.max(0.7, Math.round((settings.zoom + step) * 100) / 100));
  saveSettings(settings);
  redraw();
}

function togglePlay() {
  if (!doc) return;
  if (narrator.playing) narrator.pause();
  else play();
}

// With no browser voice, the storyteller is needed, and that is a download to
// be asked for rather than started.
function play() {
  if (narrator.voice?.story && !storyReady && !getting) showOffer();
  else narrator.play();
}

// Voices

function listVoices(atOnce = false) {
  const language = navigator.language.slice(0, 2).toLowerCase();
  const rank = (voice) => (voice.lang.toLowerCase().startsWith(language) ? 0 : voice.lang.startsWith('en') ? 1 : 2);
  const voices = [...browser.voices()].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const select = $('voice');
  const group = (label, options) => {
    const node = document.createElement('optgroup');
    node.label = label;
    node.append(...options);
    return node;
  };
  select.replaceChildren(
    group('Storyteller', story.voices().map((voice) => new Option(`${voice.name}, ${voice.about}`, voice.voiceURI))),
    ...(voices.length ? [group('This browser', voices.map((voice) => new Option(`${voice.name} (${voice.lang})`, voice.voiceURI)))] : []),
  );
  const usual = voices.find((v) => v.default && rank(v) === 0) ?? voices[0] ?? null;
  const wanted = [...story.voices(), ...voices].find((v) => v.voiceURI === settings.voice) ?? usual ?? story.voices()[0];
  select.value = wanted.voiceURI;
  // Until the storyteller has been downloaded, the browser's voice fills in.
  const chosen = wanted.story && !storyReady ? usual ?? wanted : wanted;
  if (narrator.voice?.voiceURI === chosen.voiceURI) return;
  // A voice that has just arrived takes over from the next sentence.
  if (narrator.voice && !atOnce) narrator.voice = chosen;
  else narrator.setVoice(chosen);
}

function chooseVoice(uri) {
  settings.voice = uri;
  settings.offered = true;
  saveSettings(settings);
  $('offer').hidden = true;
  if (uri.startsWith('story:')) getStory();
  listVoices(true);
}

let storyReady = false;
let getting = false;

async function getStory() {
  if (storyReady || getting) return;
  getting = true;
  try {
    const progress = (part) => notify(part < 1
      ? `Getting the storyteller voice… ${Math.round(part * 100)}%. You can start reading now.`
      : 'Starting the storyteller voice…', false);
    progress(0);
    await story.load(progress);
    storyReady = true;
    notify('');
    listVoices();
    narrator.getReady();
  } catch (error) {
    console.warn(error);
    notify('The storyteller voice could not be downloaded. Check your connection, then choose it again under Voice.');
  } finally {
    getting = false;
  }
}

// Asked once, when the first book is open, because it is a large download.
async function offerStory() {
  const saved = await story.isSaved();
  if (saved && (!settings.voice || settings.voice.startsWith('story:'))) {
    if (!settings.voice) settings.voice = story.voices()[0].voiceURI;
    storyReady = true;
    story.load().then(() => narrator.getReady(), () => { storyReady = false; });
    listVoices();
  } else if (!settings.offered && !saved && doc) {
    showOffer();
  }
}

function showOffer() {
  $('offer-text').textContent = `Hear it told, not just read out. The storyteller voice is free, works on your device and downloads ${isKeeping() ? 'once' : 'each time you open Book Reader'} (${megabytes(MODEL.bytes)}).`;
  $('offer').hidden = false;
}

let warnedSlow = false;
story.onWaiting = (waiting) => {
  document.body.classList.toggle('waiting', waiting);
  if (waiting && story.effort > 1 && !warnedSlow) {
    warnedSlow = true;
    notify('This device is slow for the storyteller voice, so there may be gaps. A browser voice will be smoother.', false);
  }
};

// Wiring

$('file').accept = ACCEPT;
$('open').onclick = $('choose').onclick = () => $('file').click();
$('file').onchange = (event) => {
  open(event.target.files[0]);
  event.target.value = '';
};
$('play').onclick = togglePlay;
$('previous').onclick = () => turnTo(page - 1);
$('next').onclick = () => turnTo(page + 1);
$('go').onsubmit = (event) => {
  event.preventDefault();
  turnTo(parseInt($('number').value, 10) || page);
};
$('number').onchange = () => turnTo(parseInt($('number').value, 10) || page);
$('smaller').onclick = () => zoom(-0.15);
$('larger').onclick = () => zoom(0.15);
$('rate').value = String(settings.rate);
narrator.rate = settings.rate;
$('rate').onchange = (event) => {
  settings.rate = Number(event.target.value);
  saveSettings(settings);
  narrator.setRate(settings.rate);
};
$('voice').onchange = (event) => chooseVoice(event.target.value);
$('offer-yes').onclick = () => chooseVoice(settings.voice.startsWith('story:') ? settings.voice : story.voices()[0].voiceURI);
$('offer-no').onclick = () => {
  settings.offered = true;
  saveSettings(settings);
  $('offer').hidden = true;
};
$('library').onclick = showLibrary;
$('keep').checked = isKeeping();
$('keep').onchange = async (event) => {
  const box = event.target;
  box.disabled = true;
  try {
    if (box.checked) {
      await startKeeping();
      saveSettings(settings);
      await library.saveEverything();
    } else {
      await library.bringIntoMemory();
      await stopKeeping();
    }
  } catch (error) {
    console.warn(error);
    notify(box.checked ? 'Your library could not all be kept on this device. There may not be enough room.' : 'Some saved files could not be cleared. Try again.');
  }
  box.checked = isKeeping();
  box.disabled = false;
};

addEventListener('dragover', (event) => {
  event.preventDefault();
  document.body.classList.add('dropping');
});
addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) document.body.classList.remove('dropping');
});
addEventListener('drop', (event) => {
  event.preventDefault();
  document.body.classList.remove('dropping');
  open(event.dataTransfer.files[0]);
});
addEventListener('keydown', (event) => {
  if (!doc || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.closest('input, select, button, #teacher')) return;
  if (event.key === ' ') togglePlay();
  else if (event.key === 'ArrowLeft') turnTo(page - 1);
  else if (event.key === 'ArrowRight') turnTo(page + 1);
  else return;
  event.preventDefault();
});
let resizing;
let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === width || doc?.kind !== 'pdf') return;
  width = innerWidth;
  clearTimeout(resizing);
  resizing = setTimeout(redraw, 200);
});
addEventListener('pagehide', () => narrator.pause());

listVoices();
browser.onVoicesChanged(() => listVoices());
refreshShelf();
