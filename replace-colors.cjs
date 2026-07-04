const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src/index.css');
let css = fs.readFileSync(file, 'utf-8');

function alphaToTransparent(alpha) {
  return Math.round((1 - alpha) * 100);
}

function replaceRgba(css, regex, varName) {
  return css.replace(regex, (match, a) => {
    const alpha = parseFloat(a);
    const transparent = alphaToTransparent(alpha);
    return `color-mix(in srgb, ${varName}, transparent ${transparent}%)`;
  });
}

// Replace rgba black shadows
const blackRgbaRe = /rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*([0-9.]+)\s*\)/g;
css = replaceRgba(css, blackRgbaRe, 'var(--void)');

// Replace rgba white
css = css.replace(/rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([0-9.]+)\s*\)/g, (match, a) => {
  const alpha = parseFloat(a);
  const transparent = alphaToTransparent(alpha);
  return `color-mix(in srgb, var(--text), transparent ${transparent}%)`;
});

// Amber rgba variants
[
  [212, 165, 116],
  [212, 175, 55],
  [239, 159, 39],
  [245, 158, 11],
].forEach(([r, g, b]) => {
  const re = new RegExp(`rgba\\(\\s*${r}\\s*,\\s*${g}\\s*,\\s*${b}\\s*,\\s*([0-9.]+)\\s*\\)`, 'g');
  css = replaceRgba(css, re, 'var(--amber)');
});

// Success rgba variants
[
  [16, 185, 129],
  [34, 197, 94],
  [107, 155, 122],
].forEach(([r, g, b]) => {
  const re = new RegExp(`rgba\\(\\s*${r}\\s*,\\s*${g}\\s*,\\s*${b}\\s*,\\s*([0-9.]+)\\s*\\)`, 'g');
  css = replaceRgba(css, re, 'var(--success)');
});

// Error rgba variants
[
  [239, 68, 68],
  [231, 76, 60],
  [176, 90, 90],
].forEach(([r, g, b]) => {
  const re = new RegExp(`rgba\\(\\s*${r}\\s*,\\s*${g}\\s*,\\s*${b}\\s*,\\s*([0-9.]+)\\s*\\)`, 'g');
  css = replaceRgba(css, re, 'var(--error)');
});

// Warning rgba
[
  [184, 155, 90],
].forEach(([r, g, b]) => {
  const re = new RegExp(`rgba\\(\\s*${r}\\s*,\\s*${g}\\s*,\\s*${b}\\s*,\\s*([0-9.]+)\\s*\\)`, 'g');
  css = replaceRgba(css, re, 'var(--warning)');
});

// Gray rgba
[
  [107, 114, 128],
].forEach(([r, g, b]) => {
  const re = new RegExp(`rgba\\(\\s*${r}\\s*,\\s*${g}\\s*,\\s*${b}\\s*,\\s*([0-9.]+)\\s*\\)`, 'g');
  css = replaceRgba(css, re, 'var(--text-dim)');
});

// Hex color replacements
const hexMap = {
  // Amber / orange
  '#d4a574': 'var(--amber)',
  '#c08020': 'var(--amber)',
  '#c87830': 'var(--amber)',
  '#d97706': 'var(--amber)',
  '#9a4a18': 'var(--amber)',
  '#b85a1a': 'var(--amber)',
  '#92400e': 'var(--amber)',
  '#7a3a14': 'var(--amber)',
  '#854d0e': 'var(--amber)',
  '#a08830': 'var(--amber)',
  '#e7a33e': 'var(--amber)',
  '#f59e0b': 'var(--amber)',
  '#c49a6c': 'var(--amber)',
  '#a16207': 'var(--amber)',
  // Green / success
  '#10b981': 'var(--success)',
  '#059669': 'var(--success)',
  '#166534': 'var(--success)',
  '#14532d': 'var(--success)',
  '#5a8a5a': 'var(--success)',
  '#4a7a4a': 'var(--success)',
  '#22c55e': 'var(--success)',
  '#16a34a': 'var(--success)',
  // Red / error
  '#b04545': 'var(--error)',
  '#9a3a3a': 'var(--error)',
  '#b05a5a': 'var(--error)',
  '#8a4a4a': 'var(--error)',
  '#e74c3c': 'var(--error)',
  '#ef4444': 'var(--error)',
  '#dc2626': 'var(--error)',
  '#a84828': 'var(--error)',
  // Gray / text
  '#8a8580': 'var(--text-dim)',
  '#b5b0a8': 'var(--text-dim)',
  '#5a5550': 'var(--text-faint)',
  '#5c5854': 'var(--text-faint)',
};

for (const [hex, replacement] of Object.entries(hexMap)) {
  const re = new RegExp(hex.replace(/#/g, '\\#') + '\\b', 'gi');
  css = css.replace(re, replacement);
}

// White / black keyword replacements (avoid white-space/pre-wrap properties)
css = css.replace(/background:\s*white\b/g, 'background: var(--paper)');
css = css.replace(/background-color:\s*white\b/g, 'background-color: var(--paper)');
css = css.replace(/color:\s*white\b/g, 'color: var(--text)');
css = css.replace(/border-color:\s*white\b/g, 'border-color: var(--text)');

css = css.replace(/background:\s*black\b/g, 'background: var(--void)');
css = css.replace(/background-color:\s*black\b/g, 'background-color: var(--void)');
css = css.replace(/color:\s*black\b/g, 'color: var(--void)');
css = css.replace(/border-color:\s*black\b/g, 'border-color: var(--void)');

fs.writeFileSync(file, css, 'utf-8');
console.log('Color replacement done.');
