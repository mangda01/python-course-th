// หมอโค้ด: อธิบายโค้ดที่พังเป็นภาษาคน และเสนอโค้ดที่แก้แล้ว
// ข้อเสนอทุกอันถูกลองแปลภาษา (compile) ก่อนแสดง แต่ไม่รันโค้ดที่แก้เองจนกว่าผู้เรียนจะกด
const PAIR = { "(": ")", "[": "]", "{": "}", "`{": "}" };
const KEYWORDS = {
  python: "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda not or pass raise return try while with yield match case".split(" "),
  js: "async await break case catch class const continue default delete do else export extends finally for from function if import in instanceof let new null of return static super switch this throw true false try typeof undefined var void while yield".split(" "),
  sql: "SELECT FROM WHERE GROUP BY HAVING ORDER LIMIT OFFSET JOIN LEFT INNER OUTER ON AS AND OR NOT IN IS NULL LIKE BETWEEN DISTINCT COUNT SUM AVG MIN MAX ROUND CASE WHEN THEN ELSE END INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE DROP ALTER ADD COLUMN PRIMARY KEY FOREIGN REFERENCES UNIQUE CHECK DEFAULT INTEGER TEXT REAL UNION ALL EXISTS ASC DESC WITH OVER PARTITION BEGIN COMMIT ROLLBACK INDEX VIEW COALESCE".split(" "),
};
const KNOWN = {
  python: "print input int float str bool list dict set tuple len range sum min max abs round sorted reversed enumerate zip map filter open type isinstance any all format repr super staticmethod classmethod property dataclass ValueError TypeError KeyError IndexError Exception append extend insert remove pop index count sort reverse upper lower strip split join replace startswith endswith find items keys values get update add".split(" "),
  js: "console document window Math JSON Object Array String Number Boolean Date Map Set Promise Error fetch setTimeout setInterval clearTimeout clearInterval parseInt parseFloat localStorage alert structuredClone isNaN crypto process Buffer URL useState useEffect useRef useMemo useContext useReducer".split(" "),
  sql: "customers products orders order_items employees id name city email joined category price stock customer_id ordered_on status order_id product_id quantity department salary manager_id".split(" "),
  sh: "git ls cd pwd mkdir rmdir touch echo printf cat cp mv rm grep wc head tail sort uniq find clear".split(" "),
  git: "init config status add commit log diff show branch switch checkout restore reset revert cherry-pick merge stash tag rm mv remote push fetch pull clone".split(" "),
};
const METHODS = "log map filter reduce find findIndex forEach some every includes indexOf push pop shift unshift slice splice concat join split sort toSorted reverse at flat flatMap keys values entries length trim toUpperCase toLowerCase replace replaceAll startsWith endsWith padStart padEnd toFixed toString toLocaleString getElementById querySelector querySelectorAll createElement addEventListener appendChild append prepend remove preventDefault setItem getItem removeItem parse stringify then catch finally json text floor ceil round random max min abs add delete has get set clear now test match assign".split(" ");
const PY_MODULES = "math random json csv re os sys time datetime pathlib collections itertools functools statistics sqlite3 string urllib unittest dataclasses typing decimal shutil".split(" ");
const FROM_OTHER = {
  python: { true: "True", false: "False", null: "None", undefined: "None", console: "print", function: "def", let: "", var: "" },
  js: { print: "console.log", True: "true", False: "false", None: "null", len: null, str: "String", int: "Number", self: "this" },
};
const METHOD_FROM_OTHER = {
  python: { push: "append", add: "append", length: null, size: null, toUpperCase: "upper", toLowerCase: "lower", trim: "strip", includes: null, forEach: null, map: null, indexOf: "index" },
  js: { append: "push", upper: "toUpperCase", lower: "toLowerCase", strip: "trim", len: "length", items: "entries", startswith: "startsWith", endswith: "endsWith", extend: "push" },
};
const VOID = "area base br col embed hr img input link meta source track wbr".split(" ");
const TAGS = "a article aside audio body button canvas caption div dl dt dd em fieldset figure figcaption footer form h1 h2 h3 h4 h5 h6 head header html i iframe img input label legend li link main meta nav ol option p picture pre section select small source span strong style script summary details dialog svg table tbody td textarea tfoot th thead time title tr ul video b br hr code blockquote progress template datalist output".split(" ");
const isJs = lang => ["js", "ts", "jsx", "node"].includes(lang);
const family = lang => isJs(lang) ? "js" : lang;

// ---------- เครื่องมือเล็ก ๆ ----------
// ระยะห่างของคำ: จำนวนตัวอักษรที่ต้องเพิ่ม ลบ เปลี่ยน หรือสลับที่
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
function closest(word, list) {
  let best = null, score = Math.max(1, Math.min(2, Math.floor(word.length / 3))) + 0.5;
  if (word.length < 2) return null;
  for (const other of new Set(list)) {
    if (!other || other === word) continue;
    const s = other.toLowerCase() === word.toLowerCase() ? 0.1 : distance(word.toLowerCase(), other.toLowerCase());
    if (s < score && s < other.length) [best, score] = [other, s];
  }
  return best;
}
const WORD = /[\p{L}_$][\p{L}\p{M}\p{N}_$]*/gu;
const lineOfIndex = (code, at) => code.slice(0, at).split("\n").length;
const indentOf = text => /^[ \t]*/.exec(text)[0];
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wholeWord = (word, flags = "gu") => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}_$])${escapeRe(word)}(?![\\p{L}\\p{M}\\p{N}_$])`, flags);

// อ่านโค้ดทีละตัวอักษร คืนโค้ดที่ข้อความกับคอมเมนต์กลายเป็นช่องว่าง (ความยาวเท่าเดิม) และจุดแรกที่วงเล็บหรือเครื่องหมายคำพูดไม่ครบคู่
function scan(code, lang) {
  const py = lang === "python", sql = lang === "sql", css = lang === "css", script = isJs(lang);
  const out = [...Array(code.length)].map((_, k) => code[k]), open = [];
  let i = 0, problem = null, suspect = null;
  const note = p => { problem ??= p; };
  const blank = (a, b) => { for (; a < b; a++) if (out[a] !== "\n") out[a] = " "; };
  const lineEnd = at => { const e = code.indexOf("\n", at); return e < 0 ? code.length : e; };
  const lineAt = at => code.slice(code.lastIndexOf("\n", at - 1) + 1, lineEnd(at));
  const template = from => {
    let j = from;
    while (j < code.length && code[j] !== "`") {
      if (code[j] === "\\") j += 2;
      else if (code[j] === "$" && code[j + 1] === "{") { blank(from, j); open.push({ c: "`{", at: j + 1, from }); return j + 2; }
      else j++;
    }
    if (j >= code.length) note({ kind: "string", at: from - 1, quote: "`" });
    blank(from, Math.min(j, code.length));
    return j + 1;
  };
  while (i < code.length) {
    const c = code[i];
    const comment = py ? c === "#" : sql ? code.startsWith("--", i) : script && code.startsWith("//", i);
    if (comment) { const e = lineEnd(i); blank(i, e); i = e; continue; }
    if ((script || css) && code.startsWith("/*", i)) {
      const e = code.indexOf("*/", i + 2);
      if (e < 0) note({ kind: "comment", at: i });
      blank(i, e < 0 ? code.length : e + 2);
      i = e < 0 ? code.length : e + 2;
      continue;
    }
    if (py && (code.startsWith('"""', i) || code.startsWith("'''", i))) {
      const e = code.indexOf(code.slice(i, i + 3), i + 3);
      if (e < 0) note({ kind: "string", at: i, quote: code.slice(i, i + 3) });
      blank(i + 3, e < 0 ? code.length : e);
      i = e < 0 ? code.length : e + 3;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      const end = sql ? code.length : lineEnd(i);
      while (j < end && code[j] !== c) j += code[j] === "\\" && !sql ? 2 : 1;
      if (j >= end) { note({ kind: "string", at: i, quote: c }); j = lineEnd(i); blank(i + 1, j); i = j; continue; }
      blank(i + 1, j);
      i = j + 1;
      continue;
    }
    if (script && c === "`") { i = template(i + 1); continue; }
    if (script && c === "/") {
      const before = out.slice(Math.max(0, i - 40), i).join("").trimEnd();
      if (!before || /[(,=:[!&|?{};+\-*%~^>]$|\b(return|typeof|case|in|of)$/.test(before)) {
        let j = i + 1, set = false;
        for (const end = lineEnd(i); j < end && (set || code[j] !== "/"); j++) {
          if (code[j] === "\\") j++;
          else if (code[j] === "[") set = true;
          else if (code[j] === "]") set = false;
        }
        if (code[j] === "/") { blank(i + 1, j); i = j + 1; continue; }
      }
    }
    if ("([{".includes(c)) open.push({ c, at: i });
    else if (")]}".includes(c)) {
      const top = open.at(-1);
      if (!top) note({ kind: "extra", at: i, c });
      else if (PAIR[top.c] !== c) {
        // ปิดผิดตัว: ถ้าตัวที่เปิดก่อนหน้าตรงกัน แปลว่าตัวในสุดลืมปิด
        if (open.at(-2) && PAIR[open.at(-2).c] === c) { note({ kind: "open", at: top.at, c: top.c, before: i }); open.length -= 2; }
        else { note({ kind: "mismatch", at: i, c, open: top }); open.pop(); }
      } else {
        open.pop();
        if (top.c === "`{") { i = template(i + 1); continue; }
        const mine = lineAt(i);
        if (mine.trimStart()[0] === c && lineOfIndex(code, i) !== lineOfIndex(code, top.at)
          && indentOf(mine).length < indentOf(lineAt(top.at)).length) suspect ??= { ...top, before: i };
      }
    }
    i++;
  }
  if (open.length) {
    const p = suspect ?? open.at(-1);
    if (p.c === "`{") note({ kind: "string", at: p.from - 1, quote: "`" });
    else note({ kind: "open", at: p.at, c: p.c, before: suspect?.before });
  }
  return { mask: out.join(""), problem };
}

const maskOf = (code, lang) => lang === "jsx" || lang === "html" ? code : scan(code, lang).mask;
const wordsIn = (code, lang) => maskOf(code, lang).match(WORD) ?? [];

// แก้คำในบรรทัดเดียว โดยไม่แตะข้อความในเครื่องหมายคำพูด ยกเว้นส่วน {...} ของข้อความที่แทรกตัวแปรได้
function swapWord(code, line, word, other, lang) {
  const lines = code.split("\n"), masked = maskOf(code, lang).split("\n");
  const text = lines[line - 1];
  if (text === undefined) return null;
  let spots = [...masked[line - 1].matchAll(wholeWord(word))].map(m => m.index);
  if (!spots.length) {
    spots = [...text.matchAll(wholeWord(word))].map(m => m.index)
      .filter(at => { const open = text.lastIndexOf("{", at); return open >= 0 && text.lastIndexOf("}", at) < open; });
  }
  if (!spots.length) return null;
  let made = text;
  for (const at of spots.reverse()) made = made.slice(0, at) + other + made.slice(at + word.length);
  lines[line - 1] = made;
  return lines.join("\n");
}
const setLine = (code, line, text) => code.split("\n").map((l, i) => i === line - 1 ? text : l).join("\n");
const findLine = (code, word, lang) => {
  const at = maskOf(code, lang).split("\n").findIndex(l => wholeWord(word, "u").test(l));
  if (at >= 0) return at + 1;
  const raw = code.split("\n").findIndex(l => wholeWord(word, "u").test(l));
  return raw < 0 ? 0 : raw + 1;
};

// ---------- ลองแปลภาษาดูว่าข้อเสนอใช้ได้ไหม คืนเลขบรรทัดแรกที่ยังผิด หรือ 0 ถ้าไม่ผิด ----------
const scriptsOf = html => [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
const parses = text => { try { new Function(text); return true; } catch { return false; } };
const AsyncFunction = (async () => {}).constructor;
const COMPILE = {
  async python(list) {
    const code = `import json\nR = []\nfor c in json.loads(${JSON.stringify(JSON.stringify(list))}):\n    try:\n        compile(c, "main.py", "exec")\n        R.append(0)\n    except SyntaxError as e:\n        R.append(e.lineno or 1)\n    except Exception:\n        R.append(1)\nprint(json.dumps(R))`;
    const r = await runCode({ lang: "python", code, stdin: "" });
    return r.error ? list.map(() => 1) : JSON.parse(r.out);
  },
  async js(list) {
    return list.map(code => {
      try { for (const [, text] of splitFiles(code)) new AsyncFunction("__import", "__exports", `"use strict";${moduleBody(text)}`); return 0; } catch { return 1; }
    });
  },
  html: async list => list.map(code => scriptsOf(code).every(parses) ? 0 : 1),
  ts: list => compileEach(list, {}),
  jsx: list => compileEach(list, { jsx: true }),
  async sql(list) {
    const results = [];
    for (const code of list) results.push((await ENGINES.sql.run({ code })).error ? 1 : 0);
    return results;
  },
};
COMPILE.node = COMPILE.js;
async function compileEach(list, options) {
  const results = [];
  for (const code of list) {
    const { error } = await ENGINES.ts.run({ code, ...options });
    results.push(error ? Number(/บรรทัด (\d+)/.exec(error)?.[1] ?? 1) : 0);
    if (!error) break;
  }
  return results;
}

// ข้อเสนอแรกที่แปลผ่านทั้งหมดชนะ ถ้าไม่มี ใช้อันที่ทำให้จุดผิดเลื่อนลงไปไกลที่สุด (แปลว่าแก้จุดนี้ได้แล้ว ยังเหลือจุดอื่น)
async function choose(lang, code, line, options) {
  const seen = new Set([code]);
  const list = options.filter(o => o?.code && !seen.has(o.code) && seen.add(o.code)).slice(0, 40);
  if (!list.length) return null;
  const results = await COMPILE[lang](list.map(o => o.code));
  const good = results.indexOf(0);
  if (good >= 0) return list[good];
  let best = null, far = line;
  results.forEach((at, i) => { if (at > far) [best, far] = [list[i], at]; });
  return best && { ...best, more: true };
}

// ---------- ข้อเสนอสำหรับโค้ดที่เขียนผิดรูปแบบ ----------
const SMART = { "“": '"', "”": '"', "„": '"', "‘": "'", "’": "'", "（": "(", "）": ")", "，": ",", "；": ";", "：": ":", "\u00a0": " ", "\u200b": "", "\ufeff": "", "\u200c": "", "\u200d": "" };
const SMART_RE = new RegExp(`[${Object.keys(SMART).join("")}]`, "g");
const plain = code => code.replace(SMART_RE, c => SMART[c]);

function closeString(code, p) {
  const q = p.quote, name = q === "`" ? "backtick `" : `เครื่องหมาย ${q}`;
  const say = `ข้อความที่เปิดด้วย ${name} ยังไม่ได้ปิด คอมพิวเตอร์จึงคิดว่าโค้ดที่เหลือเป็นข้อความด้วย`;
  if (q.length > 1) return [{ code: `${code}\n${q}`, say }];
  const end = (code.indexOf("\n", p.at) + 1 || code.length + 1) - 1;
  const rest = code.slice(p.at + 1, end), tail = /[)\]}\s;:,]*$/.exec(rest).index;
  const options = [];
  if (tail === 0) {
    // หลังเครื่องหมายไม่มีข้อความเลย แปลว่าตัวนี้คือตัวปิด และที่หายไปคือตัวเปิด
    const start = code.lastIndexOf("\n", p.at - 1) + 1, before = code.slice(start, p.at);
    for (const m of [...before.matchAll(/[([{=,:+]\s*/g)].reverse()) {
      const at = start + m.index + m[0].length;
      if (at < p.at) options.push({ code: code.slice(0, at) + q + code.slice(at), say: `ข้อความนี้ลืม ${name} ตัวเปิดด้านหน้า` });
    }
  }
  for (let k = tail; k <= rest.length; k++) options.push({ code: code.slice(0, p.at + 1 + k) + q + code.slice(p.at + 1 + k), say });
  const other = q === '"' ? "'" : '"', wrong = rest.lastIndexOf(other);
  if (wrong >= 0) options.unshift({ code: code.slice(0, p.at + 1 + wrong) + q + code.slice(p.at + 2 + wrong), say: `ข้อความเปิดด้วย ${q} แต่ปิดด้วย ${other} ต้องใช้ตัวเดียวกัน` });
  return options;
}

function closeBracket(code, p, lang) {
  const want = PAIR[p.c], lines = code.split("\n"), first = lineOfIndex(code, p.at);
  const say = `เปิด \`${p.c}\` ไว้ที่บรรทัด ${first} แต่ไม่ได้ปิดด้วย \`${want}\``;
  const options = [];
  const opener = lines[first - 1], start = code.length ? code.lastIndexOf("\n", p.at - 1) + 1 : 0;
  const insert = (line, at) => { const t = lines[line - 1]; options.push({ code: setLine(code, line, t.slice(0, at) + want + t.slice(at)), say }); };
  const indent = indentOf(opener), bare = text => scan(text, lang).mask.trimEnd();
  const block = () => {
    // วางตัวปิดไว้บรรทัดใหม่ หลังบรรทัดสุดท้ายที่ย่อหน้าลึกกว่าบรรทัดที่เปิด
    let last = first;
    for (let l = first + 1; l <= lines.length; l++) {
      if (!lines[l - 1].trim()) continue;
      if (indentOf(lines[l - 1]).length <= indent.length) break;
      last = l;
    }
    const made = [...lines];
    made.splice(last, 0, indent + want + (p.c === "{" || !/;\s*$/m.test(code) ? "" : ";"));
    options.push({ code: made.join("\n"), say });
    options.push({ code: `${code.trimEnd()}\n${indent}${want}`, say });
  };
  const inline = () => {
    const body = bare(opener), from = p.at - start + 1;
    for (const m of body.slice(from).matchAll(/\s*[{:;,)\]]|$/g)) options.push(null), insert(first, from + m.index);
  };
  if (p.c !== "(" && !opener.slice(p.at - start + 1).trim()) block(), inline();
  else {
    if (p.before !== undefined) options.push({ code: code.slice(0, p.before) + want + code.slice(p.before), say });
    // ลองจากท้ายบรรทัดก่อน เพราะลืมตัวปิดตัวสุดท้ายบ่อยที่สุด
    const mark = options.length;
    inline();
    options.push(...options.splice(mark).filter(Boolean).reverse());
    const colon = options.findIndex(o => /[)\]}]\s*[:{]\s*$/.test(bare(o.code.split("\n")[first - 1])));
    if (colon > 0) options.unshift(options.splice(colon, 1)[0]);
    block();
  }
  return options.filter(Boolean);
}

function bracketOptions(code, p, lang) {
  if (!p) return [];
  if (p.kind === "string") return closeString(code, p);
  if (p.kind === "comment") return [{ code: `${code} */`, say: "คอมเมนต์ที่เปิดด้วย `/*` ยังไม่ได้ปิดด้วย `*/`" }];
  if (p.kind === "extra") {
    const opener = Object.keys(PAIR).find(k => PAIR[k] === p.c), start = code.lastIndexOf("\n", p.at - 1) + 1, before = code.slice(start, p.at);
    const say = `มี \`${p.c}\` แต่ไม่มี \`${opener}\` ที่คู่กัน อาจลืมตัวเปิด หรือมีตัวปิดเกินมา`, options = [];
    const doubled = /[)\]}]\s*;?\s*$/.test(before);
    const cut = { code: code.slice(0, p.at) + code.slice(p.at + 1), say: `มี \`${p.c}\` เกินมา ไม่มีตัวเปิดที่คู่กัน` };
    if (opener === "(") {
      // ชื่อคำสั่งติดกับข้อความ เช่น print"a") หรือชื่อที่รู้จักติดกับตัวแปร เช่น printname)
      const names = [...KNOWN.python, ...KNOWN.js, ...METHODS].filter(n => n.length > 2).sort((a, b) => b.length - a.length);
      const spots = [...before.matchAll(/(?<=[\p{L}\p{N}_])(?=[frb]?["'`])/gu)].map(m => m.index);
      for (const m of before.matchAll(WORD)) { const n = names.find(x => m[0].startsWith(x) && m[0] !== x); if (n) spots.push(m.index + n.length); else if (names.includes(m[0]) || /\b(def|function)\s+$/.test(before.slice(0, m.index))) spots.push(m.index + m[0].length); }
      for (const at of new Set(spots)) options.push({ code: code.slice(0, start + at) + "(" + code.slice(start + at), say: `ลืม \`(\` ตัวเปิด ที่คู่กับ \`)\` ในบรรทัดนี้` });
    }
    return doubled || /^\s*$/.test(before) ? [cut, ...options] : options.length ? options : [{ say }];
  }
  if (p.kind === "mismatch") {
    const want = PAIR[p.open.c];
    return [{ code: code.slice(0, p.at) + want + code.slice(p.at + 1), say: `เปิดด้วย \`${p.open.c}\` แต่ปิดด้วย \`${p.c}\` ต้องปิดด้วย \`${want}\`` },
      ...closeBracket(code, { ...p.open, before: p.at }, lang)];
  }
  return closeBracket(code, p, lang);
}

function spellingOptions(code, line, lang) {
  const kind = family(lang), options = [], mask = maskOf(code, lang).split("\n")[line - 1] ?? "";
  for (const [word] of mask.matchAll(WORD)) {
    const list = KEYWORDS[kind];
    if (list.includes(kind === "sql" ? word.toUpperCase() : word)) continue;
    // "form" ใกล้ทั้ง for และ from จึงเสนอทุกคำที่ใกล้เท่ากัน แล้วให้ตัวแปลภาษาเป็นคนเลือก
    const best = closest(word, list), gap = best && distance(word.toLowerCase(), best.toLowerCase());
    for (const near of best ? list.filter(k => distance(word.toLowerCase(), k.toLowerCase()) === gap) : []) options.push({ code: swapWord(code, line, word, near, lang), say: `\`${word}\` น่าจะสะกดผิด คำที่ถูกคือ \`${near}\`` });
  }
  return options;
}

function commaOptions(code, line, lang) {
  const { mask } = scan(code, lang), lines = code.split("\n"), masked = mask.split("\n");
  const text = lines[line - 1] ?? "", say = "ของสองชิ้นอยู่ติดกันโดยไม่มีอะไรคั่น อาจลืมจุลภาค `,` หรือเครื่องหมาย `+`";
  const options = [];
  for (const m of (masked[line - 1] ?? "").matchAll(/[\p{L}\p{N}_"'\])}](\s+)(?=[\p{L}\p{N}_"'[({])/gu)) {
    const at = m.index + 1;
    options.push({ code: setLine(code, line, text.slice(0, at) + "," + text.slice(at)), say });
  }
  const above = masked.slice(0, line - 1).findLastIndex(l => l.trim());
  for (const before of [above, line - 1]) {
    if (before < 0 || !/[^,;{([\s]\s*$/.test(masked[before] ?? "")) continue;
    const t = lines[before].trimEnd(), code_ = maskOf(lines[before], lang).trimEnd().length;
    options.push({ code: setLine(code, before + 1, t.slice(0, code_) + "," + t.slice(code_)), line: before + 1, say: `ท้ายบรรทัด ${before + 1} ลืมจุลภาค \`,\` คั่นก่อนขึ้นรายการต่อไป` });
  }
  return options;
}

function pythonSyntax(code, line, message) {
  const lines = code.split("\n"), options = [], text = lines[line - 1] ?? "";
  const mask = scan(code, "python").mask.split("\n");
  const change = (n, made, say, extra) => options.push({ code: setLine(code, n, made), say, line: n, ...extra });
  if (/expected an indented block/.test(message)) {
    const parent = Number(/on line (\d+)/.exec(message)?.[1]) || line - 1;
    change(line, `${indentOf(lines[parent - 1] ?? "")}    ${text.trimStart()}`, `บรรทัดนี้ต้องเยื้องเข้าไป 4 ช่อง เพราะเป็นส่วนที่อยู่ใน \`${(lines[parent - 1] ?? "").trim()}\``);
    if (!text.trim() || line > lines.length) options.push({ code: `${code.trimEnd()}\n${indentOf(lines[parent - 1] ?? "")}    pass`, say: "บล็อกนี้ยังว่าง ต้องมีอย่างน้อยหนึ่งคำสั่ง ใส่ `pass` ไว้ก่อนได้" });
  }
  if (/unexpected indent|unindent does not match|inconsistent use of tabs/.test(message)) {
    const levels = [...new Set(lines.slice(0, line - 1).filter(l => l.trim()).map(l => indentOf(l).replaceAll("\t", "    ").length))].reverse();
    const now = indentOf(text).replaceAll("\t", "    ").length;
    levels.sort((a, b) => Math.abs(a - now) - Math.abs(b - now));
    for (const n of levels) change(line, " ".repeat(n) + text.trimStart(), "บรรทัดนี้เยื้องไม่ตรงกับบรรทัดอื่นในบล็อกเดียวกัน คำสั่งในบล็อกเดียวกันต้องเริ่มตรงกัน");
    options.push({ code: code.replace(/^[ \t]+/gm, s => s.replaceAll("\t", "    ")), say: "ใช้ Tab ปนกับช่องว่าง ให้ใช้ช่องว่าง 4 ช่องอย่างเดียว" });
  }
  for (const n of [line, line - 1]) {
    const l = lines[n - 1], m = mask[n - 1];
    if (!l?.trim()) continue;
    const bare = m.trimEnd(), at = bare.length;
    if (/^\s*else\s+if\b/.test(m)) change(n, l.replace(/else\s+if/, "elif"), "Python ใช้ `elif` ไม่ใช่ `else if`");
    if (/^\s*(if|elif|else|for|while|def|class|try|except|finally|with|match|case|async)\b/.test(m)) {
      if (/\{\s*$/.test(bare)) change(n, l.slice(0, at - 1).trimEnd() + ":", "Python เปิดบล็อกด้วย `:` แล้วเยื้องเข้าไป ไม่ใช้ปีกกา");
      if (/;$/.test(bare)) change(n, l.slice(0, at - 1) + ":", "ท้ายบรรทัดนี้ต้องเป็น `:` ไม่ใช่ `;`");
      if (!bare.endsWith(":")) change(n, l.slice(0, at) + ":" + l.slice(at), "ท้ายบรรทัดนี้ลืมเครื่องหมาย `:`");
    }
    if (/^\s*(if|elif|while)\b/.test(m)) {
      const eq = /(?<![=!<>:])=(?!=)/.exec(m);
      if (eq) change(n, l.slice(0, eq.index) + "==" + l.slice(eq.index + 1), "`=` คือการให้ค่า ถ้าจะถามว่าเท่ากันไหมต้องใช้ `==`");
    }
    for (const [sign, word] of [["&&", "and"], ["||", "or"]]) if (m.includes(sign)) change(n, l.replaceAll(sign, word), `Python ใช้คำว่า \`${word}\` แทน \`${sign}\``);
    const not = /!(?!=)\s*/.exec(m);
    if (not) change(n, l.slice(0, not.index) + "not " + l.slice(not.index + not[0].length), "Python ใช้คำว่า `not` แทน `!`");
    const step = /^(\s*)([\w.[\]]+)(\+\+|--)\s*;?\s*$/.exec(m);
    if (step) change(n, `${step[1]}${step[2]} ${step[3][0]}= 1`, `Python ไม่มี \`${step[3]}\` ให้เขียน \`${step[2]} ${step[3][0]}= 1\``);
    const print = /^(\s*)print\s+(.+)$/.exec(l);
    if (print) change(n, `${print[1]}print(${print[2]})`, "`print` เป็นฟังก์ชัน ต้องมีวงเล็บครอบสิ่งที่จะพิมพ์");
    const declared = /^(\s*)(?:let|const|var|int|string)\s+(?=\w+\s*=)/.exec(l);
    if (declared) change(n, l.replace(/^(\s*)\w+\s+/, "$1"), "Python สร้างตัวแปรด้วยชื่อกับ `=` ได้เลย ไม่ต้องมีคำนำหน้า");
    if (/^\s*function\s/.test(m)) change(n, l.replace(/function\s+/, "def ").replace(/\s*\{\s*$/, ":"), "Python สร้างฟังก์ชันด้วย `def` และจบบรรทัดด้วย `:`");
    const hyphen = /^(\s*)([A-Za-z_]\w*(?:-[A-Za-z_]\w*)+)(\s*=(?!=))/.exec(l);
    if (hyphen) {
      const name = hyphen[2], good = name.replaceAll("-", "_");
      options.push({ code: code.replace(new RegExp(`(?<![\\w-])${escapeRe(name)}(?![\\w-])`, "g"), good), say: `ชื่อตัวแปรมีขีด \`-\` ไม่ได้ เพราะ Python คิดว่าเป็นการลบ ใช้ \`${good}\` แทน` });
    }
    const spaced = /^(\s*)([A-Za-z_]\w*)[ ]+([A-Za-z_]\w*)(\s*=(?!=).*)$/.exec(l);
    if (spaced && !KEYWORDS.python.includes(spaced[2]) && !closest(spaced[2], KEYWORDS.python)) change(n, `${spaced[1]}${spaced[2]}_${spaced[3]}${spaced[4]}`, "ชื่อตัวแปรเว้นวรรคไม่ได้ ใช้ขีดล่าง `_` เชื่อมแทน");
    const reserved = /^(\s*)(\w+)(\s*=(?!=))/.exec(m);
    if (reserved && KEYWORDS.python.includes(reserved[2])) {
      options.push({ code: code.split("\n").map((x, k) => swapWord(x, 1, reserved[2], reserved[2] + "_", "python") ?? x).join("\n"), say: `\`${reserved[2]}\` เป็นคำที่ Python จองไว้ ใช้เป็นชื่อตัวแปรไม่ได้` });
    }
    const digit = /^(\s*)(\d+)([A-Za-z_]\w*)(\s*=(?!=))/.exec(l);
    if (digit) options.push({ code: code.replace(new RegExp(`\\b${digit[2]}${digit[3]}\\b`, "g"), digit[3] + digit[2]), say: "ชื่อตัวแปรขึ้นต้นด้วยตัวเลขไม่ได้" });
    options.push(...spellingOptions(code, n, "python").map(o => ({ ...o, line: n })));
  }
  return options;
}

function jsSyntax(code, line, message, lang) {
  const lines = code.split("\n"), mask = maskOf(code, lang).split("\n"), options = [];
  const change = (n, made, say) => { if (made !== lines[n - 1]) options.push({ code: setLine(code, n, made), say, line: n }); };
  for (const n of [line, line - 1]) {
    const l = lines[n - 1], m = mask[n - 1];
    if (!l?.trim()) continue;
    if (/\belif\b/.test(m)) change(n, l.replace(/\belif\b/, "else if"), "JavaScript ใช้ `else if` ไม่ใช่ `elif`");
    const def = /^(\s*)def\s+(.+?):?\s*$/.exec(l);
    if (def) change(n, `${def[1]}function ${def[2]} {`, "JavaScript สร้างฟังก์ชันด้วย `function` และครอบเนื้อหาด้วย `{ }`");
    const bare = /\b(if|while|for)\s+([^({][^{]*?)\s*(\{|$)/.exec(l);
    if (bare && !/^\s*\(/.test(bare[2])) change(n, l.replace(bare[0], `${bare[1]} (${bare[2].replace(/:$/, "")}) {`.trimEnd()), `เงื่อนไขหลัง \`${bare[1]}\` ต้องมีวงเล็บ \`( )\` ครอบ`);
    const colon = /^(\s*(?:\}\s*)?(?:if|for|while|else|function)\b.*):\s*$/.exec(l);
    if (colon) change(n, `${colon[1]} {`, "JavaScript เปิดบล็อกด้วย `{` ไม่ใช่ `:`");
    const loop = /\bfor\s*\(([^;()]*),([^;()]*),([^;()]*)\)/.exec(m);
    if (loop) change(n, l.replace(/(\bfor\s*\([^,]*),([^,]*),/, "$1;$2;"), "สามส่วนใน `for ( )` คั่นด้วย `;` ไม่ใช่ `,`");
    if (/\b(and|or|not)\b/.test(m)) {
      let made = l;
      for (const [word, sign] of [["and", "&&"], ["or", "||"], ["not ", "!"]]) made = made.replace(new RegExp(`\\b${word}${word.endsWith(" ") ? "" : "\\b"}`, "g"), sign);
      change(n, made, "JavaScript ใช้ `&&` แทน and, `||` แทน or และ `!` แทน not");
    }
    if (/^\s*#/.test(l)) change(n, l.replace("#", "//"), "คอมเมนต์ของ JavaScript ขึ้นต้นด้วย `//` ไม่ใช่ `#`");
    const field = /^(\s*[\w$]+)\s*=\s*(.+?,?)\s*$/.exec(l);
    if (field) change(n, `${field[1]}: ${field[2]}`, "ใน object ใช้ `:` คั่นระหว่างชื่อกับค่า ไม่ใช่ `=`");
    const semi = /^(\s*[\w$"']+\s*:.+);\s*$/.exec(l);
    if (semi) change(n, `${semi[1]},`, "ใน object คั่นแต่ละบรรทัดด้วย `,` ไม่ใช่ `;`");
    const hyphen = /\b(?:let|const|var)\s+([A-Za-z_$][\w$]*(?:-[A-Za-z_$][\w$]*)+)\s*=/.exec(l);
    if (hyphen) {
      const good = hyphen[1].replace(/-(\w)/g, (a, c) => c.toUpperCase());
      options.push({ code: code.replace(new RegExp(`(?<![\\w$-])${escapeRe(hyphen[1])}(?![\\w$-])`, "g"), good), say: `ชื่อตัวแปรมีขีด \`-\` ไม่ได้ เพราะแปลว่าลบ ใช้ \`${good}\` แทน` });
    }
    const spaced = /\b(let|const|var)\s+([\w$]+)[ ]+([\w$]+)(\s*=)/.exec(l);
    if (spaced && spaced[3] !== "of" && spaced[3] !== "in") change(n, l.replace(spaced[0], `${spaced[1]} ${spaced[2]}${spaced[3][0].toUpperCase()}${spaced[3].slice(1)}${spaced[4]}`), "ชื่อตัวแปรเว้นวรรคไม่ได้ ให้เขียนติดกัน");
    options.push(...spellingOptions(code, n, lang).map(o => ({ ...o, line: n })));
  }
  const again = /'([\w$]+)' has already been declared|redeclaration of \w+ ([\w$]+)/.exec(message);
  const twice = again?.[1] ?? again?.[2];
  if (twice) {
    const spots = mask.flatMap((l, i) => new RegExp(`\\b(let|const|var)\\s+${escapeRe(twice)}\\b`).test(l) ? [i + 1] : []);
    if (spots.length > 1) {
      const n = spots.at(-1), first = setLine(code, spots[0], lines[spots[0] - 1].replace(/\bconst\b/, "let"));
      options.push({ code: setLine(first, n, lines[n - 1].replace(/\b(let|const|var)\s+/, "")), line: n, say: `\`${twice}\` ประกาศไปแล้วที่บรรทัด ${spots[0]} ครั้งต่อไปให้ใช้ชื่อเฉย ๆ ไม่ต้องมี let หรือ const` });
    }
  }
  if (/await is only valid|await.*(async|module)/i.test(message)) {
    // เติม async ให้ฟังก์ชันที่ครอบ await อยู่
    for (let n = line; n >= 1; n--) {
      const l = lines[n - 1];
      const at = /\bfunction\b|\([^()]*\)\s*=>|\b[\w$]+\s*=>/.exec(mask[n - 1]);
      if (at && !/\basync\b/.test(mask[n - 1])) { change(n, l.slice(0, at.index) + "async " + l.slice(at.index), "ใช้ `await` ได้เฉพาะในฟังก์ชันที่มี `async` นำหน้า"); break; }
    }
  }
  return options;
}

// ---------- คำอธิบาย error ตอนรัน ----------
const importLine = (code, text) => `${text}\n${code}`;

function unknownName(code, line, word, lang, message = "") {
  const kind = family(lang), mask = maskOf(code, lang);
  const text = (code.split("\n")[line - 1] ?? "").trim();
  if (word in FROM_OTHER[kind]) {
    const good = FROM_OTHER[kind][word];
    if (word === "len") return { say: "`len()` เป็นของ Python ใน JavaScript ใช้ `.length` ต่อท้าย เช่น `items.length`" };
    if (word === "console") return { say: "`console.log` เป็นของ JavaScript ใน Python ใช้ `print()`", fix: code.replace(/console\.log\(/g, "print(") };
    return { say: `${kind === "js" ? "JavaScript" : "Python"} ใช้ \`${good || "ชื่อเฉย ๆ"}\` ไม่ใช่ \`${word}\``, fix: good && swapWord(code, line, word, good, lang) };
  }
  if (kind === "python" && PY_MODULES.includes(word)) return { say: `ใช้ \`${word}\` แต่ยังไม่ได้ import ใส่ไว้บรรทัดแรกของไฟล์`, fix: importLine(code, `import ${word}`) };
  if (kind === "js" && /^use(State|Effect|Ref|Memo|Context|Reducer|Callback)$/.test(word)) {
    const had = /import\s*\{([^}]*)\}\s*from\s*["']react["']/.exec(code);
    return { say: `ใช้ \`${word}\` แต่ยังไม่ได้ import มาจาก react`, fix: had ? code.replace(had[0], had[0].replace(had[1], `${had[1].trimEnd().replace(/,$/, "")}, ${word} `)) : importLine(code, `import { ${word} } from "react";`) };
  }
  const later = mask.split("\n").findIndex((l, i) => i >= line && new RegExp(`^\\s*(?:(?:const|let|var|def|class|function|async function)\\s+)?${escapeRe(word)}\\s*(?:=(?!=)|\\()`).test(l));
  if (later >= 0 && kind === "python") return { say: `\`${word}\` ถูกสร้างที่บรรทัด ${later + 1} ซึ่งอยู่ **หลัง** บรรทัดที่ใช้ คอมพิวเตอร์อ่านจากบนลงล่าง ต้องย้ายขึ้นไปสร้างก่อน` };
  // Python เดาจากคำสั่งในตัวทุกคำ บางคำผู้เรียนไม่รู้จัก จึงเชื่อเฉพาะคำที่อยู่ในโค้ดหรือที่ใช้กันบ่อย
  const likely = [...wordsIn(code, lang).filter(w => w !== word), ...KNOWN[kind]], hinted = /Did you mean: '([^']+)'/.exec(message)?.[1];
  const near = likely.includes(hinted) ? hinted : closest(word, likely);
  if (near && near !== word) return { say: `ไม่มีชื่อ \`${word}\` น่าจะตั้งใจพิมพ์ \`${near}\`${near.toLowerCase() === word.toLowerCase() ? " (ตัวพิมพ์เล็กกับใหญ่ถือเป็นคนละชื่อ)" : ""}`, fix: swapWord(code, line, word, near, lang) };
  const alone = new RegExp(`\\(\\s*${escapeRe(word)}\\s*\\)|=\\s*${escapeRe(word)}\\s*;?$`).test(text);
  return { say: `ยังไม่เคยสร้างชื่อ \`${word}\` ต้องให้ค่าก่อนใช้ ${alone ? `ถ้าตั้งใจให้เป็นข้อความ ต้องใส่เครื่องหมายคำพูดครอบเป็น \`"${word}"\`` : "เช็กว่าลืมสร้าง หรือสร้างไว้ข้างในฟังก์ชันอื่นหรือเปล่า"}` };
}

// ตัวแปรจาก input() เป็นข้อความเสมอ คือสาเหตุอันดับหนึ่งของ error ชนิดข้อมูล
function inputAsNumber(code, line) {
  const lines = code.split("\n"), names = (scan(code, "python").mask.split("\n")[line - 1] ?? "").match(WORD) ?? [];
  let made = code;
  const found = [];
  lines.forEach((l, i) => {
    const m = /^(\s*([A-Za-z_]\w*)\s*=\s*)(input\(.*\))\s*$/.exec(l);
    if (m && names.includes(m[2])) { made = setLine(made, i + 1, `${m[1]}int(${m[3]})`); found.push([m[2], i + 1]); }
  });
  return found.length ? { say: `\`input()\` ให้ค่ามาเป็น **ข้อความ** เสมอ แม้จะพิมพ์ตัวเลข \`${found[0][0]}\` จึงเอาไปคำนวณไม่ได้ ต้องครอบด้วย \`int()\` ที่บรรทัด ${found[0][1]}`, fix: made } : null;
}

function pythonRuntime(code, line, name, message) {
  const text = (code.split("\n")[line - 1] ?? ""), mask = scan(code, "python").mask;
  let m;
  if (name === "NameError" && (m = /name '([^']+)'/.exec(message))) return unknownName(code, line, m[1], "python", message);
  if (name === "UnboundLocalError" && (m = /variable '([^']+)'/.exec(message))) return { say: `ในฟังก์ชันนี้มีการให้ค่า \`${m[1]}\` Python จึงถือว่าเป็นตัวแปรของฟังก์ชัน แต่ถูกใช้ก่อนให้ค่า วิธีที่ดีคือส่ง \`${m[1]}\` เข้ามาเป็นพารามิเตอร์ แล้ว return ค่าใหม่ออกไป` };
  if (name === "TypeError") {
    if (/concatenate str|unsupported operand|not supported between|must be str|can't multiply/.test(message)) {
      const [, a, b] = /'(\w+)' and '(\w+)'/.exec(message) ?? /str \(not "(\w+)"\) to (str)/.exec(message) ?? [];
      const number = /(?<!["'\w])\d+(?!["'\w])/.test(mask.split("\n")[line - 1]) || !/["']/.test(text);
      const typed = number && [a, b].includes("str") && inputAsNumber(code, line);
      if (typed) return typed;
      if ([a, b].includes("NoneType")) return { say: "มีค่าหนึ่งเป็น `None` มักเกิดจากฟังก์ชันที่ลืม `return` เช็กว่าฟังก์ชันที่เรียกส่งค่ากลับมาจริง" };
      if (/["']/.test(text) && /\+/.test(text)) return { say: "เอาข้อความไปต่อกับตัวเลขตรง ๆ ไม่ได้ ใช้ f-string แทน เช่น `f\"อายุ {age} ปี\"` หรือครอบตัวเลขด้วย `str()`" };
      return { say: `เอา \`${a}\` กับ \`${b}\` มาคำนวณหรือเทียบกันไม่ได้ แปลงให้เป็นชนิดเดียวกันก่อนด้วย \`int()\`, \`float()\` หรือ \`str()\`` };
    }
    if ((m = /'(\w+)' object is not callable/.exec(message))) {
      const called = [...(mask.split("\n")[line - 1] ?? "").matchAll(/([A-Za-z_]\w*)\s*\(/g)].map(x => x[1]);
      const at = mask.split("\n").findIndex(l => called.some(c => new RegExp(`^\\s*${c}\\s*=(?!=)`).test(l)));
      if (at >= 0) { const word = /^\s*(\w+)/.exec(mask.split("\n")[at])[1]; return { say: `บรรทัด ${at + 1} ตั้งชื่อตัวแปรว่า \`${word}\` ทับคำสั่งเดิม พอเรียก \`${word}()\` จึงใช้ไม่ได้ ให้เปลี่ยนชื่อตัวแปรนั้น` }; }
      return { say: `มีวงเล็บ \`( )\` ต่อท้ายของที่ไม่ใช่ฟังก์ชัน (เป็น \`${m[1]}\`) ถ้าจะหยิบของข้างในใช้ \`[ ]\` ถ้าจะคูณต้องใส่ \`*\`` };
    }
    if ((m = /(\S+)\(\) missing (\d+) required positional arguments?: (.+)/.exec(message))) return { say: `เรียก \`${m[1]}\` แต่ส่งค่าไม่ครบ ยังขาด ${m[2]} ค่า: ${m[3].replaceAll("'", "`").replaceAll(" and ", " และ ")}` };
    if ((m = /(\S+)\(\) takes (?:from )?(\d+).*?positional arguments? but (\d+) (?:was|were) given/.exec(message))) {
      const inClass = /^class /m.test(code);
      return { say: `\`${m[1]}\` รับได้ ${m[2]} ค่า แต่ส่งไป ${m[3]} ค่า${inClass && Number(m[3]) === Number(m[2]) + 1 ? " ถ้าเป็นเมธอดใน class อาจลืมใส่ `self` เป็นพารามิเตอร์ตัวแรก" : ""}` };
    }
    if (/'int' object is not iterable/.test(message)) {
      const made = text.replace(/\bin\s+([^:]+):/, "in range($1):");
      return { say: "`for` ต้องวนกับของที่มีหลายชิ้น ถ้าจะวนตามจำนวนครั้งต้องใช้ `range()`", fix: made !== text && !/range/.test(text) ? setLine(code, line, made) : null };
    }
    if (/'NoneType' object/.test(message)) return noneSay(code);
    if (/indices must be integers/.test(message)) return { say: "กำลังหยิบของจาก list หรือข้อความด้วยชื่อ แต่ต้องใช้ **ตัวเลขตำแหน่ง** ถ้าเป็น list ของ dict ให้หยิบทีละตัวก่อน เช่น `items[0][\"name\"]`" };
    if (/unhashable type/.test(message)) return { say: "ใช้ list หรือ dict เป็น key ของ dict หรือใส่ใน set ไม่ได้ เปลี่ยนเป็น tuple หรือข้อความแทน" };
    if (/object is not subscriptable/.test(message)) return { say: "ของชิ้นนี้หยิบข้างในด้วย `[ ]` ไม่ได้ เช็กว่าตัวแปรเป็น list หรือ dict จริงด้วย `print(type(ตัวแปร))`" };
  }
  if (name === "ValueError") {
    if ((m = /invalid literal for int\(\) with base 10: (.+)/.exec(message))) {
      const value = m[1].slice(1, -1);
      return { say: value.trim() === "" ? "กำลังแปลงข้อความว่างเป็นตัวเลข อาจไม่ได้ใส่ค่าในช่อง input หรือกด Enter เปล่า" : /^-?\d+\.\d+$/.test(value) ? `\`${value}\` มีจุดทศนิยม ใช้ \`float()\` แทน \`int()\`` : `แปลง \`${value}\` เป็นตัวเลขไม่ได้ ถ้าผู้ใช้อาจพิมพ์ผิด ให้ดักด้วย \`try\` / \`except ValueError\`` };
    }
    if (/could not convert string to float/.test(message)) return { say: "ข้อความนี้ไม่ใช่ตัวเลข เช็กว่ามีจุลภาคหรือหน่วยปนอยู่ไหม เช่น `1,000` ต้องลบ `,` ออกก่อน" };
    if (/too many values to unpack|not enough values to unpack/.test(message)) return { say: "จำนวนชื่อทางซ้ายของ `=` ไม่เท่ากับจำนวนค่าทางขวา ลอง print ค่าทางขวาดูว่ามีกี่ชิ้น" };
    if (/not in list/.test(message)) return { say: "หาของชิ้นนี้ใน list ไม่เจอ เช็กด้วย `in` ก่อน" };
  }
  if (name === "IndexError") return { say: "ขอตำแหน่งที่ไม่มีอยู่ ตำแหน่งเริ่มจาก 0 ถ้ามี 3 ชิ้น ตำแหน่งสุดท้ายคือ 2 ตัวสุดท้ายหยิบได้ด้วย `[-1]`" };
  if (name === "KeyError") {
    const key = /^'(.+)'$/.exec(message.trim())?.[1];
    const near = key && closest(key, [...code.matchAll(/["']([^"'\n]{1,40})["']/g)].map(x => x[1]).filter(k => k !== key));
    if (near) return { say: `ไม่มี key ชื่อ \`${key}\` ใน dict นี้ มีชื่อที่คล้ายกันคือ \`${near}\``, fix: setLine(code, line, text.replace(new RegExp(`(["'])${escapeRe(key)}\\1`), `$1${near}$1`)) };
    return { say: `ไม่มี key นี้ใน dict ใช้ \`.get(ชื่อ, ค่าเผื่อไม่มี)\` หรือเช็กด้วย \`in\` ก่อน` };
  }
  if (name === "AttributeError") {
    if (/'NoneType' object/.test(message)) return noneSay(code);
    if ((m = /'(\w+)' object has no attribute '(\w+)'/.exec(message))) {
      const [, type, word] = m, near = /Did you mean: '([^']+)'/.exec(message)?.[1] ?? METHOD_FROM_OTHER.python[word];
      if (word === "length" || word === "size") return { say: `Python นับจำนวนด้วย \`len(ตัวแปร)\` ไม่มี \`.${word}\`` };
      if (near && !(type !== "list" && near === "append")) return { say: `\`${type}\` ไม่มีคำสั่ง \`.${word}\` น่าจะตั้งใจใช้ \`.${near}\``, fix: swapWord(code, line, word, near, "python") };
      return { say: `ของชนิด \`${type}\` ไม่มีคำสั่งหรือข้อมูลชื่อ \`${word}\` เช็กการสะกด และเช็กว่าตัวแปรเป็นชนิดที่คิดไว้ด้วย \`print(type(ตัวแปร))\`` };
    }
    if ((m = /module '(\w+)' has no attribute '(\w+)'/.exec(message))) {
      const near = /Did you mean: '([^']+)'/.exec(message)?.[1];
      return { say: `โมดูล \`${m[1]}\` ไม่มี \`${m[2]}\`${near ? ` น่าจะเป็น \`${near}\`` : " เช็กการสะกด"}`, fix: near && swapWord(code, line, m[2], near, "python") };
    }
  }
  if (name === "ModuleNotFoundError" && (m = /No module named '([^']+)'/.exec(message))) {
    const near = closest(m[1], PY_MODULES);
    return near ? { say: `ไม่มีโมดูล \`${m[1]}\` น่าจะตั้งใจพิมพ์ \`${near}\``, fix: code.replace(wholeWord(m[1]), near) }
      : { say: `ไม่มีโมดูล \`${m[1]}\` ในหน้านี้ ถ้าเป็นไลบรารีที่ต้องติดตั้ง ให้ลงบนเครื่องจริงด้วย \`pip install ${m[1]}\`` };
  }
  if (name === "EOFError") return { say: "โค้ดเรียก `input()` แต่ไม่มีค่าให้อ่านแล้ว ใส่ค่าในช่อง \"ค่าสำหรับ input()\" ใต้โค้ด บรรทัดละค่า ให้ครบทุกครั้งที่ถาม" };
  if (name === "FileNotFoundError") return { say: "หาไฟล์นี้ไม่เจอ ในหน้านี้ทุกครั้งที่รันจะเริ่มจากโฟลเดอร์ว่าง ต้องให้โค้ดสร้างไฟล์ก่อนแล้วค่อยเปิดอ่าน" };
  if (name === "RecursionError") return { say: "ฟังก์ชันเรียกตัวเองไม่หยุด ต้องมีเงื่อนไขหยุดที่ `return` โดยไม่เรียกตัวเอง และทุกครั้งที่เรียกต้องเข้าใกล้เงื่อนไขนั้น" };
  if (name === "ZeroDivisionError") return { say: "กำลังหารด้วย 0 เช็กก่อนหารด้วย `if` ว่าตัวหารไม่ใช่ 0 กรณีที่เจอบ่อยคือหาค่าเฉลี่ยของ list ว่าง" };
  return null;
}
function noneSay(code) {
  const at = scan(code, "python").mask.split("\n").findIndex(l => /=\s*[\w.]+\.(sort|append|reverse|extend|insert|remove)\(/.test(l));
  if (at >= 0) return { say: `บรรทัด ${at + 1} เอาผลของ \`.${/\.(sort|append|reverse|extend|insert|remove)\(/.exec(code.split("\n")[at])[1]}()\` มาเก็บ แต่คำสั่งนี้แก้ list ตัวเดิมแล้วคืน \`None\` ให้เรียกเฉย ๆ โดยไม่ต้องมี \`=\`` };
  return { say: "ค่านี้เป็น `None` คือไม่มีอะไรอยู่ มักเกิดจากฟังก์ชันที่ลืม `return` หรือค้นหาแล้วไม่เจอ" };
}

function jsRuntime(code, line, name, message, lang) {
  const text = code.split("\n")[line - 1] ?? "";
  let m;
  if ((m = /^(?:Uncaught )?(?:ReferenceError: )?([\w$\u0E00-\u0E7F]+) is not defined|Can't find variable: ([\w$]+)/.exec(message))) {
    const word = m[1] ?? m[2];
    return unknownName(code, line || findLine(code, word, lang), word, lang);
  }
  if (/before initialization/.test(message)) return { say: "ใช้ตัวแปรก่อนบรรทัดที่ประกาศมัน ย้ายบรรทัดที่มี `let` หรือ `const` ขึ้นไปไว้ก่อน" };
  if (/Assignment to constant|read.?only/i.test(message)) {
    const word = /([\w$]+)\s*(?:[+\-*/%]|\*\*|\?\?|\|\||&&)?=(?!=)|([\w$]+)(?:\+\+|--)|(?:\+\+|--)([\w$]+)/.exec(text)?.slice(1).find(Boolean);
    const old = word && new RegExp(`\\bconst(\\s+${escapeRe(word)}\\b)`);
    if (old?.test(code)) return { say: `\`${word}\` ประกาศด้วย \`const\` จึงเปลี่ยนค่าไม่ได้ ถ้าต้องเปลี่ยนให้ประกาศด้วย \`let\``, fix: code.replace(old, "let$1") };
    return { say: "ค่านี้ประกาศด้วย `const` หรือถูกล็อกไว้ จึงเปลี่ยนไม่ได้ ถ้าต้องเปลี่ยนให้ใช้ `let`" };
  }
  if ((m = /([\w$.[\]]+) is not a function/.exec(message))) {
    const word = m[1].split(".").at(-1), dotted = m[1].includes(".") || text.includes(`.${word}`);
    const foreign = Object.hasOwn(METHOD_FROM_OTHER.js, word), near = foreign ? METHOD_FROM_OTHER.js[word] : closest(word, dotted ? METHODS : wordsIn(code, lang));
    if (near === "length") return { say: "JavaScript นับจำนวนด้วย `.length` ไม่มีวงเล็บ" };
    if (dotted && word === "length") return { say: "`.length` เป็นข้อมูล ไม่ใช่คำสั่ง ไม่ต้องมีวงเล็บต่อท้าย", fix: setLine(code, line, text.replace(/\.length\(\)/g, ".length")) };
    if (near && (foreign || !METHODS.includes(word))) return { say: `ไม่มีคำสั่งชื่อ \`${word}\` น่าจะตั้งใจใช้ \`${near}\``, fix: swapWord(code, line || findLine(code, word, lang), word, near, lang) };
    return { say: `\`${m[1]}\` ไม่ใช่ฟังก์ชัน เช็กชนิดของสิ่งที่อยู่หน้าจุดด้วย \`console.log()\` เช่น ใช้ \`.map\` ได้เฉพาะกับ array` };
  }
  if ((m = /(?:of|is) (undefined|null)(?: \((?:reading|setting) '([^']+)'\))?|(undefined|null) is not an object/.exec(message))) {
    const what = m[2] && new RegExp(`([\\w$.)\\]("'#-]+?)\\??\\.${escapeRe(m[2])}\\b`).exec(text)?.[1];
    const id = /getElementById\(\s*["']([^"']+)["']|querySelector\(\s*["']#([^"' ]+)["']/.exec(code);
    if (lang === "html") {
      const missing = missingId(code);
      if (missing) return missing;
    }
    return { say: `${what ? `\`${what}\`` : "ค่าที่อยู่หน้าจุด"} เป็น \`${m[1] ?? m[3]}\` คือยังไม่มีค่า จึงหยิบ ${m[2] ? `\`.${m[2]}\`` : "ของข้างใน"} ไม่ได้ ${id && lang === "html" ? "เช็กว่า id ตรงกับใน HTML และ script อยู่หลังแท็กนั้น" : "ลอง `console.log()` ดูก่อนใช้ หรือใช้ `?.` ถ้าไม่มีก็ได้"}` };
  }
  if (/is not iterable/.test(message)) return { say: "ค่านี้วนด้วย `for...of` หรือกระจายด้วย `...` ไม่ได้ เพราะไม่ใช่ array ถ้าเป็น object ให้ใช้ `Object.entries()`" };
  if (/call stack|recursion/i.test(message)) return { say: "ฟังก์ชันเรียกตัวเองไม่หยุด ต้องมีเงื่อนไขที่ `return` โดยไม่เรียกตัวเอง" };
  if (/JSON/.test(message)) return { say: "ข้อความนี้ไม่ใช่ JSON ที่ถูกต้อง ชื่อและข้อความต้องอยู่ใน `\" \"` และห้ามมีจุลภาคตัวสุดท้ายเกินมา" };
  if (/Objects are not valid as a React child/.test(message)) return { say: "กำลังแสดง object ทั้งก้อนในหน้าเว็บ ต้องเลือกข้อมูลข้างใน เช่น `{user.name}` ถ้าเป็น array ใช้ `.map()`" };
  if (/Too many re-renders/.test(message)) return { say: "เปลี่ยน state ระหว่างวาดหน้าจอ จึงวาดซ้ำไม่จบ มักเกิดจาก `onClick={setCount(1)}` ต้องเป็น `onClick={() => setCount(1)}`" };
  if (/change in the order of Hooks|Rendered (more|fewer) hooks|Invalid hook call/.test(message)) return { say: "hook เช่น `useState` ต้องเรียกบนสุดของคอมโพเนนต์เสมอ ห้ามอยู่ใน `if` ลูป หรือฟังก์ชันอื่น" };
  if (/doesn't provide|does not provide an export named '([^']+)'/.test(message)) return { say: "ไฟล์ที่ import มาไม่ได้ export ชื่อนี้ไว้ เช็กการสะกด และเช็กว่าใช้ `{ }` ถูกแบบ" };
  if (/ERR_MODULE|Cannot find module/.test(message)) return { say: "หาไฟล์ที่ import ไม่เจอ ที่อยู่ต้องขึ้นต้นด้วย `./` และลงท้ายด้วย `.js`" };
  return null;
}
function missingId(code) {
  const ids = [...code.matchAll(/\bid\s*=\s*["']?([\w-]+)/g)].map(m => m[1]);
  for (const m of code.matchAll(/getElementById\(\s*["']([^"']+)["']|querySelector\(\s*["']#([\w-]+)["']/g)) {
    const id = m[1] ?? m[2];
    if (ids.includes(id)) continue;
    const near = closest(id, ids), line = lineOfIndex(code, m.index);
    return { line, say: id.startsWith("#") ? "`getElementById` ใส่ชื่อ id เฉย ๆ ไม่ต้องมี `#`" : `ในหน้านี้ไม่มีแท็กที่ \`id="${id}"\`${near ? ` มีแต่ \`${near}\`` : ""} จึงได้ค่า null`,
      fix: id.startsWith("#") ? code.replace(m[0], m[0].replace("#", "")) : near && code.slice(0, m.index) + m[0].replace(id, near) + code.slice(m.index + m[0].length) };
  }
  return null;
}

function typeError(code, line, error, lang) {
  const near = /Did you mean (?:the instance member |to write )?'([^']+)'\?/.exec(error)?.[1];
  const wrong = /(?:Cannot find name|Property|property) '([^']+)'/.exec(error)?.[1];
  if (near && wrong) return { say: `ไม่มีชื่อ \`${wrong}\` น่าจะตั้งใจพิมพ์ \`${near}\``, fix: swapWord(code, line, wrong, near, lang) };
  if (/TS2304|TS2552|TS2584/.test(error) && wrong) return unknownName(code, line, wrong, lang);
  if (/TS2339/.test(error) && wrong) {
    const other = closest(wrong, wordsIn(code, lang).filter(w => w !== wrong));
    if (other) return { say: `ไม่มีข้อมูลชื่อ \`${wrong}\` น่าจะตั้งใจพิมพ์ \`${other}\``, fix: swapWord(code, line, wrong, other, lang) };
  }
  if (/TS2657/.test(error)) return { say: "คอมโพเนนต์ต้องคืนแท็กชั้นนอกสุดแค่อันเดียว ครอบทั้งหมดด้วย `<>` กับ `</>`" };
  const tag = /JSX element '([^']+)' has no corresponding closing tag/.exec(error)?.[1];
  if (tag) {
    const at = VOID.includes(tag);
    return { say: at ? `ใน JSX แท็ก \`<${tag}>\` ต้องปิดตัวเองเป็น \`<${tag} />\`` : `เปิด \`<${tag}>\` ไว้แต่ไม่มี \`</${tag}>\``,
      fix: at ? code.replace(new RegExp(`<${tag}\\b((?:[^>]|=>)*?)\\s*(?<![/=])>`, "g"), `<${tag}$1 />`) : null };
  }
  const closing = /Expected corresponding JSX closing tag for '([^']+)'/.exec(error)?.[1];
  if (closing) return { say: `แท็กปิดไม่ตรงกับแท็กเปิด ตรงนี้ต้องเป็น \`</${closing}>\` ก่อน แท็กที่เปิดทีหลังต้องปิดก่อน`, fix: setLine(code, line, (code.split("\n")[line - 1] ?? "").replace(/<\/[\w.]*>/, `</${closing}>`)) };
  const [, from, to] = /Type '(.+?)' is not assignable to type '(.+?)'/.exec(error) ?? /Argument of type '(.+?)' is not assignable to parameter of type '(.+?)'/.exec(error) ?? [];
  if (from) return { say: `ตรงนี้ต้องการชนิด \`${to}\` แต่ได้ \`${from}\` แก้ค่าให้ตรง หรือถ้าตั้งใจให้รับได้ทั้งคู่ ให้แก้ชนิดที่ประกาศไว้` };
  return null;
}

function sqlTrouble(code, message) {
  const options = [], mask = scan(code, "sql").mask;
  const near = /near "([^"]+)"/.exec(message)?.[1];
  const nearLine = word => { const at = mask.toLowerCase().search(wholeWord(word.toLowerCase(), "u")); return at < 0 ? 1 : lineOfIndex(code, at); };
  let m;
  if ((m = /no such (table|column|function): (\S+)/.exec(message))) {
    const [, kind, full] = m, word = full.split(".").at(-1), line = nearLine(word);
    const list = [...(kind === "function" ? KEYWORDS.sql : KNOWN.sql), ...wordsIn(code, "sql").filter(w => w.toLowerCase() !== word.toLowerCase() && !KEYWORDS.sql.includes(w.toUpperCase()))];
    const good = closest(word, list), what = { table: "ตาราง", column: "คอลัมน์", function: "คำสั่ง" }[kind];
    if (good) options.push({ code: swapWord(code, line, word, good, "sql"), say: `ไม่มี${what}ชื่อ \`${word}\` น่าจะเป็น \`${good}\`` });
    if (kind === "column") options.push({ code: swapWord(code, line, word, `'${word}'`, "sql"), say: `SQL คิดว่า \`${word}\` เป็นชื่อคอลัมน์ ถ้าเป็นข้อความต้องใส่ \`'...'\` ครอบ` });
    return { line, options, say: `ไม่มี${what}ชื่อ \`${word}\` ${kind === "table" ? "ตารางที่มีคือ customers, products, orders, order_items, employees" : "กดดูตารางของร้านด้านบนว่าชื่อจริงเขียนอย่างไร"}` };
  }
  if ((m = /ambiguous column name: (\S+)/.exec(message))) return { line: nearLine(m[1]), options, say: `\`${m[1]}\` มีอยู่ในหลายตาราง ต้องบอกว่าของตารางไหน เช่น \`customers.${m[1]}\`` };
  if (/misuse of aggregate/.test(message)) return { line: nearLine("where"), options, say: "ใช้ `COUNT`, `SUM`, `AVG` ใน `WHERE` ไม่ได้ เพราะ WHERE ทำงานก่อนรวมกลุ่ม ให้ย้ายไปไว้ใน `HAVING` หลัง `GROUP BY`" };
  if (/syntax error|incomplete input|unrecognized token/.test(message)) {
    mask.split("\n").forEach((_, i) => options.push(...spellingOptions(code, i + 1, "sql").map(o => ({ ...o, line: i + 1 }))));
    const cut = (re, put, say) => { for (const x of mask.matchAll(re)) options.push({ code: code.slice(0, x.index) + put(x) + code.slice(x.index + x[0].length), line: lineOfIndex(code, x.index), say }); };
    cut(/,(\s*)(?=FROM\b)/gi, x => x[1], "มีจุลภาคเกินมาก่อน `FROM` คอลัมน์ตัวสุดท้ายไม่ต้องมี `,`");
    cut(/\b(ORDER|GROUP)(?=\s+(?!BY\b))/gi, x => `${x[0]} BY`, "ต้องเขียน `ORDER BY` หรือ `GROUP BY` ให้ครบสองคำ");
    cut(/==/g, () => "=", "SQL ใช้ `=` ตัวเดียว");
    cut(/&&/g, () => "AND", "SQL ใช้คำว่า `AND`");
    cut(/(?<=[\w')])(\s+)(?=[A-Za-z_]\w*)/g, x => `,${x[1]}`, "ระหว่างคอลัมน์ต้องมีจุลภาค `,` คั่น");
    const order = [...mask.matchAll(/\b(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT)\b/gi)].map(x => x[0].toUpperCase());
    const right = ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "ORDER BY", "LIMIT"];
    const swapped = order.length === new Set(order).size && order.find((w, i) => i && right.indexOf(w) < right.indexOf(order[i - 1]));
    return { line: near ? nearLine(near) : lineOfIndex(code, code.trimEnd().length), options,
      say: swapped ? `ลำดับคำสั่งสลับกัน \`${swapped}\` ต้องมาก่อน ลำดับที่ถูกคือ ${right.map(r => `\`${r}\``).join(" → ")}` : `เขียนผิดรูปแบบ${near ? `ใกล้ ๆ \`${near}\` มักผิดที่คำก่อนหน้ามัน` : " คำสั่งยังไม่จบ"} เช็กจุลภาค วงเล็บ และเครื่องหมายคำพูด` };
  }
  return null;
}

const GIT_SAYS = [
  [/not a git repository/, "โฟลเดอร์นี้ยังไม่ได้เริ่มใช้ Git ต้องสั่ง `git init` ก่อน หรือ `cd` เข้าไปในโฟลเดอร์โปรเจกต์"],
  [/unmerged files|unresolved conflict/, "ยังแก้ conflict ไม่เสร็จ เปิดไฟล์ที่ชนกัน ลบเส้น `<<<<<<<` `=======` `>>>>>>>` ให้เหลือแบบที่ต้องการ แล้ว `git add` ก่อน commit"],
  [/CONFLICT/, "สองฝั่งแก้ที่เดียวกัน Git เลือกให้ไม่ได้ เปิดไฟล์นั้นแล้วเลือกเอง จากนั้น `git add` และ `git commit` หรือ `git merge --abort` เพื่อเลิก"],
  [/has no upstream branch/, "branch นี้ยังไม่เคยส่งขึ้น GitHub ครั้งแรกใช้ `git push -u origin ชื่อ-branch`"],
  [/fetch first|rejected/, "บน GitHub มีงานใหม่ที่เครื่องนี้ยังไม่มี ให้ `git pull` ก่อนแล้วค่อย `git push`"],
  [/would be overwritten/, "มีงานที่แก้ค้างไว้และจะถูกทับ ให้ `git commit` หรือ `git stash` เก็บก่อน"],
  [/does not have any commits yet/, "ยังไม่มี commit เลย ต้อง `git add` และ `git commit` อย่างน้อยหนึ่งครั้งก่อน"],
  [/did not match any file/, "Git ไม่รู้จักชื่อนี้ เช็กการสะกดชื่อไฟล์หรือ branch ด้วย `ls` หรือ `git branch`"],
  [/invalid reference|not found$/m, "ไม่มี branch ชื่อนี้ ดูชื่อที่มีด้วย `git branch` ถ้าจะสร้างใหม่ใช้ `git switch -c ชื่อ`"],
  [/No such file or directory/, "ไม่มีไฟล์หรือโฟลเดอร์ชื่อนี้ในที่ที่อยู่ตอนนี้ ใช้ `pwd` ดูว่าอยู่ไหน และ `ls` ดูว่ามีอะไรบ้าง"],
  [/does not appear to be a git repository|No configured push destination/, "ยังไม่ได้บอกว่าจะส่งไปที่ไหน ต้อง `git remote add origin ที่อยู่` ก่อน"],
  [/already exists/, "มีชื่อนี้อยู่แล้ว ใช้ชื่ออื่น หรือใช้ของเดิมที่มี"],
  [/ไม่ได้ปิด/, "เปิดเครื่องหมายคำพูดไว้แต่ไม่ได้ปิด ต้องครบคู่"],
];
function shellTrouble(code, out) {
  for (const part of out.split(/^\$ /m).slice(1)) {
    const cut = part.indexOf("\n"), command = part.slice(0, cut), text = part.slice(cut + 1);
    const line = code.split("\n").findIndex(l => l.trim() === command) + 1;
    let m;
    if ((m = /^bash: (\S+): command not found|git: '([^']+)' is not a git command/m.exec(text))) {
      const word = m[1] ?? m[2], good = closest(word, m[1] ? KNOWN.sh : KNOWN.git);
      return { line, say: `ไม่มีคำสั่งชื่อ \`${word}\`${good ? ` น่าจะเป็น \`${good}\`` : ""}`, fix: good && setLine(code, line, code.split("\n")[line - 1].replace(word, good)) };
    }
    if (!/^(\S+: |CONFLICT|bash: | ! \[)/m.test(text)) continue;
    const found = GIT_SAYS.find(([test]) => test.test(text));
    if (found && /fatal|error|bash:|CONFLICT|No such file|cannot|rejected/.test(text)) return { line, say: found[1] };
  }
  return null;
}

// ---------- ลูปไม่รู้จบ ----------
function endlessLoop(code, lang) {
  const py = lang === "python", lines = maskOf(code, lang).split("\n");
  for (const [i, l] of lines.entries()) {
    const m = py ? /^(\s*)while\s+(.+):/.exec(l) : /^(\s*)while\s*\((.+)\)/.exec(l);
    if (!m) continue;
    const body = [];
    for (let j = i + 1; j < lines.length && (!lines[j].trim() || indentOf(lines[j]).length > m[1].length); j++) body.push(lines[j]);
    const inside = body.join("\n"), names = (m[2].match(WORD) ?? []).filter(w => !["True", "true", "and", "or", "not", "len", "in", "is", "None", "False", "length"].includes(w));
    if (/\b(break|return)\b/.test(inside)) { if (!names.length) return { line: i + 1, say: "ลูปนี้วนจนกว่าจะเจอ `break` แต่ดูเหมือนเงื่อนไขที่นำไปสู่ `break` ไม่เคยเป็นจริง ลอง print ค่าที่ใช้เช็กในแต่ละรอบ" }; continue; }
    if (!names.length) return { line: i + 1, say: "ลูปนี้เป็นจริงตลอดและไม่มี `break` จึงไม่มีวันจบ" };
    const changed = names.some(n => new RegExp(`\\b${escapeRe(n)}\\b\\s*([+\\-*/%|&]|\\*\\*|//)?=(?!=)|\\b${escapeRe(n)}(\\+\\+|--|\\.\\w+\\()|(\\+\\+|--)${escapeRe(n)}\\b`).test(inside));
    if (!changed) return { line: i + 1, say: `ในลูปไม่มีบรรทัดไหนเปลี่ยนค่า \`${names[0]}\` เงื่อนไขจึงเป็นจริงตลอด ต้องเปลี่ยนค่าทุกรอบ เช่น \`${names[0]} ${py ? "+= 1" : "+= 1;"}\` และเยื้องให้อยู่ในลูป` };
    return { line: i + 1, say: `ลูปนี้อาจไม่จบ ลอง print \`${names[0]}\` ในทุกรอบ ดูว่าค่าขยับเข้าหาจุดที่เงื่อนไขเป็นเท็จจริงไหม` };
  }
  return { line: 0, say: "โค้ดทำงานไม่จบภายในเวลา เช็กลูปที่ไม่มีทางหยุด หรือฟังก์ชันที่รออะไรอยู่" };
}

// ---------- สิ่งที่ไม่ error แต่มักผิด ----------
function htmlLint(code) {
  const blankOut = s => s.replace(/[^\n]/g, " ");
  const text = code.replace(/<!--[\s\S]*?-->/g, blankOut)
    .replace(/(<(script|style|textarea|title)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi, (a, o, t, body, c) => o + blankOut(body) + c);
  const stack = [], say = (at, words, fix) => ({ line: lineOfIndex(code, at), say: words, fix });
  const raw = /<(script|style|title|textarea)\b[^>]*>(?![\s\S]*<\/\1>)/i.exec(code);
  if (raw) return say(raw.index, `เปิด \`<${raw[1]}>\` ไว้แต่ไม่มี \`</${raw[1]}>\` ทุกอย่างหลังจากนี้จึงหายไปจากหน้า`);
  for (const m of text.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'<>])*)(>|(?=<)|$|["'])/g)) {
    const [all, slash, name, rest, end] = m, tag = name.toLowerCase();
    if (end !== ">") {
      if (end) return say(m.index, `ในแท็ก \`<${name}>\` มีเครื่องหมายคำพูดเปิดแล้วไม่ได้ปิด`);
      return say(m.index, `แท็ก \`<${name}\` ไม่มี \`>\` ปิดท้าย`, code.slice(0, m.index + all.trimEnd().length) + ">" + code.slice(m.index + all.trimEnd().length));
    }
    const quote = /=\s*"([^"]*[\n<>][^"]*)"/.exec(rest);
    if (quote && /=\s*$/.test(quote[1])) return say(m.index, `ในแท็ก \`<${name}>\` ลืมปิดเครื่องหมาย \`"\` ของค่าแรก ค่าถัดไปจึงถูกกลืนไปด้วย`);
    if (stack.some(s => s.tag === "svg") || tag === "svg") { if (slash && tag === "svg") stack.pop(); else if (tag === "svg" && !/\/$/.test(rest)) stack.push({ tag, at: m.index }); continue; }
    if (!tag.includes("-") && document.createElement(tag) instanceof HTMLUnknownElement) {
      const near = closest(tag, TAGS);
      return say(m.index, `ไม่มีแท็กชื่อ \`<${name}>\`${near ? ` น่าจะเป็น \`<${near}>\`` : ""}`, near && code.replace(new RegExp(`(</?)${name}\\b`, "gi"), `$1${near}`));
    }
    if (VOID.includes(tag)) continue;
    if (!slash) { if (!/\/$/.test(rest) || true) stack.push({ tag, at: m.index }); continue; }
    if (stack.at(-1)?.tag === tag) { stack.pop(); continue; }
    if (stack.some(s => s.tag === tag)) {
      const lost = stack.at(-1);
      return say(lost.at, `เปิด \`<${lost.tag}>\` ไว้แต่ไม่มี \`</${lost.tag}>\` ก่อนจะถึง \`</${tag}>\` ที่บรรทัด ${lineOfIndex(code, m.index)}`,
        lineOfIndex(code, lost.at) === lineOfIndex(code, m.index) ? code.slice(0, m.index) + `</${lost.tag}>` + code.slice(m.index) : setLine(code, lineOfIndex(code, lost.at), `${code.split("\n")[lineOfIndex(code, lost.at) - 1].trimEnd()}</${lost.tag}>`));
    }
    return say(m.index, `มี \`</${tag}>\` แต่ไม่มี \`<${tag}>\` ที่คู่กัน`);
  }
  if (stack.length) { const s = stack.at(-1); return say(s.at, `เปิด \`<${s.tag}>\` ไว้แต่ไม่มี \`</${s.tag}>\``, /^[^<]*$/.test(code.split("\n")[lineOfIndex(code, s.at) - 1].split(">").slice(1).join(">")) ? setLine(code, lineOfIndex(code, s.at), `${code.split("\n")[lineOfIndex(code, s.at) - 1].trimEnd()}</${s.tag}>`) : null); }
  for (const m of code.matchAll(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi)) {
    const found = cssLint(m[2]);
    if (found) {
      const from = m.index + m[1].length;
      return { line: found.line + lineOfIndex(code, from) - 1, say: found.say, fix: found.fix && code.slice(0, from) + found.fix + code.slice(from + m[2].length) };
    }
  }
  return missingId(code);
}
const CSS_NAMES = typeof document === "undefined" ? [] : [...new Set([...getComputedStyle(document.documentElement)].concat("margin padding border background font flex grid gap inset transition animation overflow outline border-radius border-color border-width border-style list-style text-decoration place-items grid-area grid-column grid-row columns flex-flow".split(" ")))].filter(n => !n.startsWith("-"));
function cssLint(css) {
  const { mask, problem } = scan(css, "css");
  if (problem?.kind === "open") return { line: lineOfIndex(css, problem.at), say: "เปิด `{` ไว้แต่ไม่ได้ปิดด้วย `}` กฎที่อยู่ถัดไปจึงไม่ทำงาน", fix: closeBracket(css, problem, "css")[0]?.code };
  if (problem?.kind === "extra") return { line: lineOfIndex(css, problem.at), say: "มี `}` เกินมา", fix: css.slice(0, problem.at) + css.slice(problem.at + 1) };
  if (problem) return null;
  let skip = 0;
  for (const m of mask.matchAll(/([^{};]*)([{};])/g)) {
    const [, chunk, end] = m, at = m.index + chunk.length - chunk.trimStart().length, line = lineOfIndex(css, at);
    if (end === "{") {
      if (skip || /@(font-face|property|import)/.test(chunk)) skip++;
      continue;
    }
    const isSkipped = skip > 0;
    if (end === "}" && skip) skip--;
    if (isSkipped || !chunk.trim() || chunk.trim().startsWith("@")) continue;
    const [, name, value] = /^\s*([\w-]+)\s*:([\s\S]*)$/.exec(chunk) ?? [];
    if (!name) {
      const eq = /^\s*([\w-]+)\s*=/.exec(chunk);
      return { line, say: eq ? "CSS คั่นชื่อกับค่าด้วย `:` ไม่ใช่ `=`" : `บรรทัดนี้ไม่ใช่รูปแบบ \`ชื่อ: ค่า;\``, fix: eq && css.slice(0, at) + css.slice(at).replace("=", ":") };
    }
    if (name.startsWith("--")) continue;
    const next = /\n\s*[a-z-]+\s*:/.exec(value);
    if (next) {
      const cut = m.index + chunk.indexOf(value) + next.index;
      return { line: lineOfIndex(css, cut), say: "ท้ายบรรทัดนี้ลืม `;` สองบรรทัดจึงถูกอ่านรวมกันและใช้ไม่ได้ทั้งคู่", fix: css.slice(0, cut) + ";" + css.slice(cut) };
    }
    if (!CSS.supports(name, "inherit")) {
      const near = closest(name, CSS_NAMES);
      if (name.startsWith("-") || (!near && !/^[a-z-]+$/.test(name))) continue;
      return { line, say: `CSS ไม่มี \`${name}\`${near ? ` น่าจะเป็น \`${near}\`` : ""}`, fix: near && css.slice(0, at) + css.slice(at).replace(name, near) };
    }
    const real = css.slice(m.index + chunk.indexOf(value), m.index + chunk.length).replace("!important", "").trim();
    if (/var\(|env\(|^$/.test(real) || CSS.supports(name, real)) continue;
    const unit = /^-?\d+(\.\d+)?$/.test(real);
    return { line, say: unit ? `\`${name}\` ต้องมีหน่วย เช่น \`${real}px\`` : `\`${name}\` ใช้ค่า \`${real}\` ไม่ได้ เบราว์เซอร์จึงข้ามบรรทัดนี้`, fix: unit ? css.slice(0, at) + css.slice(at).replace(real, `${real}px`) : null };
  }
  return null;
}

function quietLint(lang, code, out) {
  const kind = family(lang), mask = maskOf(code, lang), lines = mask.split("\n");
  for (const [i, l] of lines.entries()) {
    if (kind === "python" && /^\s*print\s*$/.test(l)) return { line: i + 1, say: "`print` ไม่มีวงเล็บ จึงไม่ได้พิมพ์อะไร ต้องเป็น `print(...)`" };
    if (kind === "python" && /^\s*[A-Za-z_]\w*\s*==\s*[^=]+$/.test(l) && !/[(\[{,]\s*$/.test(lines[i - 1] ?? "")) return { line: i + 1, say: "`==` แค่ถามว่าเท่ากันไหม ไม่ได้ให้ค่า ถ้าจะให้ค่าใช้ `=` ตัวเดียว", fix: setLine(code, i + 1, code.split("\n")[i].replace("==", "=")) };
    if (kind === "js" && lang !== "jsx" && /\bif\s*\(\s*[\w$.]+\s*=(?![=>])/.test(l)) return { line: i + 1, say: "ใน `if` ใช้ `=` คือการเปลี่ยนค่า ไม่ใช่การเทียบ ต้องเป็น `===`", fix: setLine(code, i + 1, code.split("\n")[i].replace(/(\bif\s*\(\s*[\w$.]+\s*)=/, "$1===")) };
    if (kind === "js" && /\.(lenght|lengh|lentgh|legnth)\b/.test(l)) return { line: i + 1, say: "สะกดผิด ต้องเป็น `.length` แบบนี้จะได้ undefined โดยไม่มี error", fix: setLine(code, i + 1, code.split("\n")[i].replace(/\.(lenght|lengh|lentgh|legnth)\b/g, ".length")) };
  }
  if (lang === "jsx") {
    const at = /<[a-z][\w]*(?:\s[^<>]*?)?\s(class|for|onclick|onchange|onsubmit)=/.exec(code);
    const good = { class: "className", for: "htmlFor", onclick: "onClick", onchange: "onChange", onsubmit: "onSubmit" };
    if (at) return { line: lineOfIndex(code, at.index + at[0].length - 1), say: `ใน JSX ต้องเขียน \`${good[at[1]]}\` ไม่ใช่ \`${at[1]}\``, fix: code.slice(0, at.index) + at[0].replace(new RegExp(`${at[1]}=$`), `${good[at[1]]}=`) + code.slice(at.index + at[0].length) };
    return null;
  }
  if (out?.trim()) return null;
  // รันผ่านแต่เงียบ: มักสร้างฟังก์ชันไว้แต่ลืมเรียก
  const made = [...mask.matchAll(kind === "python" ? /^def\s+([A-Za-z_]\w*)/gm : /^(?:async\s+)?function\s+([\w$]+)|^const\s+([\w$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w$]+)\s*=>/gm)].map(m => m[1] ?? m[2]);
  const idle = made.find(n => (mask.match(wholeWord(n)) ?? []).length === 1);
  if (idle) return { line: findLine(code, idle, lang), say: `สร้างฟังก์ชัน \`${idle}\` ไว้แล้ว แต่ยังไม่มีบรรทัดไหนเรียกมัน ต้องเขียน \`${idle}()\` เพื่อให้ทำงาน` };
  return null;
}

// ---------- ประตูเดียวที่หน้าเว็บเรียก: คืน { line, say, fix, more } หรือ null ----------
async function diagnose({ lang, code, error, out = "" }) {
  try {
    if (!error) {
      if (lang === "sh") return shellTrouble(code, out);
      if (lang === "html") return htmlLint(code);
      return ["python", "js", "ts", "node", "jsx"].includes(lang) ? quietLint(lang, code, out) : null;
    }
    const raw = error.replace(/\n+คำแนะนำ: .*$/gm, "").trim();
    if (raw.startsWith("โค้ดรันเกิน") || /พิมพ์ข้อความเยอะเกินไป/.test(raw)) return endlessLoop(code, lang);
    if (/^(โหลด|ติดต่อ)/.test(raw) || lang === "sh") return null;
    const verified = async (line, options, say) => {
      const best = await choose(lang, code, line, options.filter(o => o?.code));
      return best ? { line: best.line ?? line, say: best.say, fix: best.code, more: best.more } : say ? { line, say } : null;
    };
    if (lang === "sql") {
      const smart = plain(code), p = scan(code, "sql").problem;
      const found = sqlTrouble(code, raw);
      if (!found) return null;
      const early = [smart !== code && { code: smart, say: "มีเครื่องหมายคำพูดหรือช่องว่างแบบพิเศษที่ติดมาจากการคัดลอก" }, ...bracketOptions(code, p, "sql")].filter(Boolean);
      return verified(p ? lineOfIndex(code, p.at) : found.line, [...early, ...found.options], p ? bracketOptions(code, p, "sql")[0].say : found.say);
    }
    let line = Number([...raw.matchAll(/File "main\.py", line (\d+)/g)].at(-1)?.[1] ?? /บรรทัด (\d+)/.exec(raw)?.[1] ?? 0);
    const [, name, message] = lang === "python" ? [...raw.matchAll(/^(\w+): (.*)$/gm)].at(-1) ?? [null, raw.split("\n").at(-1), ""]
      : /(?:^|: )(\w*Error): ([\s\S]*)/.exec(raw) ?? [null, "", raw];
    const typed = lang === "ts" || lang === "jsx";
    const first = raw.split("\n\n")[0], isTypeCode = typed && /\(TS\d+\)/.test(raw), syntax = isTypeCode ? /\(TS(1\d{3}|17\d{3}|2657)\)/.test(first) : /SyntaxError|IndentationError|TabError/.test(name);
    if (syntax) {
      if (isTypeCode) { const known = typeError(code, line, first, lang); if (known) return known.fix ? verified(line, [{ ...known, code: known.fix }], known.say) : { line, ...known }; }
      const smart = plain(code), options = [];
      if (smart !== code) {
        const at = lineOfIndex(code, code.search(SMART_RE));
        options.push({ code: smart, line: at, say: "มีเครื่องหมายคำพูดหรือช่องว่างแบบพิเศษที่ติดมาจากการคัดลอกหรือแป้นพิมพ์ ต้องเป็น `\"` หรือ `'` ธรรมดา" });
      }
      const inside = lang === "html" ? code.replace(/^[\s\S]*?<script\b[^>]*>|<\/script>[\s\S]*?(?=<script\b[^>]*>)|<script\b[^>]*>|<\/script>[\s\S]*$/gi, s => s.replace(/[^\n]/g, " ")) : code;
      const p = lang === "jsx" ? null : scan(inside, lang === "html" ? "js" : lang).problem;
      const pLine = p ? lineOfIndex(code, p.at) : 0;
      const closers = p ? bracketOptions(code, p, lang === "html" ? "js" : lang).map(o => ({ line: pLine, ...o })) : [];
      const kind = lang === "python" ? pythonSyntax(code, line, message) : jsSyntax(code, line || pLine || 1, message, lang === "html" ? "jsx" : lang);
      if (lang === "python") options.push(...(/IndentationError|TabError/.test(name) ? [...kind, ...closers] : [...closers, ...kind]));
      else options.push(...closers, ...kind);
      if (lang !== "html" && lang !== "jsx") options.push(...commaOptions(code, line || 1, lang).map(o => ({ line, ...o })));
      const say = !p ? null : p.kind === "extra" ? `มี \`${p.c}\` ที่ไม่มีตัวเปิดคู่กัน อาจลืมตัวเปิด หรือมีตัวปิดเกินมา` : closers[0]?.say;
      return verified(line || pLine, options, say) ;
    }
    if (isTypeCode) { const known = typeError(code, line, first, lang); return known && (known.fix ? verified(line, [{ ...known, code: known.fix }], known.say) : { line, ...known }); }
    const found = lang === "python" ? pythonRuntime(code, line, name, message) : jsRuntime(code, line, name, message, lang);
    if (!found) return line ? { line, say: "" } : null;
    if (!line && !found.line) { const word = /`([\w$]+)`/.exec(found.say)?.[1]; line = word ? findLine(code, word, lang) : 0; }
    return { line, ...found, fix: found.fix && found.fix !== code ? found.fix : null };
  } catch (e) {
    console.error(e); // ตัวช่วยพังต้องไม่ทำให้ผลการรันหายไป
    return null;
  }
}
