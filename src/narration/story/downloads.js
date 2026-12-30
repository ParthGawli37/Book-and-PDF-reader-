// Where the storyteller voice comes from.

import { fetchOnce, isSaved as isUrlSaved } from '../../storage.js';

const HOME = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/dd4401a9add81ac692d20e240d22ec9dda82cc29/';

export const MODEL = {
  url: `${HOME}onnx/model_quantized.onnx`,
  bytes: 92_361_055,
  // The app's own tests use a tiny stand-in for the voice.
  sha256: import.meta.env?.VITE_VOICE_SHA256 ?? 'c0c02b3299fd97c34ea92a98e6d41eaa1a739c8f77bf685aac34bd7b34c1132c',
};

export const isSaved = () => isUrlSaved(MODEL.url);

export const fetchModel = async (onProgress) => (await fetchOnce(MODEL.url, { onProgress, ...MODEL })).buffer;

export async function fetchStyle(voice) {
  return new Float32Array((await fetchOnce(`${HOME}voices/${voice}.bin`)).buffer);
}
