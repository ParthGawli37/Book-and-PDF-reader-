// Asks the real teacher a question in the installed app on a real Windows computer.
//   node tests/windows-teacher.mjs path/to/app.zip

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { bookreader, close, home, install, open, step, until } from './windows-app.mjs';

const STORY = 'Mara kept the lighthouse alone. When the great storm came, the lamp went out, so Mara burned her own furniture on the gallery to warn the ships away from the rocks until morning.';

install();
const page = await open();
await page.setInputFiles('#file', { name: 'Mara.txt', mimeType: 'text/plain', buffer: Buffer.from(STORY) });
await page.getByRole('button', { name: 'Ask the teacher' }).click();
const began = Date.now();
await page.getByRole('button', { name: 'Get the teacher' }).click();
await page.locator('#question').waitFor({ timeout: 300_000 });
step(`ready after ${Math.round((Date.now() - began) / 1000)} seconds, download included`);

const asked = Date.now();
await page.locator('#question').fill('What did Mara burn?');
await page.getByRole('button', { name: 'Ask', exact: true }).click();
await page.locator('.quotes').waitFor({ timeout: 60_000 });
await page.getByRole('button', { name: 'Ask', exact: true }).waitFor({ timeout: 120_000 });
const answer = await page.locator('.answer').textContent();
step(`answered in ${Math.round((Date.now() - asked) / 1000)} seconds: ${answer}`);
assert.match(answer, /furniture/i);

await close(page);
await until('the profile is deleted', () => !existsSync(join(home, 'browser')));
step('left nothing behind');
bookreader('remove');
