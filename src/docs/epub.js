import { strFromU8, unzip } from 'fflate';
import { blocksFromHtml } from './html-blocks.js';
import { OpenError } from './errors.js';

const DAMAGED = 'This ebook could not be opened. The file may be damaged.';

export async function readEpub(bytes) {
  const files = await new Promise((resolve, reject) => {
    // Pictures and fonts are not needed, so they are never unpacked.
    unzip(bytes, { filter: (f) => /\.(?:xhtml|html?|xml|opf)$/i.test(f.name) }, (error, data) =>
      (error ? reject(new OpenError(DAMAGED)) : resolve(data)));
  });
  if (files['META-INF/encryption.xml'] && files['META-INF/rights.xml']) {
    throw new OpenError('This ebook is copy-protected (DRM), so it only opens in the shop’s own app.');
  }
  const xml = (path) => {
    if (!files[path]) throw new OpenError(DAMAGED);
    return new DOMParser().parseFromString(strFromU8(files[path]), 'application/xml');
  };
  const tags = (node, name) => [...node.getElementsByTagNameNS('*', name)];

  const opfPath = tags(xml('META-INF/container.xml'), 'rootfile')[0]?.getAttribute('full-path');
  if (!opfPath) throw new OpenError(DAMAGED);
  const opf = xml(opfPath);
  const items = new Map(tags(opf, 'item').map((it) => [it.getAttribute('id'), it]));
  const resolve = (href) => decodeURIComponent(new URL(href, `file:///${encodeURI(opfPath)}`).pathname.slice(1));

  const blocks = [];
  for (const ref of tags(opf, 'itemref')) {
    const item = items.get(ref.getAttribute('idref'));
    if (!item || ref.getAttribute('linear') === 'no') continue;
    if (/(?:^|\s)nav(?:\s|$)/.test(item.getAttribute('properties') ?? '')) continue;
    const file = files[resolve(item.getAttribute('href'))];
    if (!file) continue;
    const chapter = blocksFromHtml(strFromU8(file), 'application/xhtml+xml');
    // A file often holds one chapter, but short ones, such as a title page, run on.
    if (chapter[0]?.type === 'heading') chapter[0].chapterStart = true;
    blocks.push(...chapter);
  }
  return { title: tags(opf, 'title')[0]?.textContent.trim(), blocks };
}
