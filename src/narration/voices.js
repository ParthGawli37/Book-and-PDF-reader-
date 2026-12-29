// Sends each sentence to the voice that should say it.

import { BrowserVoice, VoiceError } from './browser-voice.js';
import { StoryVoice } from './story-voice.js';

const SCRIPTS = [
  [/\p{Script=Devanagari}/gu, 'hi'], [/\p{Script=Arabic}/gu, 'ar'], [/\p{Script=Cyrillic}/gu, 'ru'], [/\p{Script=Greek}/gu, 'el'],
  [/[\p{Script=Hiragana}\p{Script=Katakana}]/gu, 'ja'], [/\p{Script=Hangul}/gu, 'ko'], [/\p{Script=Han}/gu, 'zh'],
  [/\p{Script=Bengali}/gu, 'bn'], [/\p{Script=Tamil}/gu, 'ta'], [/\p{Script=Telugu}/gu, 'te'], [/\p{Script=Gujarati}/gu, 'gu'],
];

// The language of text that is mostly not in Latin letters, or null.
export function otherLanguage(text) {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const found = SCRIPTS.find(([script]) => (text.match(script)?.length ?? 0) > letters / 2);
  return found ? found[1] : null;
}

export class Voices {
  constructor(browser = new BrowserVoice(), story = new StoryVoice()) {
    this.browser = browser;
    this.story = story;
  }

  async speak(units, { voice, rate }) {
    const text = units[0].speech;
    const language = otherLanguage(text);
    if (voice?.story && !language) {
      return this.story.speak(units.filter((unit) => !otherLanguage(unit.speech)), { voice, rate });
    }
    let speaker = voice?.story ? null : voice;
    if (language && !speaker?.lang.toLowerCase().startsWith(language)) {
      speaker = this.browser.voices().find((v) => v.lang.toLowerCase().startsWith(language)) ?? speaker;
      if (!speaker) throw new VoiceError('This device has no voice for this language.');
    }
    return this.browser.speak(text, { voice: speaker, rate });
  }

  prepare(units, { voice, rate }) {
    const ours = units.findIndex((unit) => otherLanguage(unit.speech));
    if (voice?.story) this.story.prepare(ours < 0 ? units : units.slice(0, ours), { voice, rate });
  }

  cancel() {
    this.browser.cancel();
    this.story.cancel();
  }
}
