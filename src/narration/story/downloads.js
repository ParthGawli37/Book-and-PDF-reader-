// Fetches the voice. It is only kept between visits if the reader keeps their
// library on the device.

import { download, downloads } from '../../storage.js';

const HOME = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/dd4401a9add81ac692d20e240d22ec9dda82cc29/';

export const MODEL = {
  path: 'onnx/model_quantized.onnx',
  bytes: 92_361_055,
  // The app's own tests use a tiny stand-in for the voice.
  sha256: import.meta.env?.VITE_VOICE_SHA256 ?? 'c0c02b3299fd97c34ea92a98e6d41eaa1a739c8f77bf685aac34bd7b34c1132c',
};

export async function isSaved() {
  return Boolean(await (await downloads())?.match(HOME + MODEL.path));
}

export const fetchModel = (onProgress) => fetchOnce(MODEL.path, { onProgress, ...MODEL });

export async function fetchStyle(voice) {
  return new Float32Array(await fetchOnce(`voices/${voice}.bin`));
}

async function fetchOnce(path, { onProgress, bytes, sha256 } = {}) {
  const store = await downloads();
  const saved = await store?.match(HOME + path);
  if (saved) return saved.arrayBuffer();
  const { buffer } = await download(HOME + path, onProgress, bytes);
  if (sha256 && (await hash(buffer)) !== sha256) throw new Error('The download was damaged');
  await store?.put(HOME + path, new Response(buffer)).catch(() => {});
  return buffer;
}

async function hash(buffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
