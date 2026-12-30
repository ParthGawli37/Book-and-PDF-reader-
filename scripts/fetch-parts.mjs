// Gathers what the teacher runs on: DocIntel, unchanged, from its own
// repository, the Python packages it uses, and a Python that runs in the
// browser. Also the decoders for some kinds of picture in PDFs. Runs before a
// build. Everything is pinned and checked.

import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { unzipSync, zipSync } from 'fflate';

const DOCINTEL = 'f5f78b73c3fb6069eba7c8a47ec99c229194b5cd';
const PACKAGES = [
  ['8a/8c/824a686c4ba815ddb0722f9e66272088bccd4e1ae1d2f7015375e4a4fc7f/pydantic-2.14.4-py3-none-any.whl', '653a2ad9f6d8858529c77c72717d0ea991d6c6837fe683246b2f4b2bbfc3fadc'],
  ['83/47/375ab34f3907a0f40cebe2c3cea3e2c25dcf58e0f591991b85604b7258fc/pydantic_core-2.50.5-cp314-cp314-pyemscripten_2026_0_wasm32.whl', 'b2910ec0fa5aeb9bef70156f2b79f4783978fdcfaa7b2f1b5d1814458d2e79a1'],
  ['03/bb/0b255999cbec85fd50dbfcbc231f2a4c2ad074e5684621e172ecb3740c42/numpy-2.6.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl', '25d2d483a1f15de63ea4a840f2ba0995bcf6e752a51394d67d3460632022a7fc'],
  ['2a/21/f691fb2613100a62b3fa91e9988c991e9ca5b89ea31c0d3152a3210344f9/rank_bm25-0.2.2-py3-none-any.whl', '7bd4a95571adadfc271746fa146a4bcfd89c0cf731e49c3d1ad863290adbe8ae'],
  ['a9/18/489c97b834dfff9cf2fc2507cede4bcd4b11e67f84bc462acd1992496f86/structlog-26.1.0-py3-none-any.whl', 'e081a26d6c373e6d201eca24eede26d8ffab07f88f477822e679183428d3d91e'],
  ['49/d3/b8441a820a491ddfc024b0b0cf0393375b75ea13866d9c66727e54c2fc80/typing_extensions-4.16.0-py3-none-any.whl', '481caa481374e813c1b176ada14e97f1f67a4539ce9cfeb3f350d78d6370c2e8'],
  ['55/0d/2169574afa94e34f477ceba1e739ae508ddc920b8a54c9e8fa6427054fda/annotated_types-0.9.0-py3-none-any.whl', 'aaec44242fa1ca64010f6ee8b9f5c19108ad9d0ffed1bdf51a6676c639261ed0'],
  ['de/0c/ea2544850a7c135e15033a5c7a8e7211136184b7ae63e2239d557c2b3019/typing_inspection-0.4.5-py3-none-any.whl', 'bc210535442b39e1bf2805e0c7a17dfd6a4ace760c84c7f7d16245d23a6b1c39'],
  ['d3/35/b4540541f66c9bd9508e44e1147af2032a43bed1f279a696c22dfa4e0e4e/pydantic_settings-2.16.4-py3-none-any.whl', '4847e7bee4579e8cc3c74beb22e462807270811e6aaadb4d07271a481e9daa75'],
  ['d8/a4/fcf237989bf55cbec89815d0520bc804748ff216537b905b8bc1efa902b6/python_dotenv-1.2.5-py3-none-any.whl', '073c49d7fb901a4825ab4a42bb8c4b18e1a13b7b920344888a6f40dc1f9ae300'],
  ['88/c6/92fcd42f1ba33e1184263f25bfabf3d27c383410470f169e4b8163bf9c17/beautifulsoup4-4.15.0-py3-none-any.whl', 'd6f88de62e1d4e38ecb1077eb9724cd0eff29d2a08ca16a401e9b9e93f117cf9'],
  ['68/61/738a07f9d9db838bb0b81d3c99f3e0c812cbff141863174fcd6d5dea5517/soupsieve-4.1.6-py3-none-any.whl', '85558f511c7d71e6695637939f3ff5997d54100abeca44df0d02903fe9368808'],
];
// The parts of DocIntel that read, index, search and cite. The rest is its
// server, its Qdrant client and its NVIDIA client, which are not used here.
const PARTS = /^docintel\/(?:__init__\.py|(?:core|citations|indexing|retrieval|ingestion\/chunking|ingestion\/processing)\/[^/]+\.py|ingestion\/(?:__init__|pipeline)\.py)$/;
const NOT_NEEDED = /(?:^|\/)(?:tests?|_examples|f2py|typing\/tests|testing\/tests|__pycache__)\/|\.(?:pyi|h|a|c|lib)$|^numpy\/(?:_core\/include|random\/lib)\//;

const out = new URL('../public/teacher/', import.meta.url);
const version = createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex');
if (await readFile(new URL('version.txt', out), 'utf8').catch(() => '') === version) process.exit();

async function get(url, sha256) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (sha256 && createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error(`${url} is not the expected file`);
      return bytes;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => { setTimeout(resolve, attempt * 2000); });
    }
  }
}

console.log('Getting DocIntel and Python for the teacher…');
await mkdir(out, { recursive: true });
const files = {};
for (const [path, sha256] of PACKAGES) {
  const wheel = unzipSync(await get(`https://files.pythonhosted.org/packages/${path}`, sha256));
  for (const [name, bytes] of Object.entries(wheel)) if (bytes.length && !NOT_NEEDED.test(name)) files[name] = bytes;
}
const repository = unzipSync(await get(`https://codeload.github.com/ParthGawli37/docintel-platform/zip/${DOCINTEL}`));
for (const [name, bytes] of Object.entries(repository)) {
  const inside = name.split('/src/')[1];
  if (inside && PARTS.test(inside)) files[inside] = bytes;
}
await writeFile(new URL('python.zip', out), zipSync(files, { level: 9 }));
for (const name of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  await copyFile(new URL(`../node_modules/pyodide/${name}`, import.meta.url), new URL(name, out));
}
const pdf = new URL('../public/pdf/', import.meta.url);
await mkdir(pdf, { recursive: true });
for (const name of ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm']) {
  await copyFile(new URL(`../node_modules/pdfjs-dist/wasm/${name}`, import.meta.url), new URL(name, pdf));
}
await writeFile(new URL('version.txt', out), version);
