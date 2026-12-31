// Weekly external link check (spec docs-docusaurus FR17).
// Finds every http(s) link in the given Markdown files or folders, checks each
// one once, writes a table of broken links to the run summary, and exits 1 when
// a link is broken. It runs from links.yml, never on PRs, because outside sites
// can be briefly down.
// Usage: node .github/scripts/check-external-links.js docs README.md CHANGELOG.md
const fs = require('fs');
const path = require('path');

const SKIPPED_HOSTS = ['localhost', '127.0.0.1', 'example.com', 'www.example.com'];
const USER_AGENT = 'srsp-link-check (+https://github.com/silicon-ranch-team/siliconranch-spec)';
const TIMEOUT_MS = 15000;
const RETRIES = 2;
const CONCURRENCY = 4;

// Unique http(s) URLs outside fenced code blocks and inline code.
function extractLinks(markdown) {
  const text = String(markdown || '')
    .replace(/\r\n/g, '\n')
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
  const urls = new Set();
  for (const match of text.matchAll(/https?:\/\/[^\s<>()"'`\]]+/g)) {
    const url = match[0].replace(/[.,;:!?*]+$/, '');
    let host;
    try {
      host = new URL(url).hostname;
    } catch {
      continue;
    }
    if (SKIPPED_HOSTS.includes(host)) continue;
    urls.add(url);
  }
  return [...urls];
}

async function request(url, method, fetchImpl, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, {
      method,
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'user-agent': USER_AGENT },
    });
  } finally {
    clearTimeout(timer);
  }
}

// HEAD first; some sites refuse HEAD, so a 4xx/5xx answer is tried again with GET.
// A failed attempt is retried `retries` times.
async function checkLink(url, { fetch: fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS, retries = RETRIES } = {}) {
  let last = { url, ok: false, status: 0, error: '' };
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      let res = await request(url, 'HEAD', fetchImpl, timeoutMs);
      if (res.status >= 400) res = await request(url, 'GET', fetchImpl, timeoutMs);
      if (res.status < 400) return { url, ok: true, status: res.status, error: '' };
      last = { url, ok: false, status: res.status, error: `HTTP ${res.status}` };
      if (res.status === 404 || res.status === 410) return last;
    } catch (err) {
      last = { url, ok: false, status: 0, error: err.name === 'AbortError' ? `timed out after ${timeoutMs / 1000}s` : err.message };
    }
  }
  return last;
}

async function checkLinks(urls, opts = {}) {
  const results = new Array(urls.length);
  let next = 0;
  const worker = async () => {
    while (next < urls.length) {
      const i = next;
      next += 1;
      results[i] = await checkLink(urls[i], opts);
    }
  };
  await Promise.all(Array.from({ length: Math.min(opts.concurrency || CONCURRENCY, urls.length) }, worker));
  return results;
}

function summaryTable(results) {
  const broken = results.filter((r) => !r.ok);
  if (!broken.length) return `## External links\n\nAll ${results.length} links work.\n`;
  const rows = broken.map((r) => `| ${r.url} | ${r.error || `HTTP ${r.status}`} | ${(r.files || []).join(', ')} |`);
  return [
    '## External links',
    '',
    `${broken.length} of ${results.length} links are broken.`,
    '',
    '| Link | Problem | Found in |',
    '|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

function markdownFiles(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return target.endsWith('.md') ? [target] : [];
  return fs.readdirSync(target).flatMap((name) => markdownFiles(path.join(target, name)));
}

async function main(args = process.argv.slice(2)) {
  if (!args.length) {
    console.error('Usage: node check-external-links.js <file-or-dir>...');
    return 1;
  }
  const where = new Map();
  for (const file of args.flatMap(markdownFiles)) {
    for (const url of extractLinks(fs.readFileSync(file, 'utf-8'))) {
      if (!where.has(url)) where.set(url, []);
      where.get(url).push(file.replace(/\\/g, '/'));
    }
  }
  const urls = [...where.keys()];
  const results = (await checkLinks(urls)).map((r) => ({ ...r, files: where.get(r.url) }));
  const table = summaryTable(results);
  console.log(table);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${table}\n`);
  return results.some((r) => !r.ok) ? 1 : 0;
}

module.exports = { extractLinks, checkLink, checkLinks, summaryTable, markdownFiles, SKIPPED_HOSTS };

if (require.main === module) {
  main().then((code) => process.exit(code));
}
