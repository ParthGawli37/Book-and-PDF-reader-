// Installs, uses, closes and removes Book Reader on a real Windows computer.
//   node tests/windows.mjs path/to/app.zip

import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { bookreader, close, command, home, install, open, serving, shortcut, step, until } from './windows-app.mjs';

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
