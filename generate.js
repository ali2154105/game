// For lawful use only. Do not use for impersonation or phishing.
const fs = require('fs');
const path = require('path');

function parseArg(flag, fallback = '') {
  const index = process.argv.indexOf(flag);
  if (index >= 0 && process.argv[index + 1]) return process.argv[index + 1];
  return fallback;
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function sectionDefaults() {
  return {
    hero: true,
    features: 3,
    pricing: 3,
    faq: 3,
    footer: true,
    style: 'clean'
  };
}

function inferTheme(referenceHtml = '') {
  const theme = sectionDefaults();
  const lower = referenceHtml.toLowerCase();

  if (lower.includes('minimal')) theme.style = 'minimal';
  if (lower.includes('enterprise')) theme.style = 'enterprise';
  if (lower.match(/feature/g)?.length > 8) theme.features = 4;
  if (lower.match(/pricing|plan/g)?.length > 6) theme.pricing = 4;

  return theme;
}

function buildHtml(refUrl, theme) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Original Inspired Landing Page</title>
    <link rel="stylesheet" href="./styles.css" />
  </head>
  <body>
    <header class="hero">
      <p class="warning">For inspiration and lawful use only. Do not impersonate other sites.</p>
      <h1>Build Better Workflows with Confidence</h1>
      <p>This page is an original template inspired by high-level layout patterns only.</p>
      <a href="#pricing" class="btn">Get Started</a>
    </header>

    <section class="features">
      <h2>Features</h2>
      <div class="grid">
        ${Array.from({ length: theme.features }).map((_, i) => `<article><h3>Feature ${i + 1}</h3><p>Placeholder description for capability ${i + 1}.</p></article>`).join('')}
      </div>
    </section>

    <section id="pricing" class="pricing">
      <h2>Pricing</h2>
      <div class="grid">
        ${Array.from({ length: theme.pricing }).map((_, i) => `<article><h3>Plan ${i + 1}</h3><p>$${(i + 1) * 19}/mo</p><p>Dummy details for demonstration.</p></article>`).join('')}
      </div>
    </section>

    <section class="faq">
      <h2>FAQ</h2>
      <details><summary>How was this generated?</summary><p>By using section-level inspiration from ${refUrl} without copying assets or code.</p></details>
      <details><summary>Can I use this in production?</summary><p>Yes, after replacing all placeholder content and reviewing legal compliance.</p></details>
      <details><summary>Does it copy the source site?</summary><p>No. It creates original markup with generic text.</p></details>
    </section>

    <footer>
      <p>© 2026 Example Company. All rights reserved.</p>
      <p>For inspiration and lawful use only. Do not impersonate other sites.</p>
    </footer>

    <script src="./app.js"></script>
  </body>
</html>`;
}

function buildCss(theme) {
  const accent = theme.style === 'enterprise' ? '#0f766e' : '#1d4ed8';
  return `/* For inspiration and lawful use only. Do not impersonate other sites. */
body { font-family: Arial, sans-serif; margin: 0; color: #111827; background: #f8fafc; }
.hero { text-align: center; padding: 4rem 1rem; background: #e0f2fe; }
.warning { color: #b91c1c; font-weight: bold; }
.btn { display: inline-block; background: ${accent}; color: white; padding: 0.7rem 1.1rem; border-radius: 8px; text-decoration: none; }
section { max-width: 1000px; margin: 0 auto; padding: 2rem 1rem; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
article { background: white; border: 1px solid #e5e7eb; border-radius: 10px; padding: 1rem; }
footer { text-align: center; padding: 1.5rem; background: #0f172a; color: white; }
`;
}

function buildJs() {
  return `// For inspiration and lawful use only. Do not impersonate other sites.
console.log('Original inspired landing page loaded. Replace placeholder copy before production use.');
`;
}

async function main() {
  const ref = parseArg('--ref', 'https://example.com');
  const out = parseArg('--out', './similar');

  let html = '';
  try {
    const response = await fetch(ref);
    html = await response.text();
  } catch (_err) {
    html = '';
  }

  const theme = inferTheme(html);
  const outDir = path.resolve(process.cwd(), out);
  ensureDir(outDir);

  fs.writeFileSync(path.join(outDir, 'index.html'), buildHtml(ref, theme), 'utf8');
  fs.writeFileSync(path.join(outDir, 'styles.css'), buildCss(theme), 'utf8');
  fs.writeFileSync(path.join(outDir, 'app.js'), buildJs(), 'utf8');

  console.log(`Generated original inspired page at: ${outDir}`);
}

main();
