#!/usr/bin/env node
// One-off: renders scripts/social-card.svg to static/img/social-card.png (FR19).
// Run it after changing the SVG: npm run render-social-card (in website/).
// The PNG is committed, so the site build does not need this step.

const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const svg = fs.readFileSync(path.join(__dirname, 'social-card.svg'), 'utf-8');
const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
const out = path.join(__dirname, '..', 'static', 'img', 'social-card.png');
fs.writeFileSync(out, png);
console.log(`Social card written: ${out} (${png.length} bytes)`);
