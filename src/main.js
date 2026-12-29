import '@fontsource-variable/literata';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './styles.css';
import { ACCEPT, OpenError, openFile } from './docs/open.js';
import { BrowserVoice, VoiceError } from './narration/browser-voice.js';
import { Narrator } from './narration/narrator.js';
import { PageView } from './page-view.js';
import { loadSettings, saveSettings } from './settings.js';

const $ = (id) => document.getElementById(id);
const settings = loadSettings();
const engine = new BrowserVoice();
let doc = null;
let page = 1;
let opening = 0;

const view = new PageView($('page'), (unit) => {
  narrator.moveTo(page, unit.index);
  narrator.play();
});

const narrator = new Narrator({
  engine,
  onUnit: (at, unit) => {
    if (at === page) view.light(unit?.index, true);
  },
  onPage: (number) => showPage(number),
  onState: (playing) => {
    document.body.classList.toggle('reading', playing);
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

async function open(file) {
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
  doc?.close();
  doc = next;
  narrator.load(doc);
  notify('');
  $('welcome').hidden = true;
  $('controls').hidden = false;
  $('title').textContent = doc.title;
  document.title = `${doc.title} – Book Reader`;
  $('count').textContent = `of ${doc.pageCount}`;
  view.lit = undefined;
  await showPage(1);
  warnIfNoText(doc);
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
  else narrator.play();
}

// Voices

function listVoices() {
  const language = navigator.language.slice(0, 2).toLowerCase();
  const rank = (voice) => (voice.lang.toLowerCase().startsWith(language) ? 0 : voice.lang.startsWith('en') ? 1 : 2);
  const voices = [...engine.voices()].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const select = $('voice');
  select.replaceChildren(...voices.map((voice) => new Option(`${voice.name} (${voice.lang})`, voice.voiceURI)));
  select.disabled = !voices.length;
  if (!voices.length) select.append(new Option('No voices found', ''));
  const chosen = voices.find((v) => v.voiceURI === settings.voice)
    ?? voices.find((v) => v.default && rank(v) === 0) ?? voices[0] ?? null;
  if (chosen) select.value = chosen.voiceURI;
  if (narrator.voice?.voiceURI !== chosen?.voiceURI) narrator.setVoice(chosen);
}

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
$('voice').onchange = (event) => {
  settings.voice = event.target.value;
  saveSettings(settings);
  narrator.setVoice(engine.voices().find((v) => v.voiceURI === settings.voice) ?? null);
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
  if (event.target.closest('input, select, button')) return;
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
engine.onVoicesChanged(listVoices);
