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
    gradient: { label: 'Gradient' }, split: { label: 'Split panel' }, minimal: { label: 'Minimal' }, bold: { label: 'Bold band' }
  };
  var FONT = '"Segoe UI", Roboto, "Noto Sans", "Noto Sans Arabic", "Noto Sans Malayalam", Arial, sans-serif';
  /** o: {template,title,subtitle,brand,url,bg,accent,logo(img|null)} */
  function draw(ctx, o) {
    var bg = o.bg || '#0b1f33', ac = o.accent || '#1E9FE6', fg = textOn(o.template === 'minimal' ? '#ffffff' : bg), rtl = isRtl(o.title + ' ' + o.subtitle);
    ctx.save(); ctx.clearRect(0, 0, W, H);
    var pad = 80, textX = pad, textW = W - pad * 2, top = 150;
    if (o.template === 'minimal') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; ctx.fillRect(0, 0, 18, H); fg = '#0b1f33'; }
    else if (o.template === 'split') { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; ctx.fillRect(rtl ? 0 : W - 380, 0, 380, H); textW = W - 380 - pad * 2; if (rtl) textX = 380 + pad; }
    else if (o.template === 'bold') { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ac; ctx.fillRect(0, H - 110, W, 110); }
    else { var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, bg); g.addColorStop(1, ac); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); fg = textOn(bg); }
    ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textAlign = rtl ? 'right' : 'left'; ctx.textBaseline = 'alphabetic';
    var anchor = rtl ? textX + textW : textX;
    function measureAt(t, s) { ctx.font = '700 ' + s + 'px ' + FONT; return ctx.measureText(t).width; }
    var T = fit(o.title || 'Your page title', textW, 3, 84, 40, measureAt);
    ctx.fillStyle = fg; ctx.font = '700 ' + T.size + 'px ' + FONT;
    var y = top + T.size;
    T.lines.forEach(function (l, i) { ctx.fillText(l + (T.cut && i === T.lines.length - 1 ? '…' : ''), anchor, y); y += T.size * 1.18; });
    if (o.subtitle) {
      var sub = fit(o.subtitle, textW, 2, 38, 24, function (t, s) { ctx.font = '400 ' + s + 'px ' + FONT; return ctx.measureText(t).width; });
      ctx.globalAlpha = 0.88; ctx.font = '400 ' + sub.size + 'px ' + FONT; y += 14;
      sub.lines.forEach(function (l) { ctx.fillText(l, anchor, y); y += sub.size * 1.3; }); ctx.globalAlpha = 1;
    }
    var footY = o.template === 'bold' ? H - 45 : H - 60, footColor = o.template === 'bold' ? textOn(ac) : fg;
    ctx.fillStyle = footColor; ctx.font = '700 30px ' + FONT;
    var lx = anchor;
    if (o.logo) { var s = 64, ratio = o.logo.width && o.logo.height ? o.logo.width / o.logo.height : 1, lw = Math.min(200, s * ratio); ctx.drawImage(o.logo, rtl ? anchor - lw : anchor, footY - 46, lw, s); lx = rtl ? anchor - lw - 18 : anchor + lw + 18; }
    if (o.brand) ctx.fillText(o.brand, lx, footY);
    if (o.url) { ctx.font = '400 26px ' + FONT; ctx.globalAlpha = 0.85; ctx.textAlign = rtl ? 'left' : 'right'; ctx.fillText(o.url, rtl ? pad : W - pad, footY); ctx.globalAlpha = 1; }
    ctx.restore();
    return { titleSize: T.size, titleLines: T.lines, rtl: rtl };
  }
  return { W: W, H: H, isRtl: isRtl, wrap: wrap, fit: fit, textOn: textOn, lum: lum, draw: draw, TEMPLATES: TEMPLATES };
});
