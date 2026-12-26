const test = require('node:test');
const assert = require('node:assert/strict');
const O = require('../og.js');
const mono = (t, s) => t.length * s * 0.5; // fake font: each char half the size

test('wrap and fit', () => {
  assert.deepEqual(O.wrap('aa bb cc dd', 50, t => t.length * 10), ['aa bb', 'cc dd']);
  assert.deepEqual(O.wrap('one\ntwo', 1000, t => t.length), ['one', 'two']);
  const f = O.fit('Car service and repair in Sohar', 600, 2, 84, 40, mono);
  assert.ok(f.lines.length <= 2 && f.lines.every(l => mono(l, f.size) <= 600)); assert.ok(f.size <= 84 && f.size >= 40);
  assert.equal(O.fit('x'.repeat(500), 200, 2, 84, 40, mono).cut, true);
});

test('rtl and contrast', () => {
  assert.ok(O.isRtl('ورشة صحار')); assert.ok(!O.isRtl('മലയാളം'));
  assert.equal(O.textOn('#ffffff'), '#0b1f33'); assert.equal(O.textOn('#0b1f33'), '#ffffff');
});

test('draw calls a canvas-like context', () => {
  const calls = []; const ctx = new Proxy({ measureText: t => ({ width: t.length * 20 }), createLinearGradient: () => ({ addColorStop() {} }) }, {
    get: (o, k) => k in o ? o[k] : (...a) => calls.push([k, ...a]), set: (o, k, v) => { o[k] = v; return true; } });
  const r = O.draw(ctx, { template: 'split', title: 'مرحبا بكم في الورشة', subtitle: 'Sub', brand: 'Brand', url: 'example.com' });
  assert.equal(r.rtl, true); assert.ok(calls.some(c => c[0] === 'fillText' && c[1] === 'Brand'));
  for (const t of Object.keys(O.TEMPLATES)) O.draw(ctx, { template: t, title: 'Hello world' });
});

test('long Malayalam word keeps letters whole', () => {
  const lines = O.wrap('കമ്പ്യൂട്ടർസർവീസ്'.repeat(3), 60, t => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)].length * 10);
  assert.ok(lines.length > 1);
  for (const l of lines) assert.ok(!/^[\u0D3E-\u0D4D\u0D57]/.test(l), 'line starts with a vowel sign: ' + l);
});
