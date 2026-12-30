// Runs the teacher away from the page: DocIntel in Python, and two small
// models. Nothing here talks to a server or writes to the device.

import { LoggerWithoutDebug, Wllama } from '@wllama/wllama';
import wasmUrl from '@wllama/wllama/esm/wasm/wllama.wasm?url';
import { loadPyodide } from 'pyodide';
import source from './book_teacher.py?raw';

// Handing over bytes, not an address, stops the browser from keeping a compiled
// copy on the device.
const bytesOf = async (response) => (await response).arrayBuffer();
WebAssembly.compileStreaming = async (response) => WebAssembly.compile(await bytesOf(response));
WebAssembly.instantiateStreaming = async (response, imports) => WebAssembly.instantiate(await bytesOf(response), imports);

let teacher = null;
let answers = null;
let meanings = null;
let place = 1;
let resting = false;
let wake = null;
let stop = null;

const logger = { ...LoggerWithoutDebug, log() {}, info() {}, warn() {}, error: (...parts) => console.warn(...parts) };

// A file the model can be read from while it only exists in memory. A Blob this
// large may be moved to the disk by the browser.
const canReadFromMemory = Boolean(WebAssembly.Suspending);
function inMemory(buffer) {
  if (!canReadFromMemory) return new Blob([buffer]);
  let held = buffer;
  return {
    size: buffer.byteLength,
    slice: (from, to) => ({ arrayBuffer: async () => held.slice(from, to) }),
    letGo() { held = null; },
  };
}

// A graphics card that Windows only imitates in software is far slower than the
// processor, so it is not used.
async function hasGraphicsCard() {
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null);
  if (!adapter) return false;
  const { isFallbackAdapter, description, vendor, architecture } = adapter.info ?? {};
  return !isFallbackAdapter && !/basic render|warp|swiftshader|llvmpipe|software/i.test(`${description} ${vendor} ${architecture}`);
}

async function openModel(buffer, options) {
  const file = inMemory(buffer);
  const open = async (more) => {
    const model = new Wllama({ default: new URL(wasmUrl, self.location.href).href }, { logger, suppressNativeLog: true });
    try {
      await model.loadModel([file], { ...options, ...more });
      return model;
    } catch (error) {
      await model.exit().catch(() => {});
      throw error;
    }
  };
  const processorOnly = { n_gpu_layers: 0 };
  const model = options.n_gpu_layers === 0 || !(await hasGraphicsCard())
    ? await open(processorOnly)
    : await open({}).catch((error) => {
      console.warn('The teacher is using the processor, because the graphics card did not work.', error);
      return open(processorOnly);
    });
  file.letGo?.();
  return model;
}

// The search model takes 512 word pieces. Prose fits, but a page of code or
// symbols may not, so the end of it is left out.
const LIMIT = 500;
async function embed(texts) {
  const vectors = [];
  for (const text of texts.toJs?.() ?? texts) {
    const pieces = await meanings.tokenize(text);
    const input = pieces.length > LIMIT ? await meanings.detokenize(pieces.slice(0, LIMIT - 20)) : text;
    const { data: [{ embedding }] } = await meanings.createEmbedding({ input });
    const size = Math.hypot(...embedding) || 1;
    vectors.push(embedding.map((n) => n / size));
  }
  return vectors;
}

const repeatsItself = (text) => {
  const sentences = text.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter((sentence) => sentence.length > 12);
  return sentences.indexOf(sentences.at(-1)) < sentences.length - 1;
};

let earlier = [];
async function* generate(style, content) {
  stop = new AbortController();
  const stream = await answers.createChatCompletion({
    messages: [{ role: 'system', content: style }, ...earlier, { role: 'user', content }],
    max_tokens: 220,
    temperature: 0,
    stream: true,
    abortSignal: stop.signal,
    chat_template_kwargs: { enable_thinking: false },
  });
  let said = '';
  for await (const part of stream) {
    const text = part.choices?.[0]?.delta?.content;
    if (!text) continue;
    said += text;
    // A small model can go round in circles. A penalty for repeating would
    // steer it away from the book's own words, so it is stopped instead.
    if (/[.!?]\s*$/.test(said) && repeatsItself(said)) {
      stop.abort();
      return;
    }
    yield text;
  }
}

async function start({ models, files }) {
  const cores = navigator.hardwareConcurrency || 2;
  const python = loadPyodide({ indexURL: files, packageBaseUrl: files }).then(async (py) => {
    const packages = await fetch(`${files}python.zip`, { cache: 'no-store' });
    if (!packages.ok) throw new Error('The teacher is missing from this copy of the app');
    py.unpackArchive(await packages.arrayBuffer(), 'zip', { extractDir: '/lib/python3.14/site-packages' });
    return py;
  });
  const opened = Promise.all([
    openModel(models.meanings, { embeddings: true, pooling_type: 'LLAMA_POOLING_TYPE_CLS', n_ctx: 512, n_batch: 512, n_ubatch: 512, n_gpu_layers: 0, n_threads: Math.max(1, Math.floor(cores / 2)) }),
    openModel(models.answers, { n_ctx: 4096, n_threads: Math.max(1, Math.min(8, cores - 1)) }),
  ]);
  const [py] = await Promise.all([python, opened]);
  [meanings, answers] = await opened;
  const module = py.toPy({});
  await py.runPythonAsync(source, { globals: module });
  let asking = null;
  tellFor = (id) => { asking = id; };
  teacher = module.get('make_teacher')(embed, generate, (kind, value) => self.postMessage({ id: asking, [kind]: value }));
  learn();
}
let tellFor = null;

// Works through the book in the background, but never while an answer or the
// storyteller needs the processor.
let answering = false;
async function learn() {
  for (;;) {
    const left = answering || resting ? 0 : await quietly(() => teacher.learn(place, 4)).catch((error) => {
      console.warn('Part of the book could not be learned.', error);
      return 0;
    });
    self.postMessage({ left });
    if (!left) await new Promise((resolve) => { wake = resolve; });
  }
}

// One thing at a time in the search model and the index.
let queue = Promise.resolve();
function quietly(job) {
  const done = queue.then(job);
  queue = done.catch(() => {});
  return done;
}

const jobs = {
  start,
  open: () => quietly(() => teacher.open()),
  async add({ pages }) {
    await quietly(() => teacher.add(pages));
    wake?.();
  },
  async ask({ question, search, style, page, pageOnly, count, before }, id) {
    answering = true;
    try {
      earlier = before;
      await quietly(() => {
        tellFor(id);
        return teacher.answer(question, search, style, page, pageOnly, count);
      });
    } finally {
      answering = false;
      wake?.();
    }
  },
};

self.onmessage = async ({ data }) => {
  if (data.job === 'stop') { stop?.abort(); return; }
  if (data.job === 'rest') { ({ resting } = data); wake?.(); return; }
  if (data.job === 'place') { place = data.page; return; }
  try {
    await jobs[data.job](data, data.id);
    self.postMessage({ id: data.id, done: true });
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error?.message ?? error), stopped: Boolean(stop?.signal.aborted) });
  }
};
