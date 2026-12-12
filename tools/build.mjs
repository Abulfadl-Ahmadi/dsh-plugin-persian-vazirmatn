import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const fontsDir = path.join(rootDir, 'fonts');

// Yekan Bakh 2 Pro static WOFF2 weights (Thin..ExtraBlack).
// Each @font-face is restricted with the Persian/Arabic unicode-range so
// Latin text keeps the DSH/Claude font stacks untouched.
const WEIGHTS = [
  { file: 'YekanBakh-Thin.woff2', weight: 100 },
  { file: 'YekanBakh-Light.woff2', weight: 300 },
  { file: 'YekanBakh-Regular.woff2', weight: 400 },
  { file: 'YekanBakh-SemiBold.woff2', weight: 600 },
  { file: 'YekanBakh-Bold.woff2', weight: 700 },
  { file: 'YekanBakh-ExtraBold.woff2', weight: 800 },
  { file: 'YekanBakh-Black.woff2', weight: 900 },
  { file: 'YekanBakh-ExtraBlack.woff2', weight: 950 },
];

const missing = WEIGHTS.filter((w) => !fs.existsSync(path.join(fontsDir, w.file)));
if (missing.length) {
  console.error(`Missing font file(s): ${missing.map((w) => w.file).join(', ')}`);
  process.exit(1);
}

const fontFaces = WEIGHTS.map((w) => {
  const base64 = fs.readFileSync(path.join(fontsDir, w.file)).toString('base64');
  return `@font-face {
  font-family: 'YekanBakh-DSH-Persian';
  src: url('data:font/woff2;base64,${base64}') format('woff2');
  font-weight: ${w.weight};
  font-style: normal;
  font-display: swap;
  unicode-range: U+0600-06FF, U+0750-077F, U+0870-089F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200F;
}`;
}).join('\n\n');

const cssRules = `
/* --- Yekan Bakh 2 Pro Persian-Only Font Faces (static weights) --- */
${fontFaces}

/* Override all DSH and theme font variables with high specificity */
:root,
html,
body,
body[data-dsh-claude-style],
body[data-dsh-claude-style][data-dsh-claude-typeface],
body[data-dsh-claude-style][data-dsh-claude-typeface="claude"] {
  --dsw-font-family: 'YekanBakh-DSH-Persian', "Anthropic Sans Web Text", "Claude Style Inter", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
  --dsh-claude-font-serif: 'YekanBakh-DSH-Persian', "Anthropic Serif Web Text", "Claude Style Noto Serif", Georgia, serif !important;
  --dsh-claude-font-prose: 'YekanBakh-DSH-Persian', "Anthropic Serif Web Text", "Claude Style Noto Serif", Georgia, serif !important;
  --dsh-claude-font-code: 'YekanBakh-DSH-Persian', "Anthropic Mono Web", "JetBrains Mono", Consolas, monospace !important;
  --ds-font-family-code: 'YekanBakh-DSH-Persian', "Anthropic Mono Web", "JetBrains Mono", Consolas, monospace !important;
  --dsh-claude-font-brand: 'YekanBakh-DSH-Persian', "Anthropic Serif Web Text", Georgia, serif !important;
}

/* Direct targeted override on ALL AI chat response and transcript elements, EXCLUDING KaTeX and Math */
[class*="_markdown_"] :is(p, li, blockquote, div):not(.katex):not(.katex *):not([class*="katex"]),
[data-component="chat-message"] :is(p, li, blockquote, div):not(.katex):not(.katex *):not([class*="katex"]),
.markdown-body :is(p, li, blockquote, div):not(.katex):not(.katex *):not([class*="katex"]) {
  font-family: 'YekanBakh-DSH-Persian', var(--dsw-font-family), system-ui, sans-serif !important;
}

/* UI text, inputs, buttons, menus */
body, input, textarea, select, button {
  font-family: 'YekanBakh-DSH-Persian', var(--dsw-font-family), system-ui, sans-serif !important;
}

/* Headings */
h1, h2, h3, h4, h5, h6,
[class*="_markdown_"] :where(h1,h2,h3,h4,h5,h6),
.markdown-body :where(h1,h2,h3,h4,h5,h6) {
  font-family: 'YekanBakh-DSH-Persian', var(--dsh-claude-font-serif, var(--dsw-font-family, system-ui, sans-serif)) !important;
}

/* Code blocks: JetBrains Mono for English, Yekan Bakh for Persian comments */
pre, code, kbd, samp, .cm-editor, .monaco-editor, [data-code-block],
[class*="_markdown_"] pre, [class*="_markdown_"] code:not(.katex *) {
  font-family: 'YekanBakh-DSH-Persian', var(--ds-font-family-code, "JetBrains Mono", Consolas, monospace) !important;
  direction: ltr !important;
  text-align: left !important;
}

/* --- KATEX NATIVE PRESERVATION ---
   Do NOT override font-family on KaTeX!
   KaTeX defines its own fonts (KaTeX_Main, KaTeX_Math, KaTeX_Size1-4, KaTeX_AMS, etc.)
   Only ensure LTR direction so RTL surrounding text does not invert math equations.
*/
.katex,
.katex-display,
.katex-html {
  direction: ltr !important;
  unicode-bidi: isolate !important;
}

.katex-display {
  text-align: center !important;
}

/* Only explicitly detected Persian text gets RTL alignment; never the app shell. */
[data-dsh-fa-dir="1"] {
  direction: rtl !important;
  text-align: right !important;
  unicode-bidi: plaintext !important;
  line-height: 1.9 !important;
}
`;

const clientJs = `// dsh-plugin-persian-vazirmatn: Persian Yekan Bakh Typography & Native KaTeX Math
(function() {
  'use strict';
  var STYLE_ID = 'dsh-persian-vazirmatn-styles';
  var MARK_ATTR = 'data-dsh-fa-dir';
  var CSS = ${JSON.stringify(cssRules)};

  function injectStyles() {
    var existing = document.getElementById(STYLE_ID);
    if (existing) {
      existing.textContent = CSS;
      return;
    }
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.setAttribute('data-plugin', 'dsh-plugin-persian-vazirmatn');
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function removeStyles() {
    var el = document.getElementById(STYLE_ID);
    if (el) el.remove();
  }

  // Strong RTL: Persian/Arabic letters. Strong LTR: Latin letters.
  var RTL_RE = /[\\u0600-\\u06FF\\u0750-\\u077F\\u0870-\\u089F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF]/;
  var LTR_RE = /[A-Za-z\\u00C0-\\u00FF\\u0370-\\u04FF]/;

  function countMatches(re, text) {
    var m = text.match(new RegExp(re.source, 'g'));
    return m ? m.length : 0;
  }

  // Decide direction by the majority of strong characters in the WHOLE text.
  // This keeps RTL correct when a mostly-Persian paragraph/list item starts
  // with a marker ("- ", "1.", "•"), digits, or a single English word.
  function isPersianMajority(text) {
    var rtl = countMatches(RTL_RE, text);
    if (rtl === 0) return false;
    var ltr = countMatches(LTR_RE, text);
    return rtl > ltr;
  }

  function isNativeDir(n) {
    var d = n.getAttribute('dir');
    return d === 'rtl' || d === 'ltr' || d === 'auto';
  }

  function hasCodeOrMath(n) {
    return !!n.querySelector('pre, code, .katex, .katex-display, math, textarea, input, select');
  }

  function applyAutoDir(n, text) {
    if (isNativeDir(n)) return;
    if (!text) {
      if (n.getAttribute(MARK_ATTR) === '1') {
        n.removeAttribute(MARK_ATTR);
        n.removeAttribute('dir');
      }
      return;
    }
    var rtl = isPersianMajority(text);
    if (rtl) {
      if (n.getAttribute('dir') !== 'rtl' || n.getAttribute(MARK_ATTR) !== '1') {
        n.setAttribute('dir', 'rtl');
        n.setAttribute(MARK_ATTR, '1');
      }
    } else if (n.getAttribute(MARK_ATTR) === '1') {
      n.removeAttribute(MARK_ATTR);
      n.removeAttribute('dir');
    }
  }

  function autoDetectPersianDir() {
    // The older plugin targeted the app-wide markdown wrapper rather than a
    // specific message attribute. Scan markdown blocks only within the actual
    // conversation flow and exclude user messages, tools, code and math.
    var proseSel = '[class*="_markdown_"] :is(p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th), .markdown-body :is(p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th)';
    var nodes = document.querySelectorAll(proseSel);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n.closest('[class*="_markdown_"], .markdown-body')) continue;
      if (n.closest('pre, code, .katex, .katex-display, math, [data-code-block]')) continue;
      if (hasCodeOrMath(n)) continue;
      // Restrict to rendered assistant transcript area, not settings/help docs.
      var flow = n.closest('[data-component="chat-message"], [class*="_message_"], [class*="_assistant_"]');
      if (!flow || flow.closest('[data-component="user-message"], [data-role="user"], [data-message-role="user"]')) continue;
      applyAutoDir(n, (n.textContent || '').trim());
    }

    // Scope question card choices conservatively by rendered tool/question card
    // markers. Never set direction on card containers or app-level dialogs.
    var questionRoots = document.querySelectorAll('[data-tool-name="ask_user_question"], [data-tool="ask_user_question"], [data-component="question-reply"]');
    for (var r = 0; r < questionRoots.length; r++) {
      var choices = questionRoots[r].querySelectorAll('label, button, [role="option"], [role="radio"], [role="checkbox"]');
      for (var j = 0; j < choices.length; j++) {
        var q = choices[j];
        if (hasCodeOrMath(q)) continue;
        applyAutoDir(q, (q.textContent || '').trim());
      }
    }
  }

  function clearMarkedDirs() {
    var marked = document.querySelectorAll('[' + MARK_ATTR + ']');
    for (var i = 0; i < marked.length; i++) {
      marked[i].removeAttribute(MARK_ATTR);
      if (marked[i].getAttribute('dir') === 'rtl') marked[i].removeAttribute('dir');
    }
  }

  var observer = null;
  var scheduled = false;
  function scheduleDetect() {
    if (scheduled) return;
    scheduled = true;
    var run = function() {
      scheduled = false;
      try { autoDetectPersianDir(); } catch (e) {}
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
    else setTimeout(run, 50);
  }

  function startObserver() {
    if (observer || typeof MutationObserver === 'undefined') return;
    observer = new MutationObserver(function() {
      scheduleDetect();
    });
    observer.observe(document.body || document.documentElement, { childList: true, subtree: true, characterData: true });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  // Execute immediately on script injection
  try {
    injectStyles();
    if (typeof document !== 'undefined' && document.body) {
      autoDetectPersianDir();
      startObserver();
    }
  } catch (e) {
    console.error('[dsh-plugin-persian-vazirmatn] Direct injection error:', e);
  }

  function createPlugin() {
    return {
      apply: function(ctx) {
        injectStyles();
        autoDetectPersianDir();
        startObserver();

        if (ctx && typeof ctx.effect === 'function') {
          ctx.effect(function() {
            return function() {
              removeStyles();
              stopObserver();
              clearMarkedDirs();
            };
          }, 'persian-vazirmatn.cleanup');
        }
      }
    };
  }

  if (typeof window !== 'undefined' && window.__ModuleLoader__) {
    window.__ModuleLoader__.load({
      id: 'dsh-plugin-persian-vazirmatn',
      factory: function(require) {
        return createPlugin();
      }
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = createPlugin();
  }
})();
`;

fs.writeFileSync(path.join(rootDir, 'lib', 'client.js'), clientJs, 'utf8');
console.log('Generated lib/client.js');

const hostJs = `// dsh-plugin-persian-vazirmatn: Host side entry
export const name = 'persianVazirmatn';

export function apply(ctx) {
  if (ctx.logger) {
    ctx.logger('persian-vazirmatn').info('Persian Yekan Bakh font & native KaTeX math initialized');
  }
}
`;

fs.writeFileSync(path.join(rootDir, 'lib', 'index.js'), hostJs, 'utf8');
console.log('Generated lib/index.js');
