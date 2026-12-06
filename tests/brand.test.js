// node --test tests/*.test.js — ecosystem footer, ™ marks, the SMARTPLAYAI_LIVE flag and noindex.
// Reads the HTML exactly as Vercel serves it (no build step on this site).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PAGES = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')).sort();
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const withoutTemplates = (html) => html.replace(/<template\b[\s\S]*?<\/template>/gi, '');
const footerOf = (html) => {
  const all = html.match(/<footer\b[\s\S]*?<\/footer>/gi) || [];
  return all[all.length - 1] || '';
};

test('every page is covered', () => {
  assert.ok(PAGES.length >= 10, `only ${PAGES.length} pages found`);
});

for (const page of PAGES) {
  test(`${page}: no smartplayai.com link outside <template> while the flag is off`, () => {
    const html = read(page);
    assert.ok(!/smartplayai\.com/i.test(withoutTemplates(html)), 'smartplayai.com in served HTML');
    // the live link exists, but only inert inside the template
    assert.match(html, /<template data-spai-live><a href="https:\/\/smartplayai\.com" data-spai-link>A SmartPlay AI™ product<\/a><\/template>/);
  });

  test(`${page}: footer carries the product line, More apps and the veteran line`, () => {
    const footer = withoutTemplates(footerOf(read(page)));
    assert.match(footer, /<a href="https:\/\/www\.smartplayapps\.com" data-spai-link>A SmartPlay AI™ product<\/a>/);
    assert.match(footer, /<a href="https:\/\/www\.smartplayapps\.com\/products">More apps<\/a>/);
    // flag drawn in code, immediately beside the exact brand line
    assert.match(footer, /<svg[^>]*aria-label="United States flag"[\s\S]*?<\/svg>SmartPlay AI™ · Veteran Owned and Developed</);
    assert.match(footer, /Full Swing Ahead\.™/);
    assert.match(footer, /SmartBay AI™/);
    assert.match(footer, /SmartPlay Golf™/);
    assert.match(read(page), /<script defer src="\/js\/spai\.js"><\/script>/);
  });

  test(`${page}: logo and alt text carry ™, <title> does not`, () => {
    const html = read(page);
    assert.match(html, /alt="SmartPlay Caddie™ logo">SmartPlay Caddie™<\/a>/);
    for (const m of html.matchAll(/alt="([^"]*)"/g)) {
      assert.ok(!/SmartPlay Caddie(?!™)/.test(m[1]), `alt without ™: ${m[1]}`);
    }
    const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
    assert.ok(!title.includes('™'), `™ in <title>: ${title}`);
    // the old veteran wording without the brand never survives anywhere on the page
    assert.ok(!/<\/svg>Veteran Owned/.test(html), 'veteran line without the SmartPlay AI™ brand');
  });
}

test('SMARTPLAYAI_LIVE: missing, empty and false are off; only an explicit yes is on', () => {
  const { smartplayaiLive } = require('../lib/flags.js');
  assert.strictEqual(smartplayaiLive({}), false);
  assert.strictEqual(smartplayaiLive(undefined), false);
  assert.strictEqual(smartplayaiLive({ SMARTPLAYAI_LIVE: '' }), false);
  assert.strictEqual(smartplayaiLive({ SMARTPLAYAI_LIVE: 'false' }), false);
  assert.strictEqual(smartplayaiLive({ SMARTPLAYAI_LIVE: '0' }), false);
  assert.strictEqual(smartplayaiLive({ SMARTPLAYAI_LIVE: 'true' }), true);
  assert.strictEqual(smartplayaiLive({ SMARTPLAYAI_LIVE: ' TRUE ' }), true);
  assert.strictEqual(smartplayaiLive({ SMARTPLAYAI_LIVE: '1' }), true);
});

test('/api/flags answers a boolean from the env and nothing else', () => {
  const handler = require('../api/flags.js');
  const run = (val) => {
    const before = process.env.SMARTPLAYAI_LIVE;
    if (val === undefined) delete process.env.SMARTPLAYAI_LIVE; else process.env.SMARTPLAYAI_LIVE = val;
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } };
    handler({}, res);
    if (before === undefined) delete process.env.SMARTPLAYAI_LIVE; else process.env.SMARTPLAYAI_LIVE = before;
    return { status: res.statusCode, body: JSON.parse(res.body) };
  };
  assert.deepStrictEqual(run(undefined), { status: 200, body: { smartplayaiLive: false } });
  assert.deepStrictEqual(run('false'), { status: 200, body: { smartplayaiLive: false } });
  assert.deepStrictEqual(run('true'), { status: 200, body: { smartplayaiLive: true } });
});

test('js/spai.js swaps the link only when the flag is on', () => {
  const { swap } = require('../js/spai.js');
  const live = { href: 'https://smartplayai.com' };
  const makeDoc = () => {
    const cur = { href: 'https://www.smartplayapps.com' };
    const box = {
      kids: [cur],
      querySelector(sel) {
        if (sel.startsWith('template')) return { content: { cloneNode: () => live } };
        return this.kids.includes(cur) ? cur : null;
      },
      replaceChild(n, o) { this.kids[this.kids.indexOf(o)] = n; },
    };
    return { box, querySelectorAll: () => [box] };
  };
  const off = makeDoc();
  assert.strictEqual(swap(off, false), 0);
  assert.strictEqual(off.box.kids[0].href, 'https://www.smartplayapps.com');
  const on = makeDoc();
  assert.strictEqual(swap(on, true), 1);
  assert.strictEqual(on.box.kids[0].href, 'https://smartplayai.com');
});

test('vercel.json: every *.vercel.app host gets X-Robots-Tag noindex, the real domain does not', () => {
  const v = JSON.parse(read('vercel.json'));
  const rule = (v.headers || []).find((h) => (h.has || []).some((c) => c.type === 'host'));
  assert.ok(rule, 'no host-scoped header rule');
  assert.strictEqual(rule.source, '/(.*)');
  assert.deepStrictEqual(rule.headers, [{ key: 'X-Robots-Tag', value: 'noindex' }]);
  const re = new RegExp(`^${rule.has[0].value}$`);
  assert.ok(re.test('smartplaycaddie-site.vercel.app'));
  assert.ok(re.test('smartplaycaddie-site-git-feat-x-team.vercel.app'));
  assert.ok(!re.test('smartplaycaddie.com'));
  assert.ok(!re.test('www.smartplaycaddie.com'));
});
