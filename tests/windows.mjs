// Installs, uses, closes and removes Book Reader on a real Windows computer.
//   node tests/windows.mjs path/to/app.zip

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const local = process.env.LOCALAPPDATA;
const home = join(local, 'BookReader');
const command = join(local, 'Microsoft', 'WindowsApps', 'bookreader.cmd');
const shortcut = join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Book Reader.lnk');
const env = { ...process.env, BOOKREADER_ZIP: resolve(process.argv[2]), BOOKREADER_BROWSER_ARGS: '--remote-debugging-port=9333' };

const until = async (what, check, seconds = 40) => {
  for (const end = Date.now() + seconds * 1000; Date.now() < end;) {
    if (await check()) return;
    await new Promise((done) => { setTimeout(done, 250); });
  }
  throw new Error(`Timed out: ${what}`);
};
const install = () => execFileSync('powershell', ['-NoProfile', '-Command', 'Get-Content -Raw install.ps1 | Invoke-Expression'], { env, stdio: 'inherit' });
const bookreader = (...words) => {
  const { status, stderr } = spawnSync('cmd', ['/c', command, ...words], { env, encoding: 'utf8', stdio: ['ignore', 'inherit', 'pipe'] });
  assert.equal(stderr, '');
  return status;
};
const serving = () => fetch('http://localhost:47831/').then((answer) => answer.ok, () => false);

async function open() {
  assert.equal(bookreader(), 0);
  let browser;
  await until('the window opens', async () => {
    browser = await chromium.connectOverCDP('http://localhost:9333').catch(() => null);
    return Boolean(browser);
  });
  await until('the page loads', () => browser.contexts()[0].pages().some((p) => p.url().includes('installed')));
  const page = browser.contexts()[0].pages().find((p) => p.url().includes('installed'));
  await page.getByRole('button', { name: 'Choose a file' }).waitFor();
  return page;
}
async function close(page) {
  await page.close();
  await until('it stops by itself', async () => !(await serving()));
}
const step = (text) => console.log(`- ${text}`);

step('installs');
install();
assert.ok(existsSync(command) && existsSync(shortcut));

step('opens, reads a book, and leaves no browser files after closing');
let page = await open();
assert.equal(await page.evaluate(() => crossOriginIsolated), true);
await page.setInputFiles('#file', { name: 'Tale.txt', mimeType: 'text/plain', buffer: Buffer.from('A fox ran.\n\nIt slept.') });
await page.getByRole('heading', { level: 1, name: 'Tale' }).waitFor();
assert.equal((await fetch('http://localhost:47831/keep', { method: 'PUT', headers: { Origin: 'https://example.com' } })).status, 403);
// Windows itself refuses this address before the launcher sees it.
assert.equal((await fetch('http://localhost:47831/..%5Cbookreader.ps1')).ok, false);
await close(page);
await until('the profile is deleted', () => !existsSync(join(home, 'browser')));
assert.deepEqual(readdirSync(home).sort(), ['app', 'bookreader.ico', 'bookreader.ps1']);

step('keeps the library when asked');
page = await open();
await page.getByLabel('Keep my library on this device').check();
await page.locator('#keep:enabled').waitFor();
await page.setInputFiles('#file', { name: 'Tale.txt', mimeType: 'text/plain', buffer: Buffer.from('A fox ran.\n\nIt slept.') });
await page.getByRole('heading', { level: 1, name: 'Tale' }).waitFor();
await new Promise((done) => { setTimeout(done, 1500); });
await close(page);
page = await open();
await page.getByRole('button', { name: 'Tale', exact: true }).waitFor();

step('updates while open, keeping the library');
install();
await until('the old copy stops', async () => !(await serving()));
page = await open();
await page.getByRole('button', { name: 'Tale', exact: true }).waitFor();

step('removes everything, even while open');
assert.equal(bookreader('remove'), 0);
for (const path of [home, command, shortcut]) assert.ok(!existsSync(path), `${path} is still there`);
assert.equal(await serving(), false);
console.log('All good.');
process.exit(0);
