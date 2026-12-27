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

test('sizes, layout, cover, contrast, slug', () => {
  assert.deepEqual([O.SIZES.square.w, O.SIZES.square.h], [1080, 1080]);
  const og = O.layout(1200, 630), sq = O.layout(1080, 1080), st = O.layout(1080, 1920);
  assert.equal(og.pad, 80); assert.equal(og.lines, 3); assert.equal(sq.lines, 5); assert.ok(st.top > sq.top);
  assert.deepEqual(O.cover(2000, 1000, 1000, 1000), { sx: 500, sy: 0, sw: 1000, sh: 1000 });
  assert.deepEqual(O.cover(1000, 2000, 1200, 630), { sx: 0, sy: 737.5, sw: 1000, sh: 525 });
  assert.equal(O.contrast('#ffffff', '#000000'), 21); assert.equal(O.contrast('#777777', '#777777'), 1);
  assert.equal(O.slug('Eid Offer: 20% off!'), 'eid-offer-20-off'); assert.equal(O.slug(''), 'og-image');
});

test('draw every template at every size', () => {
  const calls = []; const ctx = new Proxy({ measureText: t => ({ width: t.length * 20 }), createLinearGradient: () => ({ addColorStop() {} }) }, {
    get: (o, k) => k in o ? o[k] : (...a) => calls.push([k, ...a]), set: (o, k, v) => { o[k] = v; return true; } });
  for (const s of Object.values(O.SIZES)) for (const t of Object.keys(O.TEMPLATES)) {
    const r = O.draw(ctx, { template: t, title: 'Eid offer on all car services this week', subtitle: 'Book now', tag: 'New', width: s.w, height: s.h, bgImage: { width: 800, height: 600 } });
    assert.equal(r.width, s.w); assert.ok(r.titleLines.length >= 1);
  }
  assert.ok(calls.some(c => c[0] === 'drawImage' && c.length === 10)); // background image drawn with a crop
});
