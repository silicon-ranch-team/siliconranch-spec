// Tests for .github/scripts/check-external-links.js (spec docs-docusaurus FR17).
const { describe, it } = require('node:test');
const assert = require('node:assert');
const { extractLinks, checkLink, checkLinks, summaryTable } = require('../../.github/scripts/check-external-links.js');

// A fake fetch that answers from a table: { 'HEAD url': status | Error }.
function fakeFetch(answers) {
  const calls = [];
  const fn = async (url, opts) => {
    calls.push(`${opts.method} ${url}`);
    const answer = answers[`${opts.method} ${url}`] ?? answers[url];
    const value = Array.isArray(answer) ? answer.shift() : answer;
    if (value instanceof Error) throw value;
    if (value === 'hang') {
      return new Promise((_, reject) => opts.signal.addEventListener('abort', () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        reject(err);
      }));
    }
    return { status: value ?? 200 };
  };
  fn.calls = calls;
  return fn;
}

describe('extractLinks', () => {
  it('finds http and https links in text and Markdown links', () => {
    const md = 'See [npm](https://www.npmjs.com/package/x) and http://a.org/b.\nAlso <https://c.org/d>.';
    assert.deepStrictEqual(extractLinks(md), ['https://www.npmjs.com/package/x', 'http://a.org/b', 'https://c.org/d']);
  });

  it('skips links in code blocks and inline code', () => {
    const md = 'Text https://kept.org\n```bash\ncurl https://in-block.org\n```\nand `https://inline.org` here';
    assert.deepStrictEqual(extractLinks(md), ['https://kept.org']);
  });

  it('skips localhost, 127.0.0.1 and example.com', () => {
    const md = 'http://localhost:3000/x http://127.0.0.1/y https://example.com/z https://real.org';
    assert.deepStrictEqual(extractLinks(md), ['https://real.org']);
  });

  it('lists each link once and handles CRLF', () => {
    assert.deepStrictEqual(extractLinks('https://a.org\r\nhttps://a.org\r\n'), ['https://a.org']);
  });
});

describe('checkLink', () => {
  it('passes a link that answers HEAD with 200', async () => {
    const fetch = fakeFetch({ 'HEAD https://a.org': 200 });
    assert.deepStrictEqual(await checkLink('https://a.org', { fetch, retries: 0 }), { url: 'https://a.org', ok: true, status: 200, error: '' });
  });

  it('fails a 404 at once, after trying GET', async () => {
    const fetch = fakeFetch({ 'HEAD https://a.org': 404, 'GET https://a.org': 404 });
    const r = await checkLink('https://a.org', { fetch, retries: 2 });
    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.status, 404);
    assert.deepStrictEqual(fetch.calls, ['HEAD https://a.org', 'GET https://a.org']);
  });

  it('uses GET when a site refuses HEAD', async () => {
    const fetch = fakeFetch({ 'HEAD https://a.org': 405, 'GET https://a.org': 200 });
    assert.strictEqual((await checkLink('https://a.org', { fetch, retries: 0 })).ok, true);
  });

  it('retries after a network error', async () => {
    const fetch = fakeFetch({ 'HEAD https://a.org': [new Error('ECONNRESET'), 200] });
    assert.strictEqual((await checkLink('https://a.org', { fetch, retries: 2 })).ok, true);
  });

  it('reports a timeout', async () => {
    const fetch = fakeFetch({ 'HEAD https://a.org': 'hang' });
    const r = await checkLink('https://a.org', { fetch, retries: 0, timeoutMs: 20 });
    assert.strictEqual(r.ok, false);
    assert.match(r.error, /timed out/);
  });

  it('sends its own user agent', async () => {
    let headers;
    await checkLink('https://a.org', { fetch: async (u, o) => ((headers = o.headers), { status: 200 }), retries: 0 });
    assert.match(headers['user-agent'], /srsp-link-check/);
  });
});

describe('checkLinks and summaryTable', () => {
  it('checks every link and keeps the order', async () => {
    const fetch = fakeFetch({ 'HEAD https://a.org': 200, 'HEAD https://b.org': 404, 'GET https://b.org': 404 });
    const results = await checkLinks(['https://a.org', 'https://b.org'], { fetch, retries: 0 });
    assert.deepStrictEqual(results.map((r) => [r.url, r.ok]), [['https://a.org', true], ['https://b.org', false]]);
  });

  it('says all links work when none is broken', () => {
    assert.match(summaryTable([{ url: 'https://a.org', ok: true }]), /All 1 links work\./);
  });

  it('lists broken links with the problem and the files', () => {
    const table = summaryTable([
      { url: 'https://a.org', ok: true },
      { url: 'https://b.org', ok: false, status: 404, error: 'HTTP 404', files: ['docs/cli.md'] },
    ]);
    assert.match(table, /1 of 2 links are broken/);
    assert.match(table, /\| https:\/\/b\.org \| HTTP 404 \| docs\/cli\.md \|/);
  });
});
