import test from 'node:test';
import assert from 'node:assert/strict';
const serverModule = await import('../scripts/serve.mjs').catch(() => ({}));

test('preview serves the invitation and fresh config, and keeps nonpublic files outside its root', async () => {
  assert.equal(typeof serverModule.createPreviewServer, 'function', 'preview server is not implemented');
  const server = serverModule.createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const invitation = await fetch(base);
    assert.equal(invitation.status, 200);
    assert.match(invitation.headers.get('content-type'), /text\/html/);
    const config = await fetch(`${base}/wedding.config.js`);
    assert.equal(config.status, 200);
    assert.equal(config.headers.get('cache-control'), 'no-store');
    assert.match(config.headers.get('content-type'), /javascript/);
    assert.equal((await fetch(`${base}/package.json`)).status, 404);
    assert.equal((await fetch(`${base}/%2e%2e%2fpackage.json`)).status, 404);
    assert.equal((await fetch(`${base}/missing`)).status, 404);
    assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
