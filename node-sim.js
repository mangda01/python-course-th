// Node.js จำลองสำหรับรันในเบราว์เซอร์: ไฟล์อยู่ในหน่วยความจำ และ fetch ไปที่ localhost จะวิ่งเข้าเซิร์ฟเวอร์ที่โค้ดเปิดเอง
// shortcut: มีเฉพาะส่วนที่บทเรียนใช้ ถ้าบทเรียนใช้คำสั่งใหม่ต้องเพิ่มที่นี่ แล้วเทียบกับ Node จริง
function nodeSim({ write, later, realFetch, args }) {
  const track = job => { const mark = {}; pendingJobs.add(mark); return job.finally(() => pendingJobs.delete(mark)); };
  const pendingJobs = new Set();
  const soon = () => new Promise(r => later(r, 1));

  // ---------- events ----------
  class EventEmitter {
    #all = new Map();
    on(name, fn) { this.#all.set(name, [...(this.#all.get(name) ?? []), fn]); return this; }
    once(name, fn) { const one = (...a) => { this.off(name, one); fn.apply(this, a); }; one.fn = fn; return this.on(name, one); }
    off(name, fn) { this.#all.set(name, (this.#all.get(name) ?? []).filter(f => f !== fn && f.fn !== fn)); return this; }
    emit(name, ...a) {
      const list = this.#all.get(name) ?? [];
      if (!list.length && name === "error") throw a[0];
      list.forEach(fn => fn.apply(this, a));
      return list.length > 0;
    }
    listenerCount(name) { return (this.#all.get(name) ?? []).length; }
  }
  EventEmitter.prototype.addListener = EventEmitter.prototype.on;
  EventEmitter.prototype.removeListener = EventEmitter.prototype.off;

  // ---------- path ----------
  const normalize = p => {
    const out = [];
    for (const part of p.split("/")) {
      if (part === "..") { if (out.length && out.at(-1) !== "..") out.pop(); else if (!p.startsWith("/")) out.push(".."); }
      else if (part && part !== ".") out.push(part);
    }
    return (p.startsWith("/") ? "/" : "") + out.join("/") || ".";
  };
  const path = {
    sep: "/",
    normalize,
    join: (...parts) => normalize(parts.filter(Boolean).join("/")),
    resolve: (...parts) => normalize(parts.reduce((a, b) => b.startsWith("/") ? b : a + "/" + b, "/app")),
    basename: (p, end = "") => { const b = p.replace(/\/+$/, "").split("/").pop(); return end && b !== end && b.endsWith(end) ? b.slice(0, -end.length) : b; },
    dirname: p => { const i = p.lastIndexOf("/"); return i < 0 ? "." : p.slice(0, i) || "/"; },
    extname: p => /[^/.][^/]*?(\.[^./]*)$/.exec(p.split("/").pop())?.[1] ?? "",
    isAbsolute: p => p.startsWith("/"),
  };
  path.parse = p => { const base = path.basename(p), ext = path.extname(p); return { root: p.startsWith("/") ? "/" : "", dir: p.includes("/") ? path.dirname(p) : "", base, ext, name: base.slice(0, base.length - ext.length) }; };

  // ---------- fs ----------
  const disk = new Map([["/", null], ["/app", null]]); // null คือโฟลเดอร์
  const fail = (code, text, call, p) => Object.assign(new Error(`${code}: ${text}, ${call} '${p}'`), { code, syscall: call, path: p });
  const at = p => path.resolve(String(p));
  const parentOk = (p, call) => { if (disk.get(path.dirname(at(p))) !== null) throw fail("ENOENT", "no such file or directory", call, p); };
  const inside = dir => [...disk.keys()].filter(k => k.startsWith(dir === "/" ? "/" : dir + "/") && k !== dir);
  const encodingOf = o => typeof o === "string" ? o : o?.encoding;
  const sync = {
    existsSync: p => disk.has(at(p)),
    readFileSync(p, options) {
      const data = disk.get(at(p));
      if (data === undefined) throw fail("ENOENT", "no such file or directory", "open", p);
      if (data === null) throw Object.assign(new Error("EISDIR: illegal operation on a directory, read"), { code: "EISDIR" });
      return encodingOf(options) ? data : new Buffer(data);
    },
    writeFileSync(p, data, options) {
      parentOk(p, "open");
      if (options?.flag === "wx" && disk.has(at(p))) throw fail("EEXIST", "file already exists", "open", p);
      disk.set(at(p), String(data));
    },
    appendFileSync(p, data) { parentOk(p, "open"); disk.set(at(p), (disk.get(at(p)) ?? "") + data); },
    mkdirSync(p, options) {
      if (disk.has(at(p))) { if (options?.recursive) return; throw fail("EEXIST", "file already exists", "mkdir", p); }
      if (options?.recursive) sync.mkdirSync(path.dirname(at(p)), options);
      parentOk(p, "mkdir");
      disk.set(at(p), null);
    },
    readdirSync(p) {
      if (disk.get(at(p)) !== null) throw fail(disk.has(at(p)) ? "ENOTDIR" : "ENOENT", disk.has(at(p)) ? "not a directory" : "no such file or directory", "scandir", p);
      return inside(at(p)).filter(k => path.dirname(k) === at(p)).map(k => path.basename(k)).sort();
    },
    unlinkSync(p) { if (typeof disk.get(at(p)) !== "string") throw fail("ENOENT", "no such file or directory", "unlink", p); disk.delete(at(p)); },
    rmSync(p, options) {
      if (!disk.has(at(p))) { if (options?.force) return; throw fail("ENOENT", "no such file or directory", "lstat", p); }
      if (disk.get(at(p)) === null && !options?.recursive) throw Object.assign(new Error(`Path is a directory: rm returned EISDIR (is a directory) ${p}`), { code: "ERR_FS_EISDIR" });
      inside(at(p)).forEach(k => disk.delete(k));
      disk.delete(at(p));
    },
    renameSync(a, b) { const data = sync.readFileSync(a, "utf8"); sync.writeFileSync(b, data); disk.delete(at(a)); },
    copyFileSync(a, b) { sync.writeFileSync(b, sync.readFileSync(a, "utf8")); },
    statSync(p) {
      if (!disk.has(at(p))) throw fail("ENOENT", "no such file or directory", "stat", p);
      const data = disk.get(at(p));
      return { size: new TextEncoder().encode(data ?? "").length, isFile: () => data !== null, isDirectory: () => data === null };
    },
    accessSync(p) { if (!disk.has(at(p))) throw fail("ENOENT", "no such file or directory", "access", p); },
  };
  const promises = Object.fromEntries(Object.entries(sync).filter(([k]) => k !== "existsSync")
    .map(([k, fn]) => [k.slice(0, -4), (...a) => track(soon().then(() => fn(...a)))]));

  // Buffer เท่าที่บทเรียนใช้: แปลงเป็นข้อความ และต่อกัน
  class Buffer extends Uint8Array {
    constructor(data) { super(typeof data === "string" ? new TextEncoder().encode(data) : data); }
    static from(data) { return new Buffer(data); }
    static concat(list) { return new Buffer(list.flatMap(b => [...b])); }
    toString() { return new TextDecoder().decode(this); }
  }

  // ---------- http ----------
  const STATUS = { 200: "OK", 201: "Created", 204: "No Content", 301: "Moved Permanently", 302: "Found", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 422: "Unprocessable Entity", 429: "Too Many Requests", 500: "Internal Server Error" };
  const servers = new Map();
  class IncomingMessage extends EventEmitter {
    #body;
    constructor(method, url, headers, body) {
      super();
      Object.assign(this, { method, url, headers, socket: { remoteAddress: "127.0.0.1" } });
      this.#body = body;
    }
    setEncoding() {}
    on(name, fn) {
      super.on(name, fn);
      if (name === "end") track(soon().then(() => { if (this.#body) this.emit("data", new Buffer(this.#body)); this.emit("end"); }));
      return this;
    }
    async *[Symbol.asyncIterator]() { if (this.#body) yield new Buffer(this.#body); }
  }
  class ServerResponse extends EventEmitter {
    statusCode = 200;
    headersSent = false;
    #headers = {};
    #text = "";
    #done;
    constructor(done) { super(); this.#done = done; }
    #open(what) { if (this.headersSent) throw Object.assign(new Error(`Cannot ${what} headers after they are sent to the client`), { code: "ERR_HTTP_HEADERS_SENT" }); }
    setHeader(k, v) { this.#open("set"); this.#headers[k.toLowerCase()] = String(v); return this; }
    getHeader(k) { return this.#headers[k.toLowerCase()]; }
    writeHead(status, headers = {}) {
      this.#open("write");
      this.statusCode = status;
      for (const [k, v] of Object.entries(headers)) this.setHeader(k, v);
      this.headersSent = true;
      return this;
    }
    write(text) { this.headersSent = true; this.#text += text; return true; }
    end(text = "") {
      if (this.writableEnded) return this;
      this.headersSent = this.writableEnded = true;
      this.#text += text;
      this.#done(new Response([204, 304].includes(this.statusCode) ? null : this.#text, { status: this.statusCode, statusText: STATUS[this.statusCode], headers: this.#headers }));
      later(() => this.emit("finish"), 0);
      return this;
    }
  }
  function createServer(handler) {
    const server = new EventEmitter();
    if (handler) server.on("request", handler);
    let port;
    server.listen = (p, ...rest) => {
      port = Number(p);
      const ready = rest.find(a => typeof a === "function");
      const taken = servers.has(port);
      if (!taken) servers.set(port, server);
      later(() => {
        if (taken) server.emit("error", Object.assign(new Error(`listen EADDRINUSE: address already in use :::${port}`), { code: "EADDRINUSE", port }));
        else { ready?.(); server.emit("listening"); }
      }, 0);
      return server;
    };
    server.close = done => { if (servers.get(port) === server) servers.delete(port); if (done) later(done, 0); return server; };
    server.address = () => ({ port, address: "::", family: "IPv6" });
    return server;
  }
  function localFetch(input, init = {}) {
    const url = new URL(input);
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) return realFetch(input, init);
    return track((async () => {
      await soon();
      const server = servers.get(Number(url.port || 80));
      if (!server) throw new TypeError("fetch failed (ไม่มีเซิร์ฟเวอร์เปิดอยู่ที่พอร์ตนี้)");
      const headers = { host: url.host, ...Object.fromEntries(new Headers(init.headers)) };
      if (init.body !== undefined && !headers["content-type"]) headers["content-type"] = "text/plain;charset=UTF-8";
      let answered;
      const reply = new Promise(r => { answered = r; });
      server.emit("request", new IncomingMessage((init.method ?? "GET").toUpperCase(), url.pathname + url.search, headers, init.body), new ServerResponse(answered));
      const late = new Promise((_, reject) => later(() => reject(new Error("เซิร์ฟเวอร์ไม่ตอบกลับ อาจลืม res.end(), res.json() หรือ next()")), 2500));
      late.catch(() => {});
      return Promise.race([reply, late]);
    })());
  }

  // ---------- express ----------
  function Router() {
    const layers = [];
    const router = (req, res, done) => {
      let i = 0;
      const { path: startPath, params: startParams } = req;
      const next = error => {
        req.path = startPath;
        req.params = startParams;
        const layer = layers[i++];
        if (!layer) return done(error);
        const found = layer.test.exec(startPath);
        if (!found || (layer.method && layer.method !== req.method) || (layer.fn.length === 4) !== !!error) return next(error);
        req.params = { ...startParams, ...Object.fromEntries(Object.entries(found.groups ?? {}).filter(([k]) => k !== "rest").map(([k, v]) => [k, decodeURIComponent(v)])) };
        if (!layer.method) req.path = "/" + (found.groups?.rest ?? "").replace(/^\//, "");
        try {
          const result = error ? layer.fn(error, req, res, next) : layer.fn(req, res, next);
          if (typeof result?.catch === "function") result.catch(next);
        } catch (e) {
          next(e);
        }
      };
      next();
    };
    const add = (method, route, fns) => {
      const body = route.replace(/\/$/, "").replace(/:(\w+)/g, "(?<$1>[^/]+)");
      const test = new RegExp(`^${body}${method ? "/?$" : "(?<rest>/.*)?$"}`);
      fns.flat().forEach(fn => {
        if (typeof fn !== "function") throw new TypeError("argument handler must be a function");
        layers.push({ method, test, fn });
      });
      return router;
    };
    router.use = (first, ...fns) => typeof first === "string" ? add(null, first, fns) : add(null, "", [first, ...fns]);
    for (const m of ["get", "post", "put", "patch", "delete"]) router[m] = (route, ...fns) => add(m.toUpperCase(), route, fns);
    router.all = (route, ...fns) => { ["GET", "POST", "PUT", "PATCH", "DELETE"].forEach(m => add(m, route, fns)); return router; };
    return router;
  }
  function express() {
    const router = Router();
    const app = (req, res) => {
      const url = new URL(req.url, "http://localhost");
      Object.assign(req, {
        path: url.pathname, originalUrl: req.url, params: {}, query: Object.fromEntries(url.searchParams),
        get: k => req.headers[k.toLowerCase()],
      });
      Object.assign(res, {
        status: c => { res.statusCode = c; return res; },
        set: (k, v) => res.setHeader(k, v),
        type: t => res.setHeader("content-type", t.includes("/") ? t : { json: "application/json", html: "text/html", text: "text/plain" }[t]),
        location: u => res.setHeader("location", u),
        json: v => { if (!res.getHeader("content-type")) res.setHeader("content-type", "application/json; charset=utf-8"); return res.end(JSON.stringify(v)); },
        send: v => {
          if (v !== null && typeof v === "object") return res.json(v);
          if (!res.getHeader("content-type")) res.setHeader("content-type", "text/html; charset=utf-8");
          return res.end(String(v ?? ""));
        },
        sendStatus: c => res.status(c).type("text").end(STATUS[c] ?? String(c)),
        redirect: (a, b) => res.status(b ? a : 302).location(b ?? a).end(),
      });
      router(req, res, error => {
        if (res.headersSent) return;
        if (error) res.status(error.status ?? error.statusCode ?? 500).send(`<pre>${error.stack ? `${error.name}: ${error.message}` : error}</pre>`);
        else res.status(404).send(`<pre>Cannot ${req.method} ${url.pathname}</pre>`);
      });
    };
    Object.setPrototypeOf(app, router);
    app.listen = (...a) => createServer(app).listen(...a);
    return app;
  }
  express.Router = Router;
  express.json = () => async (req, res, next) => {
    let text = "";
    for await (const chunk of req) text += chunk;
    if (!text || !/json/.test(req.headers["content-type"] ?? "")) return next();
    try { req.body = JSON.parse(text); } catch (e) { return next(Object.assign(e, { status: 400 })); }
    next();
  };

  // ---------- assert และ test ----------
  class AssertionError extends Error { name = "AssertionError"; code = "ERR_ASSERTION"; }
  const claim = (ok, message, text) => { if (!ok) throw message instanceof Error ? message : new AssertionError(message ?? text); };
  const assert = (v, m) => claim(v, m, "The expression evaluated to a falsy value");
  Object.assign(assert, {
    ok: assert,
    equal: (a, b, m) => claim(Object.is(a, b), m, `Expected values to be strictly equal:\n\n${inspect(a, 1)} !== ${inspect(b, 1)}\n`),
    notEqual: (a, b, m) => claim(!Object.is(a, b), m, `Expected "actual" to be strictly unequal to: ${inspect(b, 1)}`),
    deepEqual: (a, b, m) => claim(equal(a, b), m, `Expected values to be strictly deep-equal:\n${inspect(a, 1)}\n\nshould loosely deep-equal\n\n${inspect(b, 1)}`),
    match: (a, r, m) => claim(r.test(a), m, `The input did not match the regular expression ${r}. Input:\n\n${inspect(a, 1)}\n`),
    throws(fn, want) { let e; try { fn(); } catch (x) { e = x; } claim(e, null, "Missing expected exception."); if (want instanceof RegExp) claim(want.test(String(e)), null, `The error did not match ${want}`); },
    async rejects(p, want) { let e; try { await (typeof p === "function" ? p() : p); } catch (x) { e = x; } claim(e, null, "Missing expected rejection."); if (want instanceof RegExp) claim(want.test(String(e)), null, `The error did not match ${want}`); },
  });
  assert.strictEqual = assert.equal;
  assert.deepStrictEqual = assert.deepEqual;
  assert.strict = assert;
  const tests = { pass: 0, fail: 0 };
  let line = Promise.resolve(), level = 0;
  const test = (name, fn) => track(line = line.then(async () => {
    try { await fn({}); tests.pass++; write(`${"  ".repeat(level)}✔ ${name}\n`); }
    catch (e) { tests.fail++; write(`${"  ".repeat(level)}✖ ${name}\n${"  ".repeat(level + 1)}${e.name}: ${e.message.trim().replaceAll("\n", " ").replace(/\s+/g, " ")}\n`); }
  }));
  const describe = (name, fn) => { line = line.then(() => { write(`▶ ${name}\n`); level = 1; }); fn(); line = line.then(() => { level = 0; }); };
  Object.assign(test, { test, it: test, describe });

  const process = new EventEmitter();
  Object.assign(process, {
    argv: ["/usr/bin/node", "/app/main.js", ...args], env: {}, platform: "linux", version: "v24.0.0", exitCode: undefined, pid: 4242,
    cwd: () => "/app",
    stdout: { write: s => { write(String(s)); return true; } },
    exit(code) { if (code !== undefined) process.exitCode = code; throw Object.assign(new Error("exit"), { exit: true }); },
    memoryUsage: () => ({ heapUsed: 5e6, rss: 4e7 }), uptime: () => performance.now() / 1000,
  });

  const wrap = o => ({ default: o, ...o });
  const http = { createServer, STATUS_CODES: STATUS };
  const modules = {
    fs: wrap({ ...sync, promises }), "fs/promises": wrap(promises), path: wrap(path),
    events: { default: EventEmitter, EventEmitter }, http: wrap(http),
    assert: { default: assert, ...assert }, "assert/strict": { default: assert, ...assert },
    test: { default: test, test, it: test, describe },
    os: wrap({ EOL: "\n", platform: () => "linux", cpus: () => Array(4).fill({ model: "sim" }) }),
    process: wrap(process),
    // The browser hides crypto.randomUUID in this sandbox, so the id is put together from random bytes.
    crypto: wrap({ randomUUID() {
      const b = crypto.getRandomValues(new Uint8Array(16));
      b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
      return [...b].map(x => x.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
    } }),
    url: wrap({ URL, URLSearchParams, fileURLToPath: u => new URL(u).pathname }),
    "timers/promises": { setTimeout: (ms, v) => track(new Promise(r => later(r, ms, v))) },
  };
  return {
    process, Buffer, fetch: localFetch, disk, tests, busy: () => pendingJobs.size > 0,
    load(name) {
      if (name === "express") return { default: express, Router };
      return modules[name.replace(/^node:/, "")];
    },
    // ให้ตัวตรวจโจทย์ยิงคำขอเข้าเซิร์ฟเวอร์ที่เปิดล่าสุด
    async request(method, target, body, headers = {}) {
      const port = [...servers.keys()].at(-1);
      if (!port) throw new Wrong("ยังไม่มีเซิร์ฟเวอร์เปิดอยู่ ต้องเรียก listen");
      const json = body !== undefined && typeof body !== "string";
      const r = await localFetch(`http://localhost:${port}${target}`, { method, body: json ? JSON.stringify(body) : body, headers: { ...(json ? { "content-type": "application/json" } : {}), ...headers } });
      const text = await r.text();
      let data;
      try { data = JSON.parse(text); } catch {}
      return { status: r.status, headers: Object.fromEntries(r.headers), text, json: data };
    },
  };
}
