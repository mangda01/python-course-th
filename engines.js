// รันโค้ดผู้เรียนทุกภาษา ผลที่คืนคือ { out | results, error } ตอนกดรัน และ { passed, message, error } ตอนตรวจ
// เปิดจาก course.py ใช้ Python ในเครื่อง เปิดจากเว็บใช้ Python ในเบราว์เซอร์ (worker.js)
const LOCAL = location.host === "127.0.0.1:8765";
const TIMEOUT = 10;
const LATE = { error: `โค้ดรันเกิน ${TIMEOUT} วินาทีจึงถูกหยุด มักเกิดจากลูปที่ไม่มีวันจบ` };

function limit(promise, seconds = TIMEOUT) {
  let timer;
  const late = new Promise(resolve => { timer = setTimeout(resolve, seconds * 1000, "late"); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

// ---------- Python, SQL และตัวตรวจชนิดของ TypeScript อยู่ใน worker ที่เปิดค้างไว้ ----------
// การโหลดอาจค้างเงียบ ๆ จึงมีเวลาจำกัด ครั้งที่สองให้นานกว่าเผื่อเน็ตช้าจริง
function engine(file, name, type = "classic", limits = [45, 120]) {
  let current, failures = 0, queue = Promise.resolve();
  function start() {
    let worker;
    const next = () => new Promise((resolve, reject) => {
      worker.onmessage = e => resolve(e.data);
      worker.onerror = reject;
    });
    const me = current = { loaded: false, retrying: false, stop: () => worker.terminate() };
    const load = async () => {
      let m;
      for (const seconds of limits) {
        if (m) {
          me.retrying = true;
          dispatchEvent(new Event("engine-retry"));
        }
        // ที่อยู่เดิมจะรอคิวต่อจากคำขอที่ค้างอยู่ จึงต้องใช้ที่อยู่ใหม่ทุกครั้งที่ลองอีก
        worker = new Worker(failures ? `${file}?${failures}` : file, { type });
        m = await limit(next(), seconds).catch(e => e.message || "worker error");
        if (m === "ready") { me.loaded = true; return; }
        worker.terminate();
        failures++;
      }
      current = null;  // กดรันครั้งหน้าจะเริ่มโหลดใหม่
      throw new Error(`${name}: ${m}`);
    };
    me.ready = load();
    me.ready.catch(console.error);
    me.run = job => { const answer = next(); worker.postMessage(job); return answer; };
  }
  async function once(job) {
    if (!current) start();
    try {
      await current.ready;
    } catch {
      return { error: `โหลด ${name} ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วกดใหม่อีกครั้ง` };
    }
    const answer = await limit(current.run(job)).catch(() => "crash");
    if (typeof answer === "object") return answer;
    current.stop();
    start();
    return answer === "late" ? LATE
      : { error: `โค้ดนี้ทำให้ ${name} หยุดทำงาน อาจใช้หน่วยความจำมากเกินไปหรือเรียกตัวเองไม่หยุด` };
  }
  return {
    name,
    start: () => { if (!current) start(); },
    loaded: () => !!current?.loaded,
    retrying: () => !!current?.retrying,
    run: job => queue = queue.then(() => once(job)),
  };
}

const ENGINES = {
  python: engine("worker.js", "Python", "module", [180, 180]),  // worker.js เฝ้าการค้างเองแล้ว เวลานี้เผื่อเน็ตช้า
  sql: engine("sql-worker.js", "ฐานข้อมูล", "classic", [20, 90]),
  ts: engine("ts-worker.js", "TypeScript"),
  sh: engine("shell-worker.js", "Terminal"),
};

// ---------- ส่วนที่ JavaScript กับหน้าเว็บใช้ร่วมกัน (ถูกส่งเป็นข้อความเข้าไปใน iframe) ----------
class Wrong extends Error {}

function inspect(v, depth = 0, seen = []) {
  if (typeof v === "string") return depth ? (v.includes("'") ? JSON.stringify(v) : `'${JSON.stringify(v).slice(1, -1).replaceAll('\\"', '"')}'`) : v;
  if (typeof v === "bigint") return v + "n";
  if (Object.is(v, -0)) return "-0";
  if (typeof v === "function") return /^class\b/.test(Function.prototype.toString.call(v)) ? `[class ${v.name || "(anonymous)"}]` : `[Function: ${v.name || "(anonymous)"}]`;
  if (v === null || typeof v !== "object") return String(v);
  if (v instanceof Date) return isNaN(v) ? "Invalid Date" : v.toISOString();
  if (v instanceof RegExp) return String(v);
  if (v instanceof Error) return depth ? `[${v.name}: ${v.message}]` : `${v.name}: ${v.message}`;
  if (v instanceof Promise) return "Promise { <pending> }";
  if (typeof Element !== "undefined" && v instanceof Element) return v.cloneNode(false).outerHTML.replace(/<\/[\w-]+>$/, "");
  if (seen.includes(v)) return "[Circular]";
  const kind = v.constructor?.name ?? "[Object: null prototype]";
  if (depth > 3) return Array.isArray(v) ? "[Array]" : `[${kind}]`;
  const inner = x => inspect(x, depth + 1, [...seen, v]);
  let items, open = "{", close = "}", name = kind === "Object" ? "" : kind + " ";
  if (Array.isArray(v)) {
    items = Array.from(v.slice(0, 100), inner);
    if (v.length > 100) items.push(`... ${v.length - 100} more items`);
    [open, close, name] = ["[", "]", ""];
  } else if (v instanceof Map) {
    items = [...v].map(([k, x]) => `${inner(k)} => ${inner(x)}`);
    name = `Map(${v.size}) `;
  } else if (v instanceof Set) {
    items = [...v].map(inner);
    name = `Set(${v.size}) `;
  } else {
    items = Reflect.ownKeys(v).filter(k => Object.prototype.propertyIsEnumerable.call(v, k)).map(k => {
      const d = Object.getOwnPropertyDescriptor(v, k);
      const label = typeof k === "symbol" ? `[${String(k)}]` : /^[\p{L}_$][\p{L}\p{M}\p{N}_$]*$/u.test(k) ? k : `'${k}'`;
      return `${label}: ${d.get ? "[Getter]" : inner(d.value)}`;
    });
  }
  if (!items.length) return `${name}${open}${close}`;
  const line = `${name}${open} ${items.join(", ")} ${close}`;
  return line.length <= 76 && !line.includes("\n") ? line
    : `${name}${open}\n${items.map(i => "  " + i.replaceAll("\n", "\n  ")).join(",\n")}\n${close}`;
}

// console.log แบบมี %s เช่นข้อความเตือนของ React
function printText(values) {
  let [first, ...rest] = values;
  if (typeof first === "string" && /%[sdo]/.test(first)) first = first.replace(/%[sdo]/g, m => rest.length ? inspect(rest.shift()) : m);
  return [first, ...rest].slice(values.length ? 0 : 1).map(v => inspect(v)).join(" ");
}

function equal(a, b) {
  if (typeof a === "number" && typeof b === "number") return Object.is(a, b) || a === b || Math.abs(a - b) < 1e-9;
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Date && b instanceof Date) return +a === +b;
  if ((a instanceof Map && b instanceof Map) || (a instanceof Set && b instanceof Set)) return equal([...a], [...b]);
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b, k) && equal(a[k], b[k]));
}

function hintFor(name, message) {
  const hints = [
    [/before initialization/, "ใช้ตัวแปรก่อนบรรทัดที่ประกาศมัน"],
    [/is not defined|Can't find variable/, "ใช้ชื่อที่ยังไม่เคยสร้าง อาจสะกดผิด หรือลืมเครื่องหมายคำพูดรอบข้อความ"],
    [/is not a function/, "สิ่งนี้ไม่ใช่ฟังก์ชัน เช็กการสะกดชื่อคำสั่ง และชนิดของข้อมูลหน้าจุด"],
    [/of undefined|of null|undefined is not an object|null is not an object/, "ค่าหน้าจุดเป็น undefined หรือ null เช็กว่าหาเจอจริงก่อนใช้"],
    [/constant|read.?only/i, "ค่านี้ประกาศด้วย const หรือถูกล็อกไว้ จึงเปลี่ยนไม่ได้ ถ้าต้องเปลี่ยนให้ใช้ let"],
    [/already been declared/, "ประกาศชื่อนี้ซ้ำ ใช้ let หรือ const แค่ครั้งแรก"],
    [/await is only valid/, "ใช้ await ได้เฉพาะในฟังก์ชันที่มี async นำหน้า"],
    [/call stack|recursion/i, "ฟังก์ชันเรียกตัวเองไม่หยุด"],
    [/JSON/, "ข้อความนี้ไม่ใช่ JSON ที่ถูกต้อง ชื่อและข้อความต้องอยู่ใน \" \" เสมอ"],
    [/is not iterable/, "ค่านี้วนหรือกระจายด้วย ... ไม่ได้ เพราะไม่ใช่ array หรือของที่วนได้"],
  ];
  const found = hints.find(([test]) => test.test(message))?.[1];
  const hint = found ?? (name === "SyntaxError" ? "เขียนผิดรูปแบบภาษา เช็กวงเล็บ ปีกกา และเครื่องหมายคำพูดว่าปิดครบ" : "");
  return hint ? `\n\nคำแนะนำ: ${hint}` : "";
}

// เครื่องมือที่โจทย์ใช้ตรวจ เหมือนกันทั้งโค้ด JS และหน้าเว็บ
function checkers(evaluate) {
  const need = (condition, message) => { if (!condition) throw new Wrong(message); };
  const shown = v => inspect(v, 1);
  const has = (text, ...parts) => parts.forEach(p => need(text.includes(p), `ผลลัพธ์ควรมี ${shown(p)} แต่ตอนนี้ได้:\n${text || "(ไม่มีอะไรเลย)"}`));
  const same = (text, expected) => {
    const clean = s => s.trim().split("\n").map(l => l.trimEnd()).join("\n");
    need(clean(text) === clean(expected), `ควรได้:\n${clean(expected)}\n\nแต่ได้:\n${clean(text) || "(ไม่มีอะไรเลย)"}`);
  };
  const val = async expression => await evaluate(expression);
  const eq = async (expression, expected) => {
    const got = await val(expression);
    need(equal(got, expected), `${expression} ควรได้ ${shown(expected)} แต่ได้ ${shown(got)}`);
  };
  const throws = async (expression, message = `${expression} ควรเกิด error`) => {
    let error;
    try { await val(expression); } catch (e) { error = e; }
    need(error !== undefined, message);
    return error;
  };
  return { need, has, same, val, eq, throws, inspect, equal };
}

async function judge(check, tools, explain) {
  const Async = (async () => {}).constructor;
  try {
    await new Async(...Object.keys(tools), check)(...Object.values(tools));
    return { passed: true };
  } catch (e) {
    return e instanceof Wrong ? { passed: false, message: e.message } : { passed: false, error: explain(e) };
  }
}

const SHARED = [Wrong, inspect, printText, equal, hintFor, checkers, judge].map(String).join("\n");

// ---------- JavaScript และ Node.js: worker ข้างใน iframe ที่ถูกกั้นไว้ จึงแตะหน้าคอร์สไม่ได้และสั่งหยุดได้ ----------
// แบ่งโค้ดเป็นหลายไฟล์ด้วยบรรทัด "// ไฟล์: ชื่อ.js" ไฟล์สุดท้ายคือไฟล์ที่ถูกรัน เติมบรรทัดว่างให้เลขบรรทัดตรงกับช่องโค้ด
function splitFiles(code) {
  const marks = [...code.matchAll(/^\/\/ ไฟล์: (\S+).*$/gm)];
  if (!marks.length) return [["main.js", code]];
  return marks.map((m, i) => ["./" + m[1].replace(/^\.\//, ""),
    "\n".repeat(code.slice(0, m.index).split("\n").length - 1) + code.slice(m.index, marks[i + 1]?.index)]);
}

// แปลง import/export เป็นโค้ดที่รันในฟังก์ชันได้ โดยไม่เปลี่ยนจำนวนบรรทัด
function moduleBody(text) {
  const names = [];
  const body = text
    .replace(/^import\s+([^"';]+?)\s+from\s+(["'])(.+?)\2;?/gm, (all, what, q, from) => {
      const load = `await __import(${JSON.stringify(from)});` + "\n".repeat(what.split("\n").length - 1);
      const space = /^\*\s+as\s+(\S+)$/.exec(what);
      if (space) return `const ${space[1]} = ${load}`;
      const [, first, braces] = /^([^\s,{]+)?\s*,?\s*(?:\{([\s\S]*)\})?$/.exec(what);
      const parts = [first && `default: ${first}`, braces?.replace(/\s+as\s+/g, ": ").replace(/\s*\n\s*/g, " ")];
      const wanted = (braces ?? "").split(",").map(n => n.trim().split(/\s+as\s+/)[0]).filter(Boolean);
      if (first) wanted.push("default");
      return `const { ${parts.filter(Boolean).join(", ")} } = await __import(${JSON.stringify(from)}, ${JSON.stringify(wanted)});` + "\n".repeat(what.split("\n").length - 1);
    })
    .replace(/^import\s+(["'])(.+?)\1;?/gm, (all, q, from) => `await __import(${JSON.stringify(from)});`)
    .replace(/^export\s+default\s+((?:async\s+)?(?:function\*?|class)\s+([^\s({]+))/gm, (all, d, n) => { names.push(["default", n]); return d; })
    .replace(/^export\s+default\s+/gm, "__exports.default = ")
    .replace(/^export\s+((?:async\s+)?(?:function\*?|class|const|let)\s+([^\s({=;]+))/gm, (all, d, n) => { names.push([n, n]); return d; })
    .replace(/^export\s*\{([^}]*)\};?/gm, (all, list) => {
      for (const item of list.split(",").map(x => x.trim()).filter(Boolean)) { const [n, as = n] = item.split(/\s+as\s+/); names.push([as, n]); }
      return "\n".repeat(all.split("\n").length - 1);
    });
  return `${body}\n;Object.assign(__exports, { ${names.map(([as, n]) => `${JSON.stringify(as)}: ${n}`).join(", ")} });`;
}

function jsWorker() {
  const MAX_OUTPUT = 20000, HEADER_LINES = 2;
  const Async = (async () => {}).constructor;
  const later = setTimeout, cancel = clearTimeout, every = setInterval, stop = clearInterval, realFetch = fetch;
  const pending = new Set();
  let out, failure, scope, showLines, useNode, node, broken;

  const write = text => {
    if (out.length > MAX_OUTPUT) throw new Error("โปรแกรมพิมพ์ข้อความเยอะเกินไปจึงถูกหยุด อาจเป็นลูปที่ไม่มีวันจบ");
    out += text;
  };
  const log = (...values) => write(printText(values) + "\n");
  for (const k of ["log", "info", "warn", "error", "debug", "table"]) console[k] = log;
  self.setTimeout = (fn, ms, ...args) => {
    const id = later(() => { pending.delete(id); fn(...args); }, ms);
    pending.add(id);
    return id;
  };
  self.setInterval = (fn, ms, ...args) => { const id = every(fn, ms, ...args); pending.add(id); return id; };
  self.clearTimeout = self.clearInterval = id => { pending.delete(id); cancel(id); stop(id); };
  self.fetch = (...args) => {
    const mark = {};
    pending.add(mark);
    return (node ? node.fetch : realFetch)(...args).finally(() => later(() => pending.delete(mark), 20));
  };
  const note = error => { if (!error?.exit) failure ??= { error }; };
  self.onerror = (message, file, line, column, error) => { note(error); return true; };
  self.onunhandledrejection = e => { note(e.reason); e.preventDefault(); };

  function explain(e) {
    if (!(e instanceof Error)) return `Uncaught ${inspect(e, 1)}`;
    const line = showLines && Number(/main\.js:(\d+)/.exec(e.stack)?.[1]) - HEADER_LINES;
    return `${line > 0 ? `บรรทัด ${line}: ` : ""}${e.name}: ${e.message}${hintFor(e.name, e.message)}`;
  }

  async function execute(code, args = []) {
    out = "";
    failure = scope = broken = null;
    pending.clear();
    node = useNode ? nodeSim({ write, later, realFetch, args }) : null;
    if (node) Object.assign(self, { process: node.process, Buffer: node.Buffer });
    const files = splitFiles(code), loaded = new Map();
    const compiled = new Map(files.map(([name, text]) => {
      const body = `"use strict";${moduleBody(text)}`;
      try {
        return [name, new Async("__scope", "__import", "__exports", `${body}\n;__scope(__s => eval(/\\bawait\\b/.test(__s) ? "(async () => (" + __s + "))()" : __s));\n//# sourceURL=main.js`)];
      } catch (error) {
        broken = body;
        throw error;
      }
    }));
    const load = async name => {
      if (loaded.has(name)) return loaded.get(name);
      const exports = {};
      loaded.set(name, exports);
      const importer = async (from, wanted = []) => {
        let found;
        if (/^\.\.?\//.test(from)) {
          const parts = name.split("/").slice(0, -1);
          for (const p of from.split("/")) if (p === "..") parts.pop(); else if (p !== ".") parts.push(p);
          const target = (parts[0] === "." || !parts.length ? "" : "./") + parts.join("/");
          const full = target.startsWith("./") ? target : "./" + target;
          if (!compiled.has(full)) throw Object.assign(new Error(`Cannot find module '${from}' (ไม่มีไฟล์นี้ อย่าลืมใส่ .js)`), { code: "ERR_MODULE_NOT_FOUND" });
          found = await load(full);
        } else {
          found = node?.load(from);
          if (!found) throw Object.assign(new Error(`Cannot find package '${from}' (หน้าฝึกนี้ไม่มีแพ็กเกจนี้)`), { code: "ERR_MODULE_NOT_FOUND" });
        }
        const missing = wanted.find(n => !(n in found));
        if (missing) throw new SyntaxError(`The requested module '${from}' does not provide an export named '${missing}'`);
        return found;
      };
      await compiled.get(name)(f => { scope = f; }, importer, exports);
      return exports;
    };
    try {
      await load(files.at(-1)[0]);
    } catch (error) {
      note(error);
    }
    // รองานที่ตั้งเวลาไว้ให้จบก่อน จึงจะถือว่าโปรแกรมทำงานเสร็จ
    const end = Date.now() + 8000;
    for (let quiet = 0; quiet < 2 && !failure;) {
      await new Promise(r => later(r, 5));
      quiet = pending.size || node?.busy() ? 0 : quiet + 1;
      if (Date.now() > end) failure = { error: new Error("ผ่านไป 8 วินาทีแล้วยังมี setInterval หรือ setTimeout ทำงานอยู่ อย่าลืม clearInterval") };
    }
    return out;
  }

  onmessage = async ({ data: { code, source = code, check, lines = true, isNode, args = [] } }) => {
    showLines = lines;
    useNode = isNode;
    if (!check) {
      try {
        await execute(code, args);
      } catch (error) {
        failure = { error };
      }
      postMessage({ out, error: failure && explain(failure.error), syntax: broken });
      return;
    }
    const run = async (...args) => {
      const text = await execute(code, args);
      if (failure) throw failure.error;
      return text;
    };
    const tools = checkers(s => scope(s));
    const printed = async expression => { out = ""; await tools.val(expression); return out; };
    const result = await judge(check, {
      ...tools, run, printed, code: source,
      request: (...a) => node.request(...a), sim: () => node,
      file: name => node.disk.get("/app/" + name),
      put: (name, text) => { node.disk.set("/app/" + name, text); },
    }, explain);
    postMessage({ ...result, syntax: broken });
  };
}

function jsFrame(workerCode) {
  const post = data => parent.postMessage(data, "*");
  const start = source => new Worker(URL.createObjectURL(new Blob([source])));
  onmessage = ({ data: job }) => {
    const worker = start(workerCode);
    worker.onerror = () => post({ error: "โค้ดนี้ทำให้ JavaScript หยุดทำงาน" });
    worker.onmessage = ({ data: { syntax, ...result } }) => {
      if (!syntax || job.lines === false) return post(result);
      // เบราว์เซอร์บอกเลขบรรทัดของ SyntaxError เฉพาะตอนโหลดเป็นไฟล์ จึงโหลดอีกครั้งเพื่อเอาเลขบรรทัด
      const probe = start(`async () => {${syntax}\n}`);
      const done = line => { probe.terminate(); post({ ...result, error: result.error && (line ? `บรรทัด ${line}: ` : "") + result.error }); };
      probe.onerror = e => { e.preventDefault(); done(e.lineno); };
      setTimeout(done, 300);
    };
    worker.postMessage(job);
  };
  post("hi");
}

const embed = text => JSON.stringify(text).replaceAll("<", "\\u003c");

function frame(srcdoc, onmessage, host = document.body) {
  const box = document.createElement("iframe");
  box.setAttribute("sandbox", "allow-scripts allow-forms allow-modals");
  box.title = "ผลลัพธ์ของโค้ด";
  box.srcdoc = srcdoc;
  if (host === document.body) box.className = "offstage";
  addEventListener("message", function listen(e) {
    if (!box.isConnected) removeEventListener("message", listen);
    else if (e.source === box.contentWindow) onmessage(e.data, box);
  });
  host.append(box);
  return box;
}

async function runJs(job) {
  const source = [SHARED, splitFiles, moduleBody, nodeSim, `(${jsWorker})()`].join("\n");
  let box;
  const answer = await limit(new Promise(resolve => {
    box = frame(`<!doctype html><script>(${jsFrame})(${embed(source)})<\/script>`,
      data => data === "hi" ? box.contentWindow.postMessage(job, "*") : resolve(data));
  }));
  box.remove();
  return answer === "late" ? LATE : answer;
}

async function runTs({ code, check, types }) {
  const made = await ENGINES.ts.run({ code, types });
  if (made.error || made.message) return made;
  return runJs({ code: made.js, source: code, check, lines: false });
}

// ---------- หน้าเว็บ (HTML/CSS และ JavaScript ที่ใช้ DOM) ----------
// shortcut: ลูปไม่มีวันจบในหน้าเว็บจะค้างจนกว่าเบราว์เซอร์จะถามให้หยุด ถ้าเป็นปัญหาบ่อยต้องแยกหน้าแสดงผลไปอีกโดเมน
function pageHarness(source, check, sameLines) {
  document.currentScript.remove();
  const send = data => parent.postMessage(data, "*");
  const logs = [];
  const log = (...values) => {
    if (logs.length > 500) return;
    logs.push(printText(values));
    send({ log: logs.at(-1) });
  };
  for (const k of ["log", "info", "warn", "error", "debug", "table"]) console[k] = log;
  const explain = (e, line) => e instanceof Error
    ? `${line && sameLines ? `บรรทัด ${line}: ` : ""}${e.name}: ${e.message}${hintFor(e.name, e.message)}` : `Uncaught ${inspect(e, 1)}`;
  let failure = "";
  const fail = text => { failure ||= text; send({ error: text }); };
  addEventListener("error", e => fail(explain(e.error ?? e.message, e.lineno)));
  addEventListener("unhandledrejection", e => fail(explain(e.reason)));
  // หน้าที่ถูกกั้นไว้ใช้ที่เก็บจริงของเบราว์เซอร์ไม่ได้ จึงให้ของจำลองที่ล้างทุกครั้งที่รัน
  const storage = () => {
    const data = new Map();
    return {
      getItem: k => data.get(String(k)) ?? null, setItem: (k, v) => { data.set(String(k), String(v)); },
      removeItem: k => { data.delete(String(k)); }, clear: () => data.clear(), key: n => [...data.keys()][n] ?? null,
      get length() { return data.size; },
    };
  };
  for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(window, k, { value: storage() });
  addEventListener("submit", e => {
    if (e.defaultPrevented) return;
    e.preventDefault();
    log("ฟอร์มถูกส่งพร้อมข้อมูล:", Object.fromEntries(new FormData(e.target, e.submitter)));
  });
  addEventListener("click", e => {
    const link = e.target.closest?.("a[href]");
    if (!link || e.defaultPrevented) return;
    e.preventDefault();
    const href = link.getAttribute("href");
    if (href.startsWith("#")) document.getElementById(href.slice(1))?.scrollIntoView();
    else log("ลิงก์นี้จะพาไปที่", href);
  });

  addEventListener("load", async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    // innerWidth เปลี่ยนก่อนที่เบราว์เซอร์จะจัดหน้าเสร็จ ช่วงนั้นทุกกล่องวัดได้ 0 หรือได้ขนาดเก่า
    const ready = async want => {
      for (const end = Date.now() + 5000; Date.now() < end;) {
        const root = document.documentElement, px = want ?? innerWidth;
        if (innerWidth === px && root.clientWidth <= px && root.clientWidth > px - 30 && root.getBoundingClientRect().width) return true;
        await wait(10);
      }
    };
    await wait(30);
    if (!check) {
      await ready();
      send({ height: document.documentElement.offsetHeight });
      await wait(150);
      send({ settled: { out: logs.join("\n"), error: failure || null } });
      return;
    }
    const tools = checkers(s => (0, eval)(s));
    const { need } = tools;
    const all = selector => [...document.querySelectorAll(selector)];
    const $ = selector => { const e = document.querySelector(selector); need(e, `หาไม่เจอ: ${selector}`); return e; };
    const pick = target => typeof target === "string" ? $(target) : target;
    // เบราว์เซอร์ไม่ให้กรอบที่ซ่อนอยู่แย่งเคอร์เซอร์ จึงจำว่าโค้ดสั่ง focus ตัวไหนล่าสุด
    let focused = null;
    const focus = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function (...args) { focused = this; focus.apply(this, args); };
    const css = (target, name, pseudo) => getComputedStyle(pick(target), pseudo).getPropertyValue(name);
    const color = value => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = value;
      const result = css(probe, "color");
      probe.remove();
      return result;
    };
    const type = (target, value) => {
      const field = pick(target);
      if (field.type === "checkbox") { if (field.checked !== value) field.click(); return; }
      // เรียกตัวตั้งค่าเดิมของเบราว์เซอร์ เพราะ React เฝ้าดู .value ของช่องอยู่
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value").set.call(field, value);
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const width = async px => { send({ width: px }); await ready(px); };
    if (failure) return send({ settled: { passed: false, error: failure } });
    // 800 คือความกว้างของ .offstage ถ้าเบราว์เซอร์ไม่ยอมจัดหน้า เช่นสลับไปแท็บอื่น ห้ามตัดสินจากค่าที่วัดผิด
    if (!await ready(800)) return send({ settled: { passed: false, message: "เบราว์เซอร์ยังแสดงหน้าไม่เสร็จ จึงยังตรวจไม่ได้ เปิดหน้านี้ค้างไว้แล้วกดตรวจอีกครั้ง" } });
    const result = await judge(check, {
      ...tools, $, all, css, color, type, width, wait, logs, code: source,
      focused: () => focused,
      text: target => pick(target).textContent.replace(/\s+/g, " ").trim(),
      box: target => pick(target).getBoundingClientRect(),
      click: target => pick(target).click(),
      submit: target => pick(target).requestSubmit(),
      key: (target, k) => pick(target).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })),
    }, explain);
    send({ settled: failure && result.passed ? { passed: false, error: failure } : result });
  });
}

const files = {};
const asset = name => files[name] ??= fetch(name).then(r => { if (!r.ok) throw new Error(name + " " + r.status); return r.text(); })
  .catch(e => { delete files[name]; throw e; });

// บางเบราว์เซอร์ไม่ให้หน้าที่ถูกกั้นไว้โหลดไฟล์จาก 127.0.0.1 จึงฝังรูปตัวอย่างไปกับหน้าเลย (srcset ชนะ src)
async function withImages(code) {
  for (const name of ["cat.svg", "tree.svg"]) {
    if (code.includes(`src="${name}"`)) code = code.replaceAll(`src="${name}"`, `src="${name}" srcset="data:image/svg+xml;base64,${btoa(await asset(name))}"`);
  }
  return code;
}

// ตัวตรวจอยู่ในบรรทัดเดียว เพื่อให้เลขบรรทัดใน error ตรงกับโค้ดของผู้เรียน
const pageSource = async (code, check = "", source = code) =>
  `<!doctype html><script>eval(${embed(`${SHARED}\n(${pageHarness})(${embed(source)}, ${embed(check)}, ${source === code})`)})<\/script>${await withImages(code)}`;

const showPage = async (host, code, onmessage, source) => frame(await pageSource(code, "", source), onmessage, host);

const REACT_PAGE = async js => `<meta charset="utf-8"><div id="root"></div><script>${await asset("react.js")}<\/script><script>
{
  const exports = {}, require = name => { if (!REACT_MODULES[name]) throw new Error("หน้าฝึกนี้ไม่มีแพ็กเกจ " + name); return REACT_MODULES[name]; };
  const App = new Function("exports", "require", ${embed(js)} + "\\n;return exports.default ?? (typeof App === 'function' ? App : null)")(exports, require);
  if (!App) throw new Error("ต้องมีคอมโพเนนต์ชื่อ App หรือ export default");
  REACT_MODULES["react-dom/client"].createRoot(document.getElementById("root")).render(REACT_MODULES.react.createElement(App));
}
<\/script>`;

async function reactPage(code) {
  const made = await ENGINES.ts.run({ code, jsx: true });
  return made.js === undefined ? made : { page: await REACT_PAGE(made.js) };
}

async function runPage({ code, source = code, check }) {
  const page = await pageSource(code, check, source);
  let box, side = 0;
  // เบราว์เซอร์ส่งขนาดใหม่ให้กรอบเฉพาะตอนที่บนจอมีอะไรเปลี่ยน จึงมีจุด 1px ขยับไว้ระหว่างตรวจ
  const dot = document.body.appendChild(document.createElement("i"));
  dot.style.cssText = "position:fixed;top:0;width:1px;height:1px;background:#8888;pointer-events:none";
  (function tick() { dot.style.left = (side ^= 1) + "px"; if (dot.isConnected) requestAnimationFrame(tick); })();
  const answer = await limit(new Promise(resolve => {
    box = frame(page, data => {
      if (data.width) box.style.width = data.width + "px";
      if (data.settled) resolve(data.settled);
    });
  }));
  box.remove();
  dot.remove();
  return answer === "late" ? LATE : answer;
}

// ---------- ประตูเดียวที่หน้าเว็บและ test.html เรียก ----------
async function runCode({ lang, code, stdin = "", setup = "", task, at, trace }) {
  const check = task?.check;
  if (lang === "js") return runJs({ code, check });
  if (lang === "ts") return runTs({ code, check, types: task?.types });
  if (lang === "node") return runJs({ code, check, isNode: true, args: stdin.split("\n").filter(Boolean) });
  if (lang === "html") return runPage({ code, check });
  if (lang === "jsx") {
    const { page, error } = await reactPage(code);
    return error ? { error } : runPage({ code: page, source: code, check });
  }
  if (lang === "sh") return ENGINES.sh.run({ code, check, setup: task?.setup ?? setup });
  if (lang === "sql") return ENGINES.sql.run({ code, check });
  if (!LOCAL) return ENGINES.python.run({ code, stdin, check, trace });
  try {
    const reply = await fetch("/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, stdin, trace, ...at }) });
    if (!reply.ok) throw new Error(reply.status);
    return await reply.json();
  } catch {
    return { error: "ติดต่อโปรแกรมคอร์สไม่ได้ ให้ดับเบิลคลิก เริ่มเรียน.bat แล้วลองใหม่" };
  }
}
