#!/usr/bin/env node
/**
 * smoke-check.mjs — статический «дымовой» тест для сайта SCP-KΣ-0001.
 *
 * Проверяет:
 *   1. синтаксис всех JS-файлов и инлайн-скриптов (node --check);
 *   2. баланс HTML-тегов и отсутствие дублирующихся id;
 *   3. что все локальные href/src указывают на существующие файлы;
 *   4. языковую парность EN/RU (одинаковые id и структура тегов);
 *   5. бюджет размера ассетов (предупреждение).
 *
 * Запуск:  node scripts/smoke-check.mjs      (или npm run check)
 * Код возврата 0 — только ошибок нет; предупреждения не валят билд.
 *
 * Скрипт использует только стандартную библиотеку Node — устанавливать нечего.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IGNORED_DIRS = new Set([".git", "node_modules", ".github", "scripts"]);

/** Ассеты, которых пока физически нет в репозитории (см. README → «Известные пробелы»). */
const KNOWN_PENDING_ASSETS = new Set(["infection.mp3", "video.mp4"]);

/** Свыше этого размера файла выдаём предупреждение. */
const ASSET_WARN_BYTES = 1024 * 1024;

const VOID_TAGS = new Set([
  "area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr",
]);

/** SVG-элементы, которые почти всегда пишутся самозакрывающимися. */
const SVG_SELF_CLOSING = new Set([
  "path", "circle", "rect", "line", "polyline", "polygon", "stop", "use", "image", "ellipse",
]);

/**
 * Блочные теги, которые неявно закрывают открытый <p> (приближение HTML5:
 * инлайн-элементы вроде <span>/<a> внутри абзаца его, разумеется, не закрывают).
 */
const CLOSES_PARAGRAPH = new Set([
  "address", "article", "aside", "blockquote", "details", "dialog", "div", "dl",
  "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4",
  "h5", "h6", "header", "hgroup", "hr", "main", "menu", "nav", "ol", "p", "pre",
  "section", "table", "ul",
]);

/** Родители, при закрытии которых неявно закрываются дочерние элементы списков. */
const IMPLICIT_CHILDREN = {
  li: new Set(["li", "ul", "ol", "menu"]),
  dt: new Set(["dt", "dd", "dl"]),
  dd: new Set(["dt", "dd", "dl"]),
  option: new Set(["option", "optgroup", "select", "datalist"]),
  tr: new Set(["tr", "tbody", "thead", "tfoot", "table"]),
  td: new Set(["td", "th", "tr", "tbody", "thead", "tfoot", "table"]),
  th: new Set(["td", "th", "tr", "tbody", "thead", "tfoot", "table"]),
};

/** Можно ли молча закрыть верхний элемент стека, встретив </parent>. */
function closesImplicitly(topName, closingTag) {
  if (topName === closingTag) return false; // верхний и есть закрываемый — не «неявный» случай
  const rule = IMPLICIT_CHILDREN[topName];
  return Boolean(rule && rule.has(closingTag));
}

/** Языковые пары: [английская страница, русская страница]. */
const LOCALE_PAIRS = [
  ["index.html", "ru/index.html"],
  ["404.html", "ru/404.html"],
  ["oracle.html", "ru/oracle.html"],
];

/* ------------------------------------------------------------------ utils */

const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");

const errors = [];
const warnings = [];
const notes = [];

const err = (file, line, message) => errors.push({ file, line, message });
const warn = (file, line, message) => warnings.push({ file, line, message });

function walk(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") && entry.name !== ".nojekyll") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) walk(full, acc);
    } else if (entry.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

/** Убирает содержимое <script>/<style>, чтобы разметка внутри JS не ломала парсер. */
function stripCodeBlocks(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "<script></script>")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "<style></style>");
}

/** Возвращает массив найденных тегов в порядке появления. */
function tokenizeTags(html) {
  const source = stripCodeBlocks(html);
  const re =
    /<!--[\s\S]*?-->|<![^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:'[^']*'|"[^"]*"|[^>])*?)(\/?)>/g;
  const tags = [];
  let match;
  while ((match = re.exec(source)) !== null) {
    const line = html.slice(0, match.index).split("\n").length;
    if (match[1]) {
      tags.push({ kind: "close", name: match[1].toLowerCase(), line });
    } else if (match[2]) {
      tags.push({
        kind: "open",
        name: match[2].toLowerCase(),
        raw: match[0],
        selfClosing: match[4] === "/",
        line,
      });
    }
  }
  return tags;
}

function attributesOf(rawTag) {
  const attrs = [];
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(rawTag)) !== null) {
    attrs.push({ name: m[1].toLowerCase(), value: m[3] !== undefined ? m[3] : m[4] });
  }
  return attrs;
}

/* -------------------------------------------------------------- 1. JS syntax */

const JS_FILES = walk(ROOT).filter((f) => f.endsWith(".js"));
const HTML_FILES = walk(ROOT).filter((f) => f.endsWith(".html"));
const tracked = walk(ROOT);
const tempDir = mkdtempSync(path.join(tmpdir(), "scp-smoke-"));

function checkSyntax(file, code, label) {
  const tmp = path.join(tempDir, `inline-${Math.random().toString(36).slice(2)}.js`);
  writeFileSync(tmp, code, "utf8");
  try {
    execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" });
    return true;
  } catch (e) {
    const lines = (e.stderr || "")
      .toString()
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("node:") && !line.startsWith(tmp) && !line.startsWith("at "));
    err(file, label, "синтаксическая ошибка JS: " + (lines.slice(0, 3).join(" ") || "см. вывод node --check"));
    return false;
  }
}

for (const file of JS_FILES) {
  checkSyntax(rel(file), readFileSync(file, "utf8"), "синтаксис JS");
}

/* ---------------------------------------------------------- 1b. локали EN/RU */

const LOCALES_DIR = path.join(ROOT, "src", "locales");
const localeFiles = ["en", "ru"].map((l) => path.join(LOCALES_DIR, `${l}.json`));
if (localeFiles.every((f) => existsSync(f))) {
  const locales = {};
  for (const file of localeFiles) {
    const name = path.basename(file, ".json");
    try {
      locales[name] = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      err(rel(file), null, "невалидный JSON: " + e.message);
    }
  }
  const enKeys = Object.keys(locales.en || {});
  const ruKeys = Object.keys(locales.ru || {});
  for (const key of enKeys) if (!(key in (locales.ru || {}))) err("src/locales/ru.json", null, `нет ключа «${key}» из en.json`);
  for (const key of ruKeys) if (!(key in (locales.en || {}))) err("src/locales/en.json", null, `нет ключа «${key}» из ru.json`);
  const slots = (value) =>
    typeof value === "string" ? (value.match(/\{\d+\}/g) || []).sort().join(",") : "";
  for (const key of enKeys) {
    const a = slots(locales.en[key]);
    const b = slots((locales.ru || {})[key]);
    if (a !== b) err("src/locales/ru.json", null, `разные подстановки в «${key}»: ${a || "—"} / ${b || "—"}`);
  }
  // каждый ключ, который запрашивает код, должен существовать
  const used = new Set();
  const code = readFileSync(path.join(ROOT, "script.js"), "utf8");
  for (const m of code.matchAll(/\bt\(\s*"([^"]+)"/g)) used.add(m[1]);
  for (const key of used) if (!(key in (locales.en || {}))) err("script.js", null, `t("${key}") нет в src/locales/en.json`);
  notes.push(`локалей: ${enKeys.length} ключей`);
}

/* ------------------------------------------------- 2. HTML: теги, id, ссылки */

const documentIndex = new Map(); // rel path -> { ids, tags, text }

for (const file of HTML_FILES) {
  const html = readFileSync(file, "utf8");
  const relPath = rel(file);
  const tags = tokenizeTags(html);

  // --- баланс тегов
  const stack = [];
  const popSilently = (tag) => {
    while (stack.length && closesImplicitly(stack[stack.length - 1].name, tag)) stack.pop();
  };

  for (const tag of tags) {
    if (VOID_TAGS.has(tag.name) || SVG_SELF_CLOSING.has(tag.name) || tag.selfClosing) continue;

    if (tag.kind === "open") {
      if (tag.name !== "p") popSilently(tag.name);
      const top = stack[stack.length - 1];
      if (tag.name === "p" && top && top.name === "p") stack.pop();
      if (tag.name !== "p" && top && top.name === "p" && CLOSES_PARAGRAPH.has(tag.name)) stack.pop();
      stack.push(tag);
      continue;
    }

    popSilently(tag.name);
    if (stack.length && stack[stack.length - 1].name === tag.name) {
      stack.pop();
      continue;
    }

    // Ищем соответствующий открывающий тег глубже в стеке.
    let index = -1;
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].name === tag.name) {
        index = i;
        break;
      }
    }
    if (index === -1) {
      err(relPath, tag.line, `закрывающий тег </${tag.name}> без открывающего`);
      continue;
    }
    for (let j = stack.length - 1; j > index; j--) {
      err(relPath, stack[j].line, `не закрыт <${stack[j].name}> (перед </${tag.name}>)`);
    }
    stack.length = index;
  }
  for (const leftover of stack) {
    err(relPath, leftover.line, `не закрыт <${leftover.name}>`);
  }

  // --- уникальность id
  const ids = new Map();
  for (const tag of tags) {
    if (tag.kind !== "open") continue;
    for (const attr of attributesOf(tag.raw)) {
      if (attr.name !== "id") continue;
      if (ids.has(attr.value)) {
        err(relPath, tag.line, `дублирующийся id="${attr.value}" (первый — строка ${ids.get(attr.value)})`);
      } else {
        ids.set(attr.value, tag.line);
      }
    }
  }

  // --- локальные ссылки и ассеты
  for (const tag of tags) {
    if (tag.kind !== "open") continue;
    for (const attr of attributesOf(tag.raw)) {
      if (attr.name !== "href" && attr.name !== "src") continue;
      const value = attr.value.trim();
      if (!value || value.startsWith("#")) continue;
      if (/^(https?:)?\/\//i.test(value)) continue;
      if (/^(data|mailto|tel|javascript):/i.test(value)) continue;

      const clean = value.split("#")[0].split("?")[0];
      if (!clean) continue;

      const target = path.resolve(path.dirname(file), clean);
      if (!existsSync(target)) {
        const base = path.basename(clean);
        if (KNOWN_PENDING_ASSETS.has(base)) {
          warn(relPath, tag.line, `нет файла ${clean} — ожидается, что автор добавит его вручную`);
        } else {
          err(relPath, tag.line, `битая ссылка: ${value} (нет файла ${rel(clean ? target : target)})`);
        }
      } else if (statSync(target).isFile() && statSync(target).size > ASSET_WARN_BYTES) {
        warn(
          relPath,
          tag.line,
          `${clean} весит ${(statSync(target).size / 1024 / 1024).toFixed(1)} МБ — кандидат на сжатие`,
        );
      }
    }
  }

  // --- lang у корневой страницы
  const langMatch = html.match(/<html[^>]*\blang\s*=\s*"([^"]*)"/i);
  const expectedLang = relPath.startsWith("ru/") ? "ru" : "en";
  if (!langMatch) {
    err(relPath, 1, 'у <html> нет атрибута lang');
  } else if (langMatch[1] !== expectedLang) {
    warn(relPath, 1, `lang="${langMatch[1]}", ожидалось "${expectedLang}" по расположению файла`);
  }

  documentIndex.set(relPath, { ids, tags, html });

  // --- инлайн-скрипты
  const inlineRe = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let inline;
  let inlineCount = 0;
  while ((inline = inlineRe.exec(html)) !== null) {
    inlineCount++;
    const code = inline[1];
    if (!code.trim()) continue;
    const line = html.slice(0, inline.index).split("\n").length;
    checkSyntax(relPath, code, `инлайн-скрипт №${inlineCount} (строка ${line})`);
  }
}

/* --------------------------------------------- 3. языковая парность EN / RU */

for (const [enPath, ruPath] of LOCALE_PAIRS) {
  const en = documentIndex.get(enPath);
  const ru = documentIndex.get(ruPath);
  if (!en || !ru) {
    err(enPath, 0, `не найдена языковая пара: ${enPath} ↔ ${ruPath}`);
    continue;
  }

  const onlyEn = [...en.ids.keys()].filter((id) => !ru.ids.has(id));
  const onlyRu = [...ru.ids.keys()].filter((id) => !en.ids.has(id));
  if (onlyEn.length) warn(ruPath, 0, `id есть в ${enPath}, но нет в ${ruPath}: ${onlyEn.join(", ")}`);
  if (onlyRu.length) warn(enPath, 0, `id есть в ${ruPath}, но нет в ${enPath}: ${onlyRu.join(", ")}`);

  const enTags = en.tags.map((t) => t.name).join(" ");
  const ruTags = ru.tags.map((t) => t.name).join(" ");
  if (enTags !== ruTags) {
    warn(enPath, 0, `разметка разошлась с ${ruPath} — правьте обе страницы вместе (см. README → «Правила»)`.trim());
  }
}


/* ------------------------------------- 5. запрет отовсюду-удалённых CDN (Этап 1) */

/** Этих внешних зависимостей в проекте больше быть не должно. */
const BANNED_EXTERNALS = [
  { re: /cdn\.jsdelivr\.net\/npm\/@tailwindcss\/browser/, why: "Tailwind-CDN удалён: стили пишутся вручную" },
  { re: /fonts\.googleapis\.com/, why: "Google Fonts заменены локальными woff2 в assets/fonts" },
  { re: /fonts\.gstatic\.com/, why: "Google Fonts заменены локальными woff2 в assets/fonts" },
  { re: /unpkg\.com\/world-atlas/, why: "карта ОРАКУЛ берётся из assets/countries-110m.json" },
  { re: /cdn\.jsdelivr\.net\/npm\/world-atlas/, why: "карта ОРАКУЛ берётся из assets/countries-110m.json" },
];

for (const file of tracked) {
  const relPath = rel(file);
  if (!/\.(html|css|js)$/.test(relPath)) continue;
  const text = readFileSync(file, "utf8");
  for (const banned of BANNED_EXTERNALS) {
    if (banned.re.test(text) && !relPath.startsWith("scripts/")) {
      const index = text.search(banned.re);
      err(relPath, text.slice(0, index).split("\n").length, `внешняя зависимость вернулась: ${banned.why}`);
    }
  }
}

/* ---------------------------------- 6. локальные шрифты на месте и только woff2 */

const FONTS_DIR = path.join(ROOT, "assets/fonts");
if (existsSync(FONTS_DIR)) {
  for (const font of readdirSync(FONTS_DIR)) {
    if (!font.endsWith(".woff2")) err("assets/fonts", 0, `лишний файл ${font} — держим только woff2`);
    if (statSync(path.join(FONTS_DIR, font)).size > 40 * 1024) {
      warn("assets/fonts", 0, `${font} >40 КБ — проверьте, не попал ли лишний сабсет`);
    }
  }
  const css = readFileSync(path.join(ROOT, "styles.css"), "utf8");
  for (const [, file] of css.matchAll(/url\("\.\/assets\/fonts\/([^"]+)"\)/g)) {
    if (!existsSync(path.join(FONTS_DIR, file))) err("styles.css", 0, `@font-face ссылается на отсутствующий ${file}`);
  }
}

/* --------------------------------------------------- 4. прочие инварианты */

for (const file of tracked) {
  const relPath = rel(file);
  const size = statSync(file).size;
  if (relPath.endsWith(".mp3") && size > ASSET_WARN_BYTES) {
    warn(relPath, 0, `аудио ${(size / 1024 / 1024).toFixed(1)} МБ — кандидат на перекодирование`);
  }
}

notes.push(`страниц: ${HTML_FILES.length}, JS-файлов: ${JS_FILES.length}, всего файлов: ${tracked.length}`);

/* ------------------------------------------------------------- вывод */

function printGroup(title, items, icon) {
  if (!items.length) return;
  console.log(`\n${icon} ${title} (${items.length})`);
  for (const item of items) {
    const where = item.file ? `${item.file}${item.line ? ":" + item.line : ""}` : "";
    console.log(`  ${where ? where + " — " : ""}${item.message}`);
  }
}

console.log("SCP-KΣ-0001 // smoke-check");
for (const note of notes) console.log(`  · ${note}`);

printGroup("Ошибки", errors, "✖");
printGroup("Предупреждения", warnings, "▲");

if (errors.length) {
  console.log(`\nПровал: ${errors.length} ошибк(и).`);
  process.exit(1);
}
console.log(`\nГотово: ошибок нет${warnings.length ? `, ${warnings.length} предупреждений` : ""}.`);
