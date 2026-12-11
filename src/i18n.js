// локали: загрузка JSON и подстановка {0}
const LANG = document.documentElement.lang === "en" ? "en" : "ru";

async function load() {
  const res = await fetch(new URL(`./locales/${LANG}.json`, import.meta.url));
  if (!res.ok) throw new Error(`locale ${LANG}: HTTP ${res.status}`);
  return res.json();
}

const dict = await load();

export function t(key, ...args) {
  let s = dict[key];
  if (s === undefined) {
    console.warn("[i18n] нет ключа:", key);
    return key;
  }
  if (typeof s !== "string") return s;
  return args.length ? s.replace(/\{(\d+)\}/g, (m, i) => (args[i] === undefined ? m : String(args[i]))) : s;
}

export { LANG as lang };
