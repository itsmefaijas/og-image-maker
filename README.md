# OG Image Maker

Make 1200×630 Open Graph share images for your links, so they look good on WhatsApp, Facebook, LinkedIn and X. Everything is drawn on a canvas in your browser and downloaded as PNG or JPG.

**Live demo:** https://itsmefaijas.github.io/og-image-maker/

## Features

- Six templates: gradient, split panel, minimal, bold band, photo and quote
- Six sizes: link preview 1200×630, X post 1600×900, Instagram square and portrait, story 1080×1920, YouTube thumbnail 1280×720
- Background photo, cropped to fill without stretching, with a darken slider so text stays readable
- Optional tag pill (New, Offer, Eid…)
- Warns when text contrast is too low to read on a phone
- Many images at once: one title per line, each downloaded as its own PNG
- Title auto-sizes to fit up to three lines; subtitle, brand name and website in the footer
- Your logo (PNG, SVG, JPG) placed beside the brand name
- Arabic titles laid out right to left automatically; Malayalam and other scripts wrap without breaking letters
- Readable text colour chosen from the background brightness
- Download PNG or JPG; settings remembered on the device

## Use the layout code

```js
const OG = require('./og.js');
OG.draw(canvas.getContext('2d'), { template: 'split', title: 'My title', brand: 'My Shop', url: 'example.com' });
OG.fit(text, maxWidth, maxLines, maxSize, minSize, measureAt); // pure layout helper
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
