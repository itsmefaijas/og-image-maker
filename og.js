/* OG image layout + drawing on a 2D canvas context. Browser: window.OG. Node: require('./og.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.OG = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var W = 1200, H = 630;
  function isRtl(s) { return /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(String(s || '')); }
  /** greedy word wrap; measure(text) -> px width */
  function wrap(text, maxWidth, measure) {
    var out = [];
    String(text || '').split(/\n/).forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean), line = '';
      words.forEach(function (w) {
        // split a word that is wider than the line on its own
        var pieces = [];
        if (measure(w) > maxWidth) { var cur = '', gs = typeof Intl !== 'undefined' && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(w), function (x) { return x.segment; }) : Array.from(w); gs.forEach(function (ch) { if (cur && measure(cur + ch) > maxWidth) { pieces.push(cur); cur = ch; } else cur += ch; }); pieces.push(cur); } else pieces.push(w);
        pieces.forEach(function (pc) {
          var t = line ? line + ' ' + pc : pc;
          if (measure(t) <= maxWidth || !line) line = t; else { out.push(line); line = pc; }
        });
      });
      out.push(line);
    });
    return out;
  }
  /** largest font size (step 2) so the text fits in maxLines within maxWidth */
  function fit(text, maxWidth, maxLines, maxSize, minSize, measureAt) {
    for (var s = maxSize; s >= minSize; s -= 2) {
      var lines = wrap(text, maxWidth, function (t) { return measureAt(t, s); });
      if (lines.length <= maxLines && lines.every(function (l) { return measureAt(l, s) <= maxWidth; })) return { size: s, lines: lines };
    }
    var l2 = wrap(text, maxWidth, function (t) { return measureAt(t, minSize); });
    return { size: minSize, lines: l2.slice(0, maxLines), cut: l2.length > maxLines };
  }
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0;
    var n = parseInt(m[1], 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function textOn(bg) { return lum(bg) > 0.4 ? '#0b1f33' : '#ffffff'; }
  var TEMPLATES = {
    gradient: { label: 'Gradient' }, split: { label: 'Split panel' }, minimal: { label: 'Minimal' }, bold: { label: 'Bold band' },
    photo: { label: 'Photo' }, quote: { label: 'Quote' }
  };
  var SIZES = {
    og: { label: 'Link preview 1200×630', w: 1200, h: 630 }, x: { label: 'X post 1600×900', w: 1600, h: 900 },
    square: { label: 'Instagram square 1080×1080', w: 1080, h: 1080 }, portrait: { label: 'Instagram portrait 1080×1350', w: 1080, h: 1350 },
    story: { label: 'Story 1080×1920', w: 1080, h: 1920 }, youtube: { label: 'YouTube thumbnail 1280×720', w: 1280, h: 720 }
  };
  /** Contrast ratio (WCAG) between two hex colours, 1 to 21. */
  function contrast(a, b) { var x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; }
  /** Source rectangle that fills W×H with an image of iw×ih without stretching (like CSS cover). */
  function cover(iw, ih, w, h) {
    var r = Math.max(w / iw, h / ih), sw = w / r, sh = h / r;
    return { sx: (iw - sw) / 2, sy: (ih - sh) / 2, sw: sw, sh: sh };
  }
  /** Sizes and positions for a canvas of w×h, scaled from the 1200×630 design. */
  function layout(w, h) {
    var k = Math.min(w / 1200, h / 630 * 1.4), tall = h / w > 0.8;
    k = Math.max(0.6, Math.min(k, 1.6));
    return { k: k, pad: Math.round(80 * k), top: Math.round(tall ? h * 0.3 : 150 * h / 630), titleMax: Math.round((tall ? 96 : 84) * k), titleMin: Math.round(40 * k), lines: tall ? 5 : 3, sub: Math.round(38 * k), subMin: Math.round(24 * k), foot: Math.round(30 * k), url: Math.round(26 * k), logo: Math.round(64 * k), band: Math.round(110 * k), panel: Math.round(380 * w / 1200) };
  }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^\w\u0600-\u06FF\u0D00-\u0D7F]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'og-image'; }
  var FONT = '"Segoe UI", Roboto, "Noto Sans", "Noto Sans Arabic", "Noto Sans Malayalam", Arial, sans-serif';
  function pill(ctx, x, y, text, size, bg, fg, rtl) {
    ctx.font = '700 ' + size + 'px ' + FONT; var tw = ctx.measureText(text).width, ph = size * 1.7, pw = tw + size * 1.6, left = rtl ? x - pw : x, r = ph / 2;
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(left + r, y); ctx.lineTo(left + pw - r, y); ctx.arc(left + pw - r, y + r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(left + r, y + ph); ctx.arc(left + r, y + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = fg; var al = ctx.textAlign; ctx.textAlign = 'center'; ctx.fillText(text, left + pw / 2, y + ph / 2 + size * 0.36); ctx.textAlign = al;
    return ph;
  }
  /** o: {template,title,subtitle,brand,url,bg,accent,logo(img|null),bgImage(img|null),overlay(0-1),tag,width,height} */
  function draw(ctx, o) {
    var W = o.width || 1200, H = o.height || 630, L = layout(W, H);
    var bg = o.bg || '#0b1f33', ac = o.accent || '#1E9FE6', fg = textOn(o.template === 'minimal' ? '#ffffff' : bg), rtl = isRtl(o.title + ' ' + o.subtitle);
    ctx.save(); ctx.clearRect(0, 0, W, H);
    var pad = L.pad, textX = pad, textW = W - pad * 2, top = L.top;
    if (o.template === 'minimal') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; ctx.fillRect(0, 0, Math.round(18 * L.k), H); fg = '#0b1f33'; }
    else if (o.template === 'split') { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; if (H / W > 0.8) { ctx.fillRect(0, H - L.panel, W, L.panel); } else { ctx.fillRect(rtl ? 0 : W - L.panel, 0, L.panel, H); textW = W - L.panel - pad * 2; if (rtl) textX = L.panel + pad; } }
    else if (o.template === 'bold') { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; ctx.fillRect(0, H - L.band, W, L.band); }
    else if (o.template === 'photo' || o.template === 'quote') {
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      if (o.bgImage && o.bgImage.width) { var c = cover(o.bgImage.width, o.bgImage.height, W, H); ctx.drawImage(o.bgImage, c.sx, c.sy, c.sw, c.sh, 0, 0, W, H); }
      var ov = o.overlay == null ? 0.55 : Number(o.overlay), g2 = ctx.createLinearGradient(0, 0, 0, H); g2.addColorStop(0, 'rgba(0,0,0,' + ov * 0.6 + ')'); g2.addColorStop(1, 'rgba(0,0,0,' + Math.min(1, ov * 1.3) + ')');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H); fg = '#ffffff';
      if (o.template === 'quote') { ctx.fillStyle = ac; ctx.font = '700 ' + Math.round(220 * L.k) + 'px Georgia, serif'; ctx.textAlign = rtl ? 'right' : 'left'; ctx.fillText(rtl ? '”' : '“', rtl ? W - pad : pad - 10 * L.k, top - 10 * L.k); top += Math.round(40 * L.k); }
    }
    else { var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, bg); g.addColorStop(1, ac); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); fg = textOn(bg); }
    ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textAlign = rtl ? 'right' : 'left'; ctx.textBaseline = 'alphabetic';
    var anchor = rtl ? textX + textW : textX;
    if (o.tag) { var ph = pill(ctx, anchor, top - L.titleMax - Math.round(30 * L.k), String(o.tag).toUpperCase(), Math.round(22 * L.k), ac, textOn(ac), rtl); top += Math.max(0, ph - Math.round(30 * L.k)); }
    function measureAt(t, sz) { ctx.font = '700 ' + sz + 'px ' + FONT; return ctx.measureText(t).width; }
    var T = fit(o.title || 'Your page title', textW, L.lines, L.titleMax, L.titleMin, measureAt);
    ctx.fillStyle = fg; ctx.font = '700 ' + T.size + 'px ' + FONT;
    var y = top + T.size;
    T.lines.forEach(function (l, i) { ctx.fillText(l + (T.cut && i === T.lines.length - 1 ? '…' : ''), anchor, y); y += T.size * 1.18; });
    if (o.subtitle) {
      var sub = fit(o.subtitle, textW, 2, L.sub, L.subMin, function (t, sz) { ctx.font = '400 ' + sz + 'px ' + FONT; return ctx.measureText(t).width; });
      ctx.globalAlpha = 0.88; ctx.font = '400 ' + sub.size + 'px ' + FONT; y += 14 * L.k;
      sub.lines.forEach(function (l) { ctx.fillText(l, anchor, y); y += sub.size * 1.3; }); ctx.globalAlpha = 1;
    }
    var footY = o.template === 'bold' ? H - Math.round(45 * L.k) : H - Math.round(60 * L.k), footColor = o.template === 'bold' ? textOn(ac) : fg;
    if (o.template === 'split' && H / W > 0.8) footColor = textOn(ac);
    ctx.fillStyle = footColor; ctx.font = '700 ' + L.foot + 'px ' + FONT;
    var lx = anchor;
    if (o.logo) { var sz = L.logo, ratio = o.logo.width && o.logo.height ? o.logo.width / o.logo.height : 1, lw = Math.min(200 * L.k, sz * ratio); ctx.drawImage(o.logo, rtl ? anchor - lw : anchor, footY - sz * 0.72, lw, sz); lx = rtl ? anchor - lw - 18 * L.k : anchor + lw + 18 * L.k; }
    if (o.brand) ctx.fillText(o.brand, lx, footY);
    if (o.url) { ctx.font = '400 ' + L.url + 'px ' + FONT; ctx.globalAlpha = 0.85; ctx.textAlign = rtl ? 'left' : 'right'; ctx.fillText(o.url, rtl ? pad : W - pad, footY); ctx.globalAlpha = 1; }
    ctx.restore();
    return { titleSize: T.size, titleLines: T.lines, rtl: rtl, width: W, height: H, fg: fg };
  }
  return { SIZES: SIZES, contrast: contrast, cover: cover, layout: layout, slug: slug, W: W, H: H, isRtl: isRtl, wrap: wrap, fit: fit, textOn: textOn, lum: lum, draw: draw, TEMPLATES: TEMPLATES };
});
