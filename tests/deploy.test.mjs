import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const PREFIX = 'https://rohitverma.site/wedding-invitation/';
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const decode = text => text.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');
const meta = (html, attr, name) => {
  const tag = html.match(new RegExp(`<meta[^>]*${attr}="${name}"[^>]*>`));
  return tag && decode(tag[0].match(/content="([^"]*)"/)[1]);
};

test('index.html og:title names both partners from the config', async () => {
  const { weddingConfig } = await import('../dist/wedding.config.js');
  const title = meta(await read('dist/index.html'), 'property', 'og:title');
  assert.ok(title, 'og:title is missing');
  assert.ok(title.includes(weddingConfig.couple.partner1.en), title);
  assert.ok(title.includes(weddingConfig.couple.partner2.en), title);
});

test('index.html preview URLs are absolute on the public site', async () => {
  const html = await read('dist/index.html');
  const urls = [meta(html, 'property', 'og:url'), meta(html, 'property', 'og:image'), meta(html, 'name', 'twitter:image'), html.match(/<link rel="canonical" href="([^"]*)"/)?.[1]];
  for (const url of urls) assert.ok(url?.startsWith(PREFIX), `${url} should start with ${PREFIX}`);
  assert.equal(meta(html, 'name', 'twitter:card'), 'summary_large_image');
  assert.equal(meta(html, 'property', 'og:image:width'), '1200');
  assert.equal(meta(html, 'property', 'og:image:height'), '630');
});

test('the OG image exists and is small enough for WhatsApp', async () => {
  const { size } = await stat(new URL('../dist/assets/og-image.jpg', import.meta.url));
  assert.ok(size > 0 && size < 300 * 1024, `og-image.jpg is ${size} bytes`);
});

test('404.html is self-contained apart from the absolute home link', async () => {
  const html = await read('dist/404.html');
  assert.match(html, /<meta name="robots" content="noindex">/);
  const refs = [...html.matchAll(/\b(?:src|href)="([^"]*)"/g)].map(m => m[1]);
  assert.deepEqual(refs, ['/wedding-invitation/']);
});

test('wrangler.jsonc serves ./dist as static assets', async () => {
  const json = (await read('wrangler.jsonc')).replace(/^\s*\/\/.*$/gm, '');
  const config = JSON.parse(json);
  assert.equal(config.name, 'wedding-passport');
  assert.equal(config.assets.directory, './dist');
  assert.equal(config.main, undefined);
});

test('the studio defaults its website address to config.siteUrl and the config validates it', async () => {
  assert.match(await read('dist/create.js'), /new URL\(config\.siteUrl\)/);
  const { weddingConfig } = await import('../dist/wedding.config.js');
  const core = await import('../dist/core.js');
  assert.equal(weddingConfig.siteUrl, PREFIX);
  assert.deepEqual(core.validateConfig({ ...weddingConfig, siteUrl: '' }), []);
  assert.equal(core.validateConfig({ ...weddingConfig, siteUrl: 'http://example.com/' }).length, 1);
  assert.equal(core.validateConfig({ ...weddingConfig, siteUrl: 'https://example.com/x' }).length, 1);
});

test('all public descriptions are event-neutral and agree across share services', async () => {
  const html = await read('dist/index.html');
  const description = meta(html, 'name', 'description');
  assert.match(description, /Rohit.*Riya.*Lucknow/);
  assert.doesNotMatch(description, /\d|reception|ceremony/i);
  assert.equal(meta(html, 'property', 'og:description'), description);
  assert.equal(meta(html, 'name', 'twitter:description'), description);
});
