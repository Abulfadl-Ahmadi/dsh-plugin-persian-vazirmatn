import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

test('package.json metadata and dsh config', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'dsh-plugin-persian-vazirmatn');
  assert.equal(pkg.version, '1.1.4');
  assert.ok(pkg.exports['.']);
  assert.ok(pkg.exports['./client']);
  assert.ok(pkg.dsh.bundle.patch);
  assert.equal(pkg.dsh.client.platform, 'web');
  assert.equal(pkg.dsh.client.immediately, true);
});

test('cordis.patch.yml is valid', () => {
  const patch = fs.readFileSync(path.join(rootDir, 'cordis.patch.yml'), 'utf8');
  assert.ok(patch.includes('dsh-plugin-persian-vazirmatn'));
  assert.ok(patch.includes('persian-vazirmatn'));
});

test('Host entrypoint lib/index.js exports name and apply', async () => {
  const host = await import('../lib/index.js');
  assert.equal(host.name, 'persianVazirmatn');
  assert.equal(typeof host.apply, 'function');

  let logged = false;
  host.apply({
    logger: () => ({ info: () => { logged = true; } })
  });
  assert.equal(logged, true);
});

test('Client script contains unicode-range and native KaTeX preservation', () => {
  const client = fs.readFileSync(path.join(rootDir, 'lib', 'client.js'), 'utf8');
  assert.ok(client.includes('YekanBakh-DSH-Persian'), 'declares YekanBakh-DSH-Persian font');
  assert.ok(!client.includes('Vazirmatn-DSH-Persian'), 'Vazirmatn font face is gone');
  assert.ok(client.includes('unicode-range'), 'uses unicode-range');
  assert.ok(client.includes('U+0600-06FF'), 'covers Arabic/Persian unicode range');
  assert.ok(client.includes('U+200C'), 'covers Zero-Width Non-Joiner (ZWNJ)');
  assert.ok(client.includes('.katex'), 'protects .katex class');
  assert.ok(client.includes(':not(.katex)'), 'excludes .katex from generic font overrides');
  assert.ok(client.includes('direction: ltr !important'), 'forces LTR on math formulas');
});

test('RTL detection stays scoped to chat prose and question choices only', () => {
  const client = fs.readFileSync(path.join(rootDir, 'lib', 'client.js'), 'utf8');

  // Majority-of-strong-characters heuristic mirrors the runtime logic.
  const RTL_RE = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
  const LTR_RE = /[A-Za-z\u00C0-\u00FF\u0370-\u04FF]/g;
  const isFa = (t) => {
    const rtl = (t.match(RTL_RE) || []).length;
    const ltr = (t.match(LTR_RE) || []).length;
    return rtl > 0 && rtl > ltr;
  };

  assert.equal(isFa('- مورد اول این یک آیتم لیست است'), true, 'dash list item');
  assert.equal(isFa('1. مورد یک در این لیست'), true, 'numbered list item');
  assert.equal(isFa('2. مورد دو در این لیست'), true, 'numbered list item 2');
  assert.equal(isFa('Hello این متن بیشتر فارسی است و باید راست‌چین شود'), true, 'starts with English word');
  assert.equal(isFa('This is an English only paragraph'), false, 'pure English stays LTR');
  assert.equal(isFa(''), false, 'empty text');

  // RTL alignment is limited to Persian-dominant rendered message text.
  assert.ok(client.includes('[class*="_markdown_"]'), 'supports DSH markdown CSS-module nodes');
  assert.ok(client.includes('.markdown-body'), 'supports standard markdown body nodes');
  assert.ok(client.includes('text-align: right !important'), 'explicitly aligns marked Persian prose right');
  assert.ok(client.includes('function proseText(n)'), 'excludes inline code/math from prose direction counting');
  assert.ok(client.includes('function isolateInlineCode(n)'), 'keeps inline code isolated LTR');
  assert.ok(client.includes('hasBlockCodeOrMath'), 'only block code/math excludes surrounding prose');
  assert.ok(client.includes('isPersianMajority'), 'uses whole-text majority heuristic');
  assert.ok(client.includes('ask_user_question'), 'recognizes question-choice tool content');
  assert.ok(!client.includes('if (!flow || flow.closest'), 'does not require guessed assistant wrapper classes');
  assert.ok(!client.includes('isNativeDir'), 'Persian majority can override inherited/explicit LTR direction');
  assert.ok(client.includes("n.setAttribute(MARK_ATTR, n.hasAttribute('dir') ? n.getAttribute('dir') : '__none__')"), 'preserves existing direction for cleanup');
  assert.ok(!client.includes('[data-slot]'), 'does not target generic application UI');
  assert.ok(!client.includes('[role="dialog"]'), 'does not target dialogs');
  assert.ok(!client.includes('var msgSel'), 'does not set direction on whole chat containers');
  assert.ok(!client.includes('var uiSel'), 'does not scan generic UI controls');
  assert.ok(client.includes('data-dsh-fa-dir'), 'marks plugin-applied direction for CSS and cleanup');
});
