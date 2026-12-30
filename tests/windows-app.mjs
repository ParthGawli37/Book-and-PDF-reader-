// Starts and stops the installed app on a Windows computer, for the tests.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

export const local = process.env.LOCALAPPDATA;
export const home = join(local, 'BookReader');
export const command = join(local, 'Microsoft', 'WindowsApps', 'bookreader.cmd');
export const shortcut = join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Book Reader.lnk');
export const env = { ...process.env, BOOKREADER_ZIP: resolve(process.argv[2]), BOOKREADER_BROWSER_ARGS: '--remote-debugging-port=9333' };

export const until = async (what, check, seconds = 40) => {
  for (const end = Date.now() + seconds * 1000; Date.now() < end;) {
    if (await check()) return;
    await new Promise((done) => { setTimeout(done, 250); });
  }
  throw new Error(`Timed out: ${what}`);
};
export const install = () => execFileSync('powershell', ['-NoProfile', '-Command', 'Get-Content -Raw install.ps1 | Invoke-Expression'], { env, stdio: 'inherit' });
export const bookreader = (...words) => {
  const { status, stderr } = spawnSync('cmd', ['/c', command, ...words], { env, encoding: 'utf8', stdio: ['ignore', 'inherit', 'pipe'] });
  assert.equal(stderr, '');
  return status;
};
export const serving = () => fetch('http://localhost:47831/').then((answer) => answer.ok, () => false);

export async function open() {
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
export async function close(page) {
  await page.close();
  await until('it stops by itself', async () => !(await serving()));
}
export const step = (text) => console.log(`- ${text}`);
