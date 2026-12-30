// The two small models the teacher uses, and where they come from.

import { fetchOnce, isSaved as isUrlSaved } from '../storage.js';

const test = import.meta.env?.VITE_TEACHER_SHA256; // the app's own tests use a tiny stand-in for both
const testBytes = Number(import.meta.env?.VITE_TEACHER_BYTES);

export const ANSWERS = {
  url: 'https://huggingface.co/lmstudio-community/Qwen3.5-0.8B-GGUF/resolve/26bab2c9369648924251c0ebb3dae012f5147707/Qwen3.5-0.8B-Q4_K_M.gguf',
  bytes: testBytes || 527_502_816,
  sha256: test ?? 'f5b14da98939b60bbe1019a964eba656407e1e0b64f1fe3003ff6d650e93bfec',
};
export const MEANINGS = {
  url: 'https://huggingface.co/CompendiumLabs/bge-small-en-v1.5-gguf/resolve/d32f8c040ea3b516330eeb75b72bcc2d3a780ab7/bge-small-en-v1.5-q8_0.gguf',
  bytes: testBytes || 36_806_944,
  sha256: test ?? 'ec38e8da142596baa913124ae50550de284b6916bf59577ef2f0cb9660c2f514',
};
export const TOTAL = ANSWERS.bytes + MEANINGS.bytes;

export const isSaved = () => isUrlSaved(ANSWERS.url);

export async function fetchModels(onProgress) {
  const got = [0, 0];
  const share = (i, { bytes }) => (part) => {
    got[i] = part * bytes;
    onProgress?.((got[0] + got[1]) / TOTAL);
  };
  const [meanings, answers] = await Promise.all([MEANINGS, ANSWERS]
    .map((model, i) => fetchOnce(model.url, { ...model, onProgress: share(i, model) })));
  return { meanings: meanings.buffer, answers: answers.buffer };
}
