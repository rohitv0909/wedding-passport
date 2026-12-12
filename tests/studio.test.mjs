import assert from 'node:assert/strict';
import test from 'node:test';
import { changeGuest, nextGuest, studioOutput, parseGuestsCsv } from '../dist/studio-draft.js';
import { weddingConfig as config } from '../dist/wedding.config.js';

const a = {
  guest: 'Guest A', phone: '+91 98765 43210', note: 'Private details for Guest A',
  eventIds: ['reception'], lang: 'hi', base: config.siteUrl,
};

test('changing a guest and moving to the next guest clear the phone and personal note', () => {
  assert.deepEqual(changeGuest(a, ' Guest A '), { ...a, guest: ' Guest A ' });
  const b = changeGuest(a, 'Guest B');
  assert.deepEqual(b, { ...a, guest: 'Guest B', phone: '', note: '' });
  assert.deepEqual(nextGuest(a), { ...a, guest: '', phone: '', note: '' });
  const output = studioOutput(config, { ...b, eventIds: ['wedding'] });
  assert.deepEqual(Object.fromEntries(new URL(output.url).searchParams), { g: 'Guest B', e: 'w', l: 'hi' });
  const whatsapp = new URL(output.whatsappUrl);
  assert.equal(whatsapp.searchParams.get('phone'), null);
  assert.match(whatsapp.searchParams.get('text'), /Guest B.*आप सादर आमंत्रित हैं/u);
  assert.doesNotMatch(whatsapp.searchParams.get('text'), /Guest A|स्वागत समारोह/u);
});

test('draft output blocks sharing for local or invalid invitations and opening WhatsApp with an invalid phone', () => {
  const local = studioOutput(config, { ...a, base: 'http://127.0.0.1:4173/' });
  assert.match(local.url, /^http:\/\/127\.0\.0\.1/);
  assert.equal(local.previewOnly, true);
  assert.equal(local.whatsappUrl, '');
  for (const invalid of [{ eventIds: [] }, { eventIds: ['other'] }, { base: 'javascript:alert(1)' }, { base: 'https://user@example.com/' }]) {
    const output = studioOutput(config, { ...a, ...invalid });
    assert.equal(output.url, '');
    assert.equal(output.message, '');
    assert.equal(output.whatsappUrl, '');
  }
  const badPhone = studioOutput(config, { ...a, phone: '98765 43210' });
  assert.equal(badPhone.phoneError, 'phoneCountry');
  assert.equal(badPhone.whatsappUrl, '');
  assert.ok(badPhone.url);
  const output = studioOutput(config, a);
  const whatsapp = new URL(output.whatsappUrl);
  assert.equal(whatsapp.searchParams.get('phone'), '919876543210');
  assert.equal(whatsapp.searchParams.get('text'), output.message);
  assert.equal(output.message.split('\n').at(-1), output.url);
});

test('CSV accepts quoted notes, a BOM, optional values and only recognized columns', () => {
  const rows = parseGuestsCsv('\uFEFFguest,events,phone,lang,note\r\n"Patel, Family",reception,+91 98765 43210,hi,"hello,\r\n""friend"""\r\nसीमा,,,en,\r\n', config);
  assert.deepEqual(rows, [
    { guest: 'Patel, Family', eventIds: ['reception'], phone: '+91 98765 43210', lang: 'hi', note: 'hello,\n"friend"' },
    { guest: 'सीमा', phone: '', lang: 'en', note: '' },
  ]);
  assert.deepEqual(parseGuestsCsv('guest,events\nNoor,both', config)[0].eventIds, ['wedding', 'reception']);
  for (const invalid of [
    'name\nA', 'guest,guest\nA,B', 'guest,unknown\nA,data', 'guest,phone\nA,B,C',
    'guest,note\nA,"unterminated', 'guest,note\nA,broken"quote', 'guest,phone\n,+123456789',
    'guest,events\nA,other', 'guest,lang\nA,fr', 'guest\n',
  ]) assert.throws(() => parseGuestsCsv(invalid, config));
});

test('oversized CSV data reports its row and malformed Unicode cannot break a draft', () => {
  assert.throws(() => parseGuestsCsv('guest,note\nName,' + '🎉'.repeat(301), config), { message: 'csvLength', row: 2 });
  assert.throws(() => parseGuestsCsv('guest\n' + '名'.repeat(121), config), { message: 'csvLength', row: 2 });
  const output = studioOutput(config, { ...a, note: '🎉\uD800' });
  const whatsapp = new URL(output.whatsappUrl);
  assert.equal(whatsapp.searchParams.get('text'), output.message);
  assert.ok(output.message.includes('🎉\uFFFD'));
});

test('editor URLs cannot produce an invitation or enable sharing', () => {
  for (const [address, route] of [
    [config.siteUrl, 'create'], [config.siteUrl, 'create.html'], [config.siteUrl, 'create/'],
    [config.siteUrl, '%63reate.html?l=hi#guest'], ['http://127.0.0.1:4173/', 'create.html'],
  ]) {
    const output = studioOutput(config, { ...a, base: new URL(route, address).href });
    assert.equal(output.baseError, 'baseStudio');
    assert.equal(output.url, '');
    assert.equal(output.message, '');
    assert.equal(output.whatsappUrl, '');
  }
  for (const base of [config.siteUrl, 'https://example.com/create-an-invitation/', 'https://example.com/index.html']) {
    const output = studioOutput(config, { ...a, base });
    assert.ok(output.url && output.whatsappUrl);
  }
});

test('single-label and local IPv6 bases are preview-only after URL normalization', () => {
  for (const base of ['http://computer:4173/', 'http://[::]:4173/', 'http://[::ffff:127.0.0.1]:4173/', 'http://[::ffff:7f00:1]:4173/', 'http://[::ffff:c0a8:101]:4173/']) {
    const output = studioOutput(config, { ...a, base });
    assert.ok(output.url, base);
    assert.equal(output.previewOnly, true, base);
    assert.equal(output.whatsappUrl, '', base);
  }
  for (const base of ['https://example.com/', 'http://[2001:4860:4860::8888]/', 'http://[::ffff:8.8.8.8]/']) {
    const output = studioOutput(config, { ...a, base });
    assert.equal(output.previewOnly, false, base);
    assert.ok(output.whatsappUrl, base);
  }
});

test('WhatsApp accepts only a single leading plus sign in the phone field', () => {
  for (const phone of ['98765+43210', '9876543210+', '++919876543210', '+91+9876543210', '(+91) 9876543210']) {
    const output = studioOutput(config, { ...a, phone });
    assert.equal(output.phoneError, 'phoneInvalid', phone);
    assert.equal(output.whatsappUrl, '', phone);
  }
  for (const [phone, expected] of [[' +91 (98765) 43210 ', '919876543210'], ['+9876543210', '9876543210'], ['919876543210', '919876543210']]) {
    const output = studioOutput(config, { ...a, phone });
    assert.equal(output.phoneError, '', phone);
    assert.equal(new URL(output.whatsappUrl).searchParams.get('phone'), expected, phone);
  }
});
