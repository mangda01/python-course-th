// Terminal และ Git จำลอง ทุกอย่างอยู่ในหน่วยความจำ เริ่มจากโฟลเดอร์ว่าง /home/dev ทุกครั้งที่รัน
// shortcut: มีเฉพาะคำสั่งที่บทเรียนใช้ ถ้าเพิ่มคำสั่งต้องเทียบผลกับ bash และ git จริง
const HOME = "/home/dev";
class Wrong extends Error {}
class Fail extends Error { constructor(message, code = 1) { super(message); this.code = code; } }

let fs, cwd, repos, hosted, clock, env;
function reset() {
  fs = new Map([["/", null], ["/home", null], [HOME, null]]);
  cwd = HOME;
  repos = new Map();
  hosted = new Map();
  clock = 0;
  env = { "user.name": "Dev", "user.email": "dev@example.com", "init.defaultbranch": "main" };
}

// ---------- ไฟล์ ----------
const abs = p => {
  const parts = [];
  if (p === "~" || p.startsWith("~/")) p = HOME + p.slice(1);
  for (const x of (p.startsWith("/") ? p : cwd + "/" + p).split("/")) if (x === "..") parts.pop(); else if (x && x !== ".") parts.push(x);
  return "/" + parts.join("/");
};
const parent = p => p.slice(0, p.lastIndexOf("/")) || "/";
const base = p => p.split("/").pop();
const isDir = p => fs.get(p) === null;
const isFile = p => typeof fs.get(p) === "string";
const under = dir => [...fs.keys()].filter(k => k !== dir && k.startsWith(dir === "/" ? "/" : dir + "/"));
const children = dir => under(dir).filter(k => parent(k) === dir).map(base).sort((a, b) => a.localeCompare(b, "en"));
function mkdirs(p) { if (!fs.has(p)) { mkdirs(parent(p)); fs.set(p, null); } }
function put(p, text) { mkdirs(parent(p)); fs.set(p, text); }
function remove(p) { under(p).forEach(k => fs.delete(k)); fs.delete(p); for (const r of repos.keys()) if (!fs.has(r + "/.git")) repos.delete(r); }
const linesOf = text => text === "" ? [] : text.replace(/\n$/, "").split("\n");

// ---------- เทียบบรรทัด ----------
function matchLines(a, b) {
  const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const map = Array(n).fill(-1);
  for (let i = 0, j = 0; i < n && j < m;) if (a[i] === b[j]) map[i++] = j++; else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++;
  return map;
}
function editsOf(a, b) {
  const map = matchLines(a, b), out = [];
  let j = 0;
  a.forEach((line, i) => {
    if (map[i] < 0) return out.push(["-", line]);
    while (j < map[i]) out.push(["+", b[j++]]);
    out.push([" ", line]);
    j++;
  });
  while (j < b.length) out.push(["+", b[j++]]);
  return out;
}
function merge3(origin, ours, theirs, name) {
  const [o, a, b] = [origin, ours, theirs].map(linesOf), toA = matchLines(o, a), toB = matchLines(o, b), out = [];
  let i = 0, x = 0, y = 0, conflict = false;
  while (i < o.length || x < a.length || y < b.length) {
    if (i < o.length && toA[i] === x && toB[i] === y) { out.push(o[i]); i++; x++; y++; continue; }
    let j = i;
    while (j < o.length && (toA[j] < 0 || toB[j] < 0)) j++;
    const nx = j < o.length ? toA[j] : a.length, ny = j < o.length ? toB[j] : b.length;
    const [old, mine, other] = [o.slice(i, j), a.slice(x, nx), b.slice(y, ny)], text = l => l.join("\n");
    if (text(mine) === text(old)) out.push(...other);
    else if (text(other) === text(old) || text(mine) === text(other)) out.push(...mine);
    else { conflict = true; out.push("<<<<<<< HEAD", ...mine, "=======", ...other, `>>>>>>> ${name}`); }
    [i, x, y] = [j, nx, ny];
  }
  return { text: out.length ? out.join("\n") + "\n" : "", conflict };
}

// ---------- Git ----------
const hash = text => {
  let out = "";
  for (let s = 0; s < 5; s++) {
    let h = 2166136261 ^ (s * 99991);
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    out += ((h ^ (h >>> 13)) >>> 0).toString(16).padStart(8, "0");
  }
  return out;
};
const short = h => h.slice(0, 7);
const dateOf = t => {
  const d = new Date(Date.UTC(2026, 0, 5, 9, 0) + t * 60000).toUTCString().split(/[ ,]+/);
  return `${d[0]} ${d[2]} ${Number(d[1])} ${d[4]} ${d[3]} +0700`;
};
function repoAt() {
  for (let p = cwd; ; p = parent(p)) {
    if (repos.has(p)) return repos.get(p);
    if (p === "/") throw new Fail("fatal: not a git repository (or any of the parent directories): .git", 128);
  }
}
function newRepo(root) {
  fs.set(root + "/.git", null);
  const r = { root, commits: new Map(), branches: new Map(), head: env["init.defaultbranch"], detached: null, index: new Map(), stash: [], remotes: new Map(), tracking: new Map(), upstream: new Map(), tags: new Map(), merging: null, conflicts: new Set() };
  repos.set(root, r);
  return r;
}
const headOf = r => r.detached ?? r.branches.get(r.head);
const treeOf = (r, h) => h ? r.commits.get(h).tree : new Map();
function moveHead(r, h) { if (r.detached) r.detached = h; else r.branches.set(r.head, h); }

function ignored(r, path) {
  const rules = linesOf(fs.get(r.root + "/.gitignore") ?? "").map(l => l.trim()).filter(l => l && !l.startsWith("#"));
  let result = false;
  for (let rule of rules) {
    const keep = rule.startsWith("!");
    if (keep) rule = rule.slice(1);
    const onlyDir = rule.endsWith("/"), fixed = rule.replace(/\/$/, "").includes("/");
    const body = rule.replace(/^\/|\/$/g, "").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*/g, "\0").replace(/\*/g, "[^/]*").replace(/\0/g, ".*").replace(/\?/g, "[^/]");
    if (new RegExp(`${fixed ? "^" : "(^|/)"}${body}${onlyDir ? "/" : "(/|$)"}`).test(path)) result = !keep;
  }
  return result;
}
function workOf(r) {
  const work = new Map();
  for (const k of under(r.root)) {
    const path = k.slice(r.root.length + 1);
    if (isFile(k) && !path.startsWith(".git/") && (r.index.has(path) || !ignored(r, path))) work.set(path, fs.get(k));
  }
  return work;
}
const changesBetween = (a, b) => [...new Set([...a.keys(), ...b.keys()])].sort().filter(p => a.get(p) !== b.get(p))
  .map(p => ({ path: p, kind: !a.has(p) ? "A" : !b.has(p) ? "D" : "M", old: a.get(p) ?? "", now: b.get(p) ?? "" }));
function look(r) {
  const work = workOf(r), staged = changesBetween(treeOf(r, headOf(r)), r.index).filter(c => !r.conflicts.has(c.path));
  const tracked = new Map([...work].filter(([p]) => r.index.has(p)));
  const unstaged = changesBetween(r.index, tracked).filter(c => !r.conflicts.has(c.path));
  const fresh = [...work.keys()].filter(p => !r.index.has(p) && !r.conflicts.has(p));
  const untracked = [...new Set(fresh.map(p => {
    const parts = p.split("/");
    for (let i = 1; i < parts.length; i++) { const dir = parts.slice(0, i).join("/") + "/"; if (![...r.index.keys()].some(k => k.startsWith(dir))) return dir; }
    return p;
  }))].sort();
  return { work, staged, unstaged, fresh, untracked };
}
function setTree(r, tree, from = treeOf(r, headOf(r))) {
  for (const p of from.keys()) if (!tree.has(p)) { fs.delete(`${r.root}/${p}`); for (let d = parent(`${r.root}/${p}`); d !== r.root && !under(d).length; d = parent(d)) fs.delete(d); }
  for (const [p, text] of tree) put(`${r.root}/${p}`, text);
  r.index = new Map(tree);
}
function ancestors(r, h) {
  const seen = new Set(), todo = [h];
  while (todo.length) { const x = todo.pop(); if (x && !seen.has(x)) { seen.add(x); todo.push(...r.commits.get(x).parents); } }
  return seen;
}
const history = (r, starts) => [...new Set(starts.flatMap(h => [...ancestors(r, h)]))].map(h => r.commits.get(h)).sort((a, b) => b.time - a.time);
function mergeBase(r, a, b) { const mine = ancestors(r, a); return history(r, [b]).find(c => mine.has(c.hash))?.hash; }
function resolveRef(r, name) {
  const m = /^(.*?)((?:~\d*|\^)*)$/.exec(name);
  let h = m[1] === "HEAD" || m[1] === "@" ? headOf(r) : r.branches.get(m[1]) ?? r.tags.get(m[1]) ?? r.tracking.get(m[1])
    ?? (/^[0-9a-f]{4,}$/.test(m[1]) ? [...r.commits.keys()].find(k => k.startsWith(m[1])) : undefined);
  for (const step of m[2].match(/~\d*|\^/g) ?? []) for (let n = step === "^" || step === "~" ? 1 : Number(step.slice(1)); n > 0 && h; n--) h = r.commits.get(h).parents[0];
  return h;
}
function need(r, name) { const h = resolveRef(r, name); if (!h) throw new Fail(`fatal: ambiguous argument '${name}': unknown revision or path not in the working tree.`, 128); return h; }
function commit(r, tree, message, parents, time = ++clock) {
  const h = hash(JSON.stringify([[...tree], message, parents, time]));
  r.commits.set(h, { hash: h, tree: new Map(tree), message, parents, time, author: `${env["user.name"]} <${env["user.email"]}>` });
  return h;
}
const counts = changes => {
  let plus = 0, minus = 0;
  for (const c of changes) for (const [k] of editsOf(linesOf(c.old), linesOf(c.now))) { if (k === "+") plus++; if (k === "-") minus++; }
  const s = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  return ` ${s(changes.length, "file")} changed` + (plus || !minus ? `, ${s(plus, "insertion")}(+)` : "") + (minus || !plus ? `, ${s(minus, "deletion")}(-)` : "");
};
const statText = changes => [
  ...changes.map(c => { const e = editsOf(linesOf(c.old), linesOf(c.now)), p = e.filter(x => x[0] === "+").length, m = e.filter(x => x[0] === "-").length; return ` ${c.path} | ${p + m} ${"+".repeat(p)}${"-".repeat(m)}`; }),
  counts(changes),
  ...changes.filter(c => c.kind !== "M").map(c => ` ${c.kind === "A" ? "create" : "delete"} mode 100644 ${c.path}`)].join("\n");
function diffText(changes) {
  return changes.map(c => {
    const edits = editsOf(linesOf(c.old), linesOf(c.now)), hot = edits.flatMap((e, i) => e[0] === " " ? [] : [i]), blocks = [];
    for (const i of hot) { const last = blocks.at(-1); if (last && i - 3 <= last[1] + 1) last[1] = Math.min(edits.length - 1, i + 3); else blocks.push([Math.max(0, i - 3), Math.min(edits.length - 1, i + 3)]); }
    const head = `diff --git a/${c.path} b/${c.path}\n` + (c.kind === "A" ? "new file mode 100644\n" : c.kind === "D" ? "deleted file mode 100644\n" : "") + `--- ${c.kind === "A" ? "/dev/null" : "a/" + c.path}\n+++ ${c.kind === "D" ? "/dev/null" : "b/" + c.path}`;
    return [head, ...blocks.map(([from, to]) => {
      const before = k => edits.slice(0, from).filter(e => e[0] !== k).length, size = k => edits.slice(from, to + 1).filter(e => e[0] !== k).length;
      const range = k => { const n = size(k), at = before(k) + (n ? 1 : 0); return n === 1 ? `${at}` : `${at},${n}`; };
      return `@@ -${range("+")} +${range("-")} @@\n` + edits.slice(from, to + 1).map(e => e.join("")).join("\n");
    })].join("\n");
  }).join("\n");
}
function decorate(r, h) {
  const names = [];
  if (r.detached === h) names.push("HEAD");
  for (const [n, x] of r.branches) if (x === h) names[!r.detached && n === r.head ? "unshift" : "push"](!r.detached && n === r.head ? `HEAD -> ${n}` : n);
  for (const [n, x] of r.tags) if (x === h) names.push(`tag: ${n}`);
  for (const [n, x] of r.tracking) if (x === h) names.push(n);
  return names.length ? ` (${names.join(", ")})` : "";
}
function graph(list, text) {
  let cols = [];
  const out = [];
  for (const c of list) {
    if (!cols.includes(c.hash)) cols.push(c.hash);
    const at = cols.indexOf(c.hash);
    const twins = cols.map((h, i) => i).filter(i => i > at && cols[i] === c.hash);
    if (twins.length) { out.push("|/"); cols = cols.filter((h, i) => !twins.includes(i)); }
    out.push(cols.map((h, i) => i === at ? "*" : "|").join(" ") + " " + text(c));
    const extra = c.parents[1] && !cols.includes(c.parents[1]);
    if (c.parents.length) cols[at] = c.parents[0]; else cols.splice(at, 1);
    if (extra) { cols.splice(at + 1, 0, c.parents[1]); out.push("|\\"); }
  }
  return out.join("\n");
}
const branchLine = r => r.detached ? `HEAD detached at ${short(r.detached)}` : `On branch ${r.head}`;
function distance(r, a, b) { const x = ancestors(r, a), y = ancestors(r, b); return [[...x].filter(h => !y.has(h)).length, [...y].filter(h => !x.has(h)).length]; }
function trackingText(r) {
  const up = !r.detached && r.upstream.get(r.head), theirs = up && r.tracking.get(up);
  if (!theirs || !headOf(r)) return "";
  const [ahead, behind] = distance(r, headOf(r), theirs), s = n => `${n} commit${n === 1 ? "" : "s"}`;
  if (ahead && behind) return `Your branch and '${up}' have diverged,\nand have ${ahead} and ${behind} different commits each, respectively.\n  (use "git pull" if you want to integrate the remote branch with yours)\n`;
  if (ahead) return `Your branch is ahead of '${up}' by ${s(ahead)}.\n  (use "git push" to publish your local commits)\n`;
  if (behind) return `Your branch is behind '${up}' by ${s(behind)}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)\n`;
  return `Your branch is up to date with '${up}'.\n`;
}
function statusText(r, brief) {
  const { staged, unstaged, untracked } = look(r);
  if (brief) {
    const flags = new Map();
    staged.forEach(c => flags.set(c.path, c.kind + " "));
    unstaged.forEach(c => flags.set(c.path, (flags.get(c.path)?.[0] ?? " ") + c.kind));
    r.conflicts.forEach(p => flags.set(p, "UU"));
    return [...[...flags].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([p, f]) => `${f} ${p}`), ...untracked.map(p => `?? ${p}`)].join("\n");
  }
  const word = { A: "new file:   ", M: "modified:   ", D: "deleted:    " };
  let out = branchLine(r) + "\n" + trackingText(r);
  if (!headOf(r)) out += "\nNo commits yet\n";
  if (r.conflicts.size) out += `You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)\n`;
  else if (r.merging) out += `All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)\n`;
  if (staged.length) out += `\nChanges to be committed:\n  (use "git ${headOf(r) ? "restore --staged" : "rm --cached"} <file>..." to unstage)\n${staged.map(c => `\t${word[c.kind]}${c.path}\n`).join("")}`;
  if (r.conflicts.size) out += `\nUnmerged paths:\n  (use "git add <file>..." to mark resolution)\n${[...r.conflicts].map(p => `\tboth modified:   ${p}\n`).join("")}`;
  if (unstaged.length) out += `\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n${unstaged.map(c => `\t${word[c.kind]}${c.path}\n`).join("")}`;
  if (untracked.length) out += `\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n${untracked.map(p => `\t${p}\n`).join("")}`;
  if (r.conflicts.size && !staged.length) out += `\nno changes added to commit (use "git add" and/or "git commit -a")`;
  if (!staged.length && !r.conflicts.size && !r.merging) {
    if (unstaged.length) out += `\nno changes added to commit (use "git add" and/or "git commit -a")`;
    else if (untracked.length) out += `\nnothing added to commit but untracked files present (use "git add" to track)`;
    else out += headOf(r) ? "nothing to commit, working tree clean" : `\nnothing to commit (create/copy files and use "git add" to track)`;
  }
  return out;
}
function select(r, args, pool, what = "pathspec") {
  const chosen = new Set();
  for (const a of args) {
    const p = abs(a), rel = p === r.root ? "" : p.slice(r.root.length + 1), hits = pool.filter(x => rel === "" || x === rel || x.startsWith(rel + "/"));
    if (!hits.length && rel !== "") throw new Fail(`${what === "pathspec" ? "fatal" : "error"}: pathspec '${a}' did not match any file${what === "pathspec" ? "s" : "(s) known to git"}`, 128);
    hits.forEach(h => chosen.add(h));
  }
  return chosen;
}
function guardSwitch(r, target, verb) {
  const now = treeOf(r, headOf(r)), work = workOf(r);
  const lost = changesBetween(now, target).map(c => c.path).filter(p => (work.has(p) && work.get(p) !== now.get(p) && work.get(p) !== target.get(p)) || (r.index.get(p) !== now.get(p) && r.index.get(p) !== target.get(p)));
  if (lost.length) throw new Fail(`error: Your local changes to the following files would be overwritten by ${verb}:\n${lost.map(p => `\t${p}\n`).join("")}Please commit your changes or stash them before you ${verb === "merge" ? "merge" : "switch branches"}.\nAborting`);
}
function goTo(r, h, branch) {
  const now = treeOf(r, headOf(r)), target = treeOf(r, h);
  guardSwitch(r, target, "checkout");
  for (const c of changesBetween(now, target)) {
    if (target.has(c.path)) { put(`${r.root}/${c.path}`, target.get(c.path)); r.index.set(c.path, target.get(c.path)); } else { fs.delete(`${r.root}/${c.path}`); r.index.delete(c.path); }
  }
  if (branch) { r.head = branch; r.detached = null; } else r.detached = h;
}
function mergeInto(r, theirs, label, message) {
  const ours = headOf(r);
  if (ancestors(r, ours).has(theirs)) return "Already up to date.";
  const tree = treeOf(r, theirs);
  guardSwitch(r, tree, "merge");
  if (ancestors(r, theirs).has(ours)) {
    const changes = changesBetween(treeOf(r, ours), tree);
    setTree(r, tree);
    moveHead(r, theirs);
    return `Updating ${short(ours)}..${short(theirs)}\nFast-forward\n${statText(changes)}`;
  }
  return threeWay(r, treeOf(r, mergeBase(r, ours, theirs)), treeOf(r, ours), tree, label, { theirs, message });
}
function threeWay(r, origin, mine, other, label, merging) {
  const result = new Map(mine), auto = [], clash = [];
  for (const p of [...new Set([...mine.keys(), ...other.keys()])].sort()) {
    const [o, a, b] = [origin.get(p), mine.get(p), other.get(p)];
    if (a === b || b === o) continue;
    if (a === o) { if (b === undefined) result.delete(p); else result.set(p, b); continue; }
    const { text, conflict } = merge3(o ?? "", a ?? "", b ?? "", label);
    auto.push(`Auto-merging ${p}`);
    result.set(p, text);
    if (conflict) { clash.push(p); auto.push(`CONFLICT (${o === undefined ? "add/add" : "content"}): Merge conflict in ${p}`); }
  }
  const before = treeOf(r, headOf(r));
  setTree(r, result, before);
  if (clash.length) {
    r.conflicts = new Set(clash);
    r.merging = merging;
    throw new Fail([...auto, "Automatic merge failed; fix conflicts and then commit the result."].join("\n"));
  }
  if (!merging) return auto.join("\n");
  moveHead(r, commit(r, result, merging.message, [headOf(r), merging.theirs]));
  return [...auto, "Merge made by the 'ort' strategy.", statText(changesBetween(before, result))].join("\n");
}
const hostOf = url => { if (!hosted.has(url)) hosted.set(url, { commits: new Map(), branches: new Map() }); return hosted.get(url); };
function fetchAll(r, name = "origin") {
  const url = r.remotes.get(name);
  if (!url) throw new Fail(`fatal: '${name}' does not appear to be a git repository\nfatal: Could not read from remote repository.`, 128);
  const host = hostOf(url), news = [];
  host.commits.forEach((c, h) => r.commits.set(h, c));
  for (const [b, h] of host.branches) {
    const ref = `${name}/${b}`, old = r.tracking.get(ref);
    if (old !== h) news.push(old ? `   ${short(old)}..${short(h)}  ${b} -> ${ref}` : ` * [new branch]      ${b} -> ${ref}`);
    r.tracking.set(ref, h);
  }
  return news.length ? `From ${url.replace(/\.git$/, "")}\n${news.join("\n")}` : "";
}

const GIT = {
  init(args) {
    const name = args.find((a, i) => !a.startsWith("-") && args[i - 1] !== "-b"), root = name ? abs(name) : cwd;
    if (repos.has(root)) return `Reinitialized existing Git repository in ${root}/.git/`;
    mkdirs(root);
    const r = newRepo(root);
    if (args.includes("-b")) r.head = args[args.indexOf("-b") + 1];
    return `Initialized empty Git repository in ${root}/.git/`;
  },
  config(args) {
    const [key, value] = args.filter(a => !a.startsWith("--"));
    if (args.includes("--list")) return Object.entries(env).map(e => e.join("=")).join("\n");
    if (value !== undefined) { env[key.toLowerCase()] = value; return ""; }
    if (env[key.toLowerCase()] === undefined) throw new Fail("");
    return env[key.toLowerCase()];
  },
  status(args) { return statusText(repoAt(), args.some(a => ["-s", "--short", "--porcelain"].includes(a))); },
  add(args) {
    const r = repoAt(), { work } = look(r);
    if (!args.length) throw new Fail("Nothing specified, nothing added.\nhint: Maybe you wanted to say 'git add .'?", 0);
    const pool = [...new Set([...work.keys(), ...r.index.keys()])], all = args.some(a => a === "-A" || a === "--all"), names = args.filter(a => !a.startsWith("-"));
    const blocked = names.filter(a => isFile(abs(a)) && !work.has(abs(a).slice(r.root.length + 1)));
    if (blocked.length) throw new Fail(`The following paths are ignored by one of your .gitignore files:\n${blocked.join("\n")}\nhint: Use -f if you really want to add them.`);
    for (const p of all ? pool : select(r, names, pool)) {
      if (work.has(p)) r.index.set(p, work.get(p)); else r.index.delete(p);
      r.conflicts.delete(p);
    }
    return "";
  },
  commit(args) {
    const r = repoAt(), flags = args.filter(a => /^-[a-z]+$/.test(a)).join(""), amend = args.includes("--amend");
    const at = args.findIndex(a => /^-[a-z]*m$/.test(a) || a === "--message");
    let message = at < 0 ? undefined : args[at + 1];
    if (r.conflicts.size) throw new Fail("error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add/rm <file>'\nfatal: Exiting because of an unresolved conflict.", 128);
    if (flags.includes("a")) { const { work } = look(r); for (const p of [...r.index.keys()]) if (work.has(p)) r.index.set(p, work.get(p)); else r.index.delete(p); }
    const old = headOf(r), last = r.commits.get(old);
    if (message === undefined) message = amend ? last.message : r.merging?.message;
    if (message === undefined) throw new Fail("error: ต้องใส่ข้อความด้วย -m เพราะหน้าฝึกนี้เปิดโปรแกรมแก้ข้อความไม่ได้");
    if (!message.trim()) throw new Fail("Aborting commit due to empty commit message.");
    const parents = amend ? last.parents : [old, r.merging?.theirs].filter(Boolean), before = treeOf(r, parents[0]);
    const changes = changesBetween(before, r.index);
    if (!changes.length && !r.merging && !amend) throw new Fail(statusText(r));
    moveHead(r, commit(r, r.index, message, parents));
    const merged = r.merging;
    r.merging = null;
    return `[${r.detached ? "detached HEAD" : r.head}${parents.length || amend ? "" : " (root-commit)"} ${short(headOf(r))}] ${message.split("\n")[0]}` + (merged ? "" : `\n${counts(changes)}${changes.filter(c => c.kind !== "M").map(c => `\n ${c.kind === "A" ? "create" : "delete"} mode 100644 ${c.path}`).join("")}`);
  },
  log(args) {
    const r = repoAt(), names = args.filter((a, i) => !a.startsWith("-") && args[i - 1] !== "-n");
    if (!headOf(r) && !names.length) throw new Fail(`fatal: your current branch '${r.head}' does not have any commits yet`, 128);
    let list;
    const range = names[0]?.split("..");
    if (range?.length === 2) { const skip = ancestors(r, need(r, range[0] || "HEAD")); list = history(r, [need(r, range[1] || "HEAD")]).filter(c => !skip.has(c.hash)); }
    else {
      const file = names.find(n => !resolveRef(r, n) && n !== "--");
      const starts = args.includes("--all") ? [headOf(r), ...r.branches.values(), ...r.tracking.values()].filter(Boolean) : [names[0] && names[0] !== file ? need(r, names[0]) : headOf(r)];
      list = history(r, starts);
      if (file) {
        const path = abs(file).slice(r.root.length + 1);
        list = list.filter(c => c.tree.get(path) !== treeOf(r, c.parents[0]).get(path));
        if (!list.length) need(r, file);
      }
    }
    const max = Number(args.map(a => /^-n?(\d+)$/.exec(a)?.[1]).find(Boolean) ?? args[args.indexOf("-n") + 1]);
    if (args.some(a => /^-(n|n?\d+)$/.test(a))) list = list.slice(0, max);
    const format = args.find(a => /^--(format|pretty)=/.test(a))?.split("=").slice(1).join("=");
    const fill = f => c => f.replace(/%(h|H|s|an|d)/g, (m, k) => ({ h: short(c.hash), H: c.hash, s: c.message.split("\n")[0], an: c.author.split(" <")[0], d: decorate(r, c.hash) }[k]));
    const line = format && format !== "oneline" ? fill(format.replace(/^t?format:/, "")) : args.includes("--oneline") || format ? c => `${short(c.hash)}${decorate(r, c.hash)} ${c.message.split("\n")[0]}` : null;
    if (args.includes("--graph")) return graph(list, line ?? (c => `${short(c.hash)}${decorate(r, c.hash)} ${c.message}`));
    if (line) return list.map(line).join("\n");
    return list.map(c => `commit ${c.hash}${decorate(r, c.hash)}\n${c.parents.length > 1 ? `Merge: ${c.parents.map(short).join(" ")}\n` : ""}Author: ${c.author}\nDate:   ${dateOf(c.time)}\n\n${c.message.replace(/^/gm, "    ")}`).join("\n\n");
  },
  diff(args) {
    const r = repoAt(), { staged, unstaged } = look(r), names = args.filter(a => !a.startsWith("-"));
    const refs = names.flatMap(n => n.split("..")).filter(n => resolveRef(r, n)), paths = names.filter(n => !n.includes("..") && !resolveRef(r, n));
    let changes = args.some(a => a === "--staged" || a === "--cached") ? staged : refs.length ? changesBetween(treeOf(r, need(r, refs[0])), refs[1] ? treeOf(r, need(r, refs[1])) : new Map([...workOf(r)].filter(([p]) => r.index.has(p)))) : unstaged;
    if (paths.length) changes = changes.filter(c => paths.some(p => c.path === abs(p).slice(r.root.length + 1)));
    return args.includes("--name-only") ? changes.map(c => c.path).join("\n") : diffText(changes);
  },
  show(args) {
    const r = repoAt(), name = args.find(a => !a.startsWith("-")) ?? "HEAD";
    if (name.includes(":")) { const [ref, path] = name.split(":"), text = treeOf(r, need(r, ref)).get(path); if (text === undefined) throw new Fail(`fatal: path '${path}' does not exist in '${ref}'`, 128); return text.replace(/\n$/, ""); }
    const c = r.commits.get(need(r, name));
    return GIT.log([c.hash, "-1"]) + "\n\n" + diffText(changesBetween(treeOf(r, c.parents[0]), c.tree));
  },
  branch(args) {
    const r = repoAt(), names = args.filter(a => !a.startsWith("-")), flag = args.find(a => /^-[a-zA-Z]+$/.test(a));
    if (args.includes("--show-current")) return r.detached ? "" : r.head;
    if (flag === "-d" || flag === "-D") return names.map(n => {
      if (!r.branches.has(n)) throw new Fail(`error: branch '${n}' not found`);
      if (n === r.head && !r.detached) throw new Fail(`error: cannot delete branch '${n}' used by worktree at '${r.root}'`);
      const h = r.branches.get(n);
      if (flag === "-d" && !ancestors(r, headOf(r)).has(h)) throw new Fail(`error: the branch '${n}' is not fully merged\nhint: If you are sure you want to delete it, run 'git branch -D ${n}'`);
      r.branches.delete(n);
      return `Deleted branch ${n} (was ${short(h)}).`;
    }).join("\n");
    if (flag === "-m" || flag === "-M") {
      const [from, to] = names.length > 1 ? names : [r.head, names[0]];
      if (r.branches.has(from)) { r.branches.set(to, r.branches.get(from)); if (from !== to) r.branches.delete(from); }
      if (r.head === from) r.head = to;
      return "";
    }
    if (names.length) {
      if (r.branches.has(names[0])) throw new Fail(`fatal: a branch named '${names[0]}' already exists`, 128);
      if (!headOf(r)) throw new Fail(`fatal: not a valid object name: '${r.head}'`, 128);
      r.branches.set(names[0], need(r, names[1] ?? "HEAD"));
      return "";
    }
    const local = [...r.branches.keys()].sort().map(n => (!r.detached && n === r.head ? "* " : "  ") + n);
    if (r.detached) local.unshift(`* (HEAD detached at ${short(r.detached)})`);
    const remote = [...r.tracking.keys()].sort();
    return [...(flag === "-r" ? [] : local), ...(flag === "-a" ? remote.map(n => `  remotes/${n}`) : flag === "-r" ? remote.map(n => `  ${n}`) : [])].join("\n");
  },
  switch(args) {
    const r = repoAt(), create = args.includes("-c"), [name, from] = args.filter(a => !a.startsWith("-"));
    if (create) {
      if (r.branches.has(name)) throw new Fail(`fatal: a branch named '${name}' already exists`, 128);
      if (!headOf(r)) { r.head = name; return `Switched to a new branch '${name}'`; }
      const h = need(r, from ?? "HEAD");
      goTo(r, h, name);
      r.branches.set(name, h);
      return `Switched to a new branch '${name}'`;
    }
    if (!r.branches.has(name) && r.tracking.has(`origin/${name}`)) {
      goTo(r, r.tracking.get(`origin/${name}`), name);
      r.branches.set(name, r.tracking.get(`origin/${name}`));
      r.upstream.set(name, `origin/${name}`);
      return `branch '${name}' set up to track 'origin/${name}'.\nSwitched to a new branch '${name}'`;
    }
    if (args.includes("--detach")) { goTo(r, need(r, name)); return `HEAD is now at ${short(headOf(r))} ${r.commits.get(headOf(r)).message}`; }
    if (!r.branches.has(name)) throw new Fail(`fatal: invalid reference: ${name}`, 128);
    if (name === r.head && !r.detached) return `Already on '${name}'`;
    goTo(r, r.branches.get(name), name);
    return `Switched to branch '${name}'\n${trackingText(r)}`.trimEnd();
  },
  checkout(args) {
    const r = repoAt(), names = args.filter(a => !a.startsWith("-"));
    if (args.includes("-b")) return GIT.switch(["-c", ...names]);
    if (args.includes("--")) return GIT.restore(names);
    if (r.branches.has(names[0]) || r.tracking.has(`origin/${names[0]}`)) return GIT.switch(names);
    if (resolveRef(r, names[0])) return `Note: switching to '${names[0]}'.\n\nYou are in 'detached HEAD' state.\n\n${GIT.switch(["--detach", names[0]])}`;
    if (r.index.has(abs(names[0]).slice(r.root.length + 1))) return GIT.restore(names);
    throw new Fail(`error: pathspec '${names[0]}' did not match any file(s) known to git`);
  },
  restore(args) {
    const r = repoAt(), from = args.find(a => a.startsWith("--source="))?.slice(9), names = args.filter(a => !a.startsWith("-"));
    const staged = args.includes("--staged"), source = from ? treeOf(r, need(r, from)) : staged ? treeOf(r, headOf(r)) : r.index;
    if (!names.length) throw new Fail("fatal: you must specify path(s) to restore", 128);
    for (const p of select(r, names, [...new Set([...source.keys(), ...r.index.keys()])], "file")) {
      if (staged) { if (source.has(p)) r.index.set(p, source.get(p)); else r.index.delete(p); }
      if (!staged || args.includes("--worktree")) { if (source.has(p)) put(`${r.root}/${p}`, source.get(p)); else fs.delete(`${r.root}/${p}`); }
    }
    return "";
  },
  reset(args) {
    const r = repoAt(), mode = args.find(a => /^--(soft|mixed|hard)$/.test(a)) ?? "--mixed", names = args.filter(a => !a.startsWith("-"));
    if (names.length && !resolveRef(r, names[0])) return GIT.restore(["--staged", ...names]);
    const h = need(r, names[0] ?? "HEAD"), tree = treeOf(r, h);
    if (mode === "--hard") { setTree(r, tree, new Map([...r.index, ...treeOf(r, headOf(r))])); r.merging = null; r.conflicts.clear(); }
    if (mode === "--mixed") r.index = new Map(tree);
    moveHead(r, h);
    if (mode === "--hard") return `HEAD is now at ${short(h)} ${r.commits.get(h).message}`;
    const { unstaged } = look(r);
    return mode === "--mixed" && unstaged.length ? `Unstaged changes after reset:\n${unstaged.map(c => `${c.kind}\t${c.path}`).join("\n")}` : "";
  },
  revert(args) {
    const r = repoAt(), c = r.commits.get(need(r, args.find(a => !a.startsWith("-")))), message = `Revert "${c.message}"\n\nThis reverts commit ${c.hash}.`;
    const before = treeOf(r, headOf(r)), result = new Map(before), back = treeOf(r, c.parents[0]);
    for (const { path } of changesBetween(c.tree, back)) {
      const m = merge3(c.tree.get(path) ?? "", before.get(path) ?? "", back.get(path) ?? "", `parent of ${short(c.hash)}`);
      if (m.conflict) throw new Fail(`error: could not revert ${short(c.hash)}... ${c.message}`);
      if (back.has(path)) result.set(path, m.text); else result.delete(path);
    }
    setTree(r, result);
    moveHead(r, commit(r, result, message, [headOf(r)]));
    return `[${r.head} ${short(headOf(r))}] ${message.split("\n")[0]}\n${counts(changesBetween(before, result))}`;
  },
  "cherry-pick"(args) {
    const r = repoAt(), c = r.commits.get(need(r, args[0])), before = treeOf(r, headOf(r));
    threeWay(r, treeOf(r, c.parents[0]), before, c.tree, short(c.hash), null);
    moveHead(r, commit(r, r.index, c.message, [headOf(r)]));
    return `[${r.head} ${short(headOf(r))}] ${c.message}\n${counts(changesBetween(before, r.index))}`;
  },
  merge(args) {
    const r = repoAt();
    if (args.includes("--abort")) {
      if (!r.merging) throw new Fail("fatal: There is no merge to abort (MERGE_HEAD missing).", 128);
      return GIT.reset(["--hard"]) && "";
    }
    const name = args.find((a, i) => !a.startsWith("-") && args[i - 1] !== "-m"), at = args.indexOf("-m");
    const theirs = resolveRef(r, name);
    if (!theirs) throw new Fail(`merge: ${name} - not something we can merge`);
    if (args.includes("--no-ff") && ancestors(r, theirs).has(headOf(r)) && theirs !== headOf(r)) {
      const before = treeOf(r, headOf(r)), tree = treeOf(r, theirs);
      guardSwitch(r, tree, "merge");
      setTree(r, tree);
      moveHead(r, commit(r, tree, at < 0 ? `Merge branch '${name}'` : args[at + 1], [headOf(r), theirs]));
      return `Merge made by the 'ort' strategy.\n${statText(changesBetween(before, tree))}`;
    }
    return mergeInto(r, theirs, name, at < 0 ? `Merge ${name.includes("/") && r.tracking.has(name) ? "remote-tracking " : ""}branch '${name}'${["main", "master"].includes(r.head) ? "" : ` into ${r.head}`}` : args[at + 1]);
  },
  stash(args) {
    const r = repoAt(), [action = "push"] = args.filter(a => !a.startsWith("-") || a === "-u"), list = () => r.stash.map((s, i) => `stash@{${i}}: ${s.title}`);
    if (action === "list") return list().join("\n");
    if (action === "pop" || action === "apply") {
      if (!r.stash.length) throw new Fail("No stash entries found.");
      const s = r.stash[0];
      const now = treeOf(r, headOf(r));
      for (const c of changesBetween(s.base, s.work)) {
        const m = merge3(s.base.get(c.path) ?? "", now.get(c.path) ?? "", s.work.get(c.path) ?? "", "Stashed changes");
        if (m.conflict) { r.conflicts.add(c.path); put(`${r.root}/${c.path}`, m.text); throw new Fail(`Auto-merging ${c.path}\nCONFLICT (content): Merge conflict in ${c.path}\nThe stash entry is kept in case you need it again.`); }
        if (s.work.has(c.path)) put(`${r.root}/${c.path}`, m.text); else fs.delete(`${r.root}/${c.path}`);
        if (c.kind === "A" && !s.untracked.has(c.path)) r.index.set(c.path, m.text);
      }
      if (action === "pop") r.stash.shift();
      return statusText(r) + (action === "pop" ? `\nDropped refs/stash@{0} (${hash(s.title)})` : "");
    }
    if (action === "drop") { if (!r.stash.length) throw new Fail("No stash entries found."); r.stash.shift(); return "Dropped refs/stash@{0}"; }
    const { staged, unstaged, fresh, work } = look(r), withNew = args.includes("-u");
    if (!staged.length && !unstaged.length && !(withNew && fresh.length)) return "No local changes to save";
    const at = args.indexOf("-m"), c = r.commits.get(headOf(r)), untracked = new Set(withNew ? fresh : []);
    const kept = new Map([...work].filter(([p]) => r.index.has(p) || untracked.has(p)));
    const title = at < 0 ? `WIP on ${r.head}: ${short(c.hash)} ${c.message}` : `On ${r.head}: ${args[at + 1]}`;
    r.stash.unshift({ title, base: new Map(c.tree), work: kept, untracked });
    setTree(r, c.tree, new Map([...r.index, ...kept]));
    return `Saved working directory and index state ${title}`;
  },
  tag(args) {
    const r = repoAt(), at = args.indexOf("-m"), names = args.filter((a, i) => !a.startsWith("-") && (at < 0 || i !== at + 1));
    if (!names.length) return [...r.tags.keys()].sort().join("\n");
    if (args.includes("-d")) { r.tags.delete(names[0]); return `Deleted tag '${names[0]}'`; }
    if (r.tags.has(names[0])) throw new Fail(`fatal: tag '${names[0]}' already exists`, 128);
    r.tags.set(names[0], need(r, names[1] ?? "HEAD"));
    return "";
  },
  rm(args) {
    const r = repoAt(), names = args.filter(a => !a.startsWith("-"));
    return [...select(r, names, [...r.index.keys()])].map(p => { r.index.delete(p); if (!args.includes("--cached")) fs.delete(`${r.root}/${p}`); return `rm '${p}'`; }).join("\n");
  },
  mv([from, to]) {
    const r = repoAt(), rel = p => abs(p).slice(r.root.length + 1), text = fs.get(abs(from));
    if (!r.index.has(rel(from))) throw new Fail(`fatal: not under version control, source=${from}, destination=${to}`, 128);
    const target = isDir(abs(to)) ? abs(to) + "/" + base(abs(from)) : abs(to);
    put(target, text);
    fs.delete(abs(from));
    r.index.set(target.slice(r.root.length + 1), r.index.get(rel(from)));
    r.index.delete(rel(from));
    return "";
  },
  remote(args) {
    const r = repoAt(), [action, name, url] = args.filter(a => !a.startsWith("-"));
    if (action === "add") { if (r.remotes.has(name)) throw new Fail(`error: remote ${name} already exists.`, 3); r.remotes.set(name, url); return ""; }
    if (action === "remove") { r.remotes.delete(name); return ""; }
    if (action === "set-url") { r.remotes.set(name, url); return ""; }
    return [...r.remotes].map(([n, u]) => args.includes("-v") ? `${n}\t${u} (fetch)\n${n}\t${u} (push)` : n).join("\n");
  },
  push(args) {
    const r = repoAt(), names = args.filter(a => !a.startsWith("-")), up = args.some(a => a === "-u" || a === "--set-upstream");
    if (!r.remotes.size) throw new Fail("fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>", 128);
    if (!names.length && !r.upstream.has(r.head)) throw new Fail(`fatal: The current branch ${r.head} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${r.head}\n`, 128);
    const [name = "origin", branch = r.head] = names, url = r.remotes.get(name);
    if (!url) throw new Fail(`fatal: '${name}' does not appear to be a git repository\nfatal: Could not read from remote repository.`, 128);
    const host = hostOf(url);
    if (args.includes("--delete")) { host.branches.delete(branch); r.tracking.delete(`${name}/${branch}`); return `To ${url}\n - [deleted]         ${branch}`; }
    const h = r.branches.get(branch), old = host.branches.get(branch);
    if (!h) throw new Fail(`error: src refspec ${branch} does not match any\nerror: failed to push some refs to '${url}'`);
    if (old && !(r.commits.has(old) && ancestors(r, h).has(old)) && !args.includes("--force") && !args.includes("--force-with-lease"))
      throw new Fail(`To ${url}\n ! [rejected]        ${branch} -> ${branch} (fetch first)\nerror: failed to push some refs to '${url}'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. Use 'git pull' before pushing again.`);
    for (const x of ancestors(r, h)) host.commits.set(x, r.commits.get(x));
    host.branches.set(branch, h);
    r.tracking.set(`${name}/${branch}`, h);
    if (up) r.upstream.set(branch, `${name}/${branch}`);
    if (old === h) return "Everything up-to-date";
    return `To ${url}\n${old ? `   ${short(old)}..${short(h)}  ${branch} -> ${branch}` : ` * [new branch]      ${branch} -> ${branch}`}${up ? `\nbranch '${branch}' set up to track '${name}/${branch}'.` : ""}`;
  },
  fetch(args) { return fetchAll(repoAt(), args.find(a => !a.startsWith("-"))); },
  pull(args) {
    const r = repoAt(), names = args.filter(a => !a.startsWith("-")), up = names[1] ? `${names[0]}/${names[1]}` : r.upstream.get(r.head);
    if (!up) throw new Fail("There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\n\n    git pull <remote> <branch>");
    const got = fetchAll(r, up.split("/")[0]), url = r.remotes.get(up.split("/")[0]);
    const theirs = r.tracking.get(up);
    if (!theirs) throw new Fail(`fatal: couldn't find remote ref ${up.split("/").slice(1).join("/")}`);
    if (!headOf(r)) { setTree(r, treeOf(r, theirs)); moveHead(r, theirs); return got; }
    return [got, mergeInto(r, theirs, theirs, `Merge branch '${up.split("/").slice(1).join("/")}' of ${url.replace(/\.git$/, "")}`)].filter(Boolean).join("\n");
  },
  clone(args) {
    const [url, folder = base(url).replace(/\.git$/, "")] = args, host = hosted.get(url), root = abs(folder);
    if (!host) throw new Fail(`Cloning into '${folder}'...\nfatal: repository '${url}' not found`, 128);
    if (fs.has(root) && under(root).length) throw new Fail(`fatal: destination path '${folder}' already exists and is not an empty directory.`, 128);
    mkdirs(root);
    const r = newRepo(root);
    r.remotes.set("origin", url);
    fetchAll(r);
    r.head = host.branches.has("main") ? "main" : [...host.branches.keys()][0] ?? "main";
    if (host.branches.size) { r.branches.set(r.head, host.branches.get(r.head)); r.upstream.set(r.head, `origin/${r.head}`); setTree(r, treeOf(r, headOf(r)), new Map()); }
    return `Cloning into '${folder}'...\ndone.`;
  },
};

// ---------- คำสั่ง shell ----------
const missing = (cmd, p) => new Fail(`${cmd}: ${p}: No such file or directory`);
const readFile = (cmd, p) => { if (isDir(abs(p))) throw new Fail(`${cmd}: ${p}: Is a directory`); if (!isFile(abs(p))) throw missing(cmd, p); return fs.get(abs(p)); };
const flagsOf = args => [args.filter(a => /^-./.test(a)).join(""), args.filter(a => !/^-./.test(a))];
const inputOf = (cmd, names, stdin) => names.length ? names.map(n => readFile(cmd, n)).join("") : stdin;
const target = (from, to) => isDir(abs(to)) ? `${abs(to)}/${base(abs(from))}` : abs(to);
const COMMANDS = {
  pwd: () => cwd,
  cd(args) { const p = abs(args[0] ?? "~"); if (isFile(p)) throw new Fail(`cd: ${args[0]}: Not a directory`); if (!fs.has(p)) throw missing("cd", args[0]); cwd = p; return ""; },
  ls(args) {
    const [flags, names] = flagsOf(args), all = flags.includes("a"), long = flags.includes("l");
    const row = p => long ? `${isDir(p) ? "drwxr-xr-x" : "-rw-r--r--"} dev ${String(new TextEncoder().encode(fs.get(p) ?? "").length).padStart(5)} ${base(p)}` : base(p);
    const list = dir => [...(all ? [".", ".."] : []), ...children(dir).filter(n => all || !n.startsWith("."))].map(n => /^\.\.?$/.test(n) ? n : row(`${dir === "/" ? "" : dir}/${n}`)).join("\n");
    if (!names.length) return list(cwd);
    return names.map(n => { const p = abs(n); if (!fs.has(p)) throw new Fail(`ls: cannot access '${n}': No such file or directory`, 2); return isDir(p) ? (names.length > 1 ? `${n}:\n` : "") + list(p) : row(p).replace(base(p), n); }).join("\n");
  },
  mkdir(args) {
    const [flags, names] = flagsOf(args);
    for (const n of names) {
      const p = abs(n);
      if (flags.includes("p")) { mkdirs(p); continue; }
      if (fs.has(p)) throw new Fail(`mkdir: cannot create directory '${n}': File exists`);
      if (!isDir(parent(p))) throw new Fail(`mkdir: cannot create directory '${n}': No such file or directory`);
      fs.set(p, null);
    }
    return "";
  },
  rmdir(args) { for (const n of args) { if (!isDir(abs(n))) throw missing("rmdir", n); if (under(abs(n)).length) throw new Fail(`rmdir: failed to remove '${n}': Directory not empty`); remove(abs(n)); } return ""; },
  touch(args) { for (const n of args) { if (!isDir(parent(abs(n)))) throw new Fail(`touch: cannot touch '${n}': No such file or directory`); if (!fs.has(abs(n))) fs.set(abs(n), ""); } return ""; },
  echo(args) { return args[0] === "-e" ? args.slice(1).join(" ").replaceAll("\\n", "\n").replaceAll("\\t", "\t") : args.join(" "); },
  printf([f, ...rest]) { return { raw: f.replaceAll("\\n", "\n").replaceAll("\\t", "\t").replace(/%s/g, () => rest.shift() ?? "") }; },
  cat: (args, stdin) => ({ raw: inputOf("cat", args, stdin) }),
  cp(args) {
    const [flags, [from, to]] = flagsOf(args);
    if (!fs.has(abs(from))) throw new Fail(`cp: cannot stat '${from}': No such file or directory`);
    if (isDir(abs(from)) && !/r/i.test(flags)) throw new Fail(`cp: -r not specified; omitting directory '${from}'`);
    const goal = target(from, to), source = abs(from), copies = [[goal, fs.get(source)], ...under(source).map(k => [goal + k.slice(source.length), fs.get(k)])];
    if (!isDir(parent(goal))) throw new Fail(`cp: cannot create regular file '${to}': No such file or directory`);
    copies.forEach(([k, v]) => fs.set(k, v));
    return "";
  },
  mv(args) {
    const names = flagsOf(args)[1], to = names.pop();
    for (const from of names) {
      if (!fs.has(abs(from))) throw new Fail(`mv: cannot stat '${from}': No such file or directory`);
      const goal = target(from, to), source = abs(from);
      if (!isDir(parent(goal))) throw new Fail(`mv: cannot move '${from}' to '${to}': No such file or directory`);
      const moved = [[goal, fs.get(source)], ...under(source).map(k => [goal + k.slice(source.length), fs.get(k)])];
      if (repos.has(source)) { const r = repos.get(source); r.root = goal; repos.set(goal, r); }
      moved.forEach(([k, v]) => fs.set(k, v));
      remove(source);
    }
    return "";
  },
  rm(args) {
    const [flags, names] = flagsOf(args);
    for (const n of names) {
      if (!fs.has(abs(n))) { if (flags.includes("f")) continue; throw new Fail(`rm: cannot remove '${n}': No such file or directory`); }
      if (isDir(abs(n)) && !/r/i.test(flags)) throw new Fail(`rm: cannot remove '${n}': Is a directory`);
      remove(abs(n));
    }
    return "";
  },
  grep(args, stdin) {
    const [flags, [pattern, ...names]] = flagsOf(args), test = new RegExp(pattern, flags.includes("i") ? "i" : "");
    const files = flags.includes("r") ? (names.length ? names : ["."]).flatMap(n => isDir(abs(n)) ? under(abs(n)).filter(k => isFile(k)).sort().map(k => n.replace(/\/$/, "") + k.slice(abs(n).length)) : [n]) : names;
    const hits = (files.length ? files.map(n => [n, readFile("grep", n)]) : [["", stdin]]).flatMap(([n, text]) => linesOf(text).map((l, i) => [n, i + 1, l]).filter(([, , l]) => test.test(l) !== flags.includes("v")));
    if (!hits.length) throw new Fail("");
    if (flags.includes("c")) return String(hits.length);
    const label = files.length > 1 || flags.includes("r");
    return hits.map(([n, i, l]) => (label ? n + ":" : "") + (flags.includes("n") ? i + ":" : "") + l).join("\n");
  },
  wc(args, stdin) {
    const [flags, names] = flagsOf(args), text = inputOf("wc", names, stdin), all = { l: text.split("\n").length - 1, w: text.split(/\s+/).filter(Boolean).length, c: new TextEncoder().encode(text).length };
    return [...Object.keys(all).filter(k => !flags || flags.includes(k)).map(k => all[k]), ...names].join(" ");
  },
  head: (args, stdin) => cut("head", args, stdin, (l, n) => l.slice(0, n)),
  tail: (args, stdin) => cut("tail", args, stdin, (l, n) => l.slice(-n)),
  sort: (args, stdin) => { const [flags, names] = flagsOf(args); let l = linesOf(inputOf("sort", names, stdin)).sort(flags.includes("n") ? (a, b) => parseFloat(a) - parseFloat(b) : undefined); if (flags.includes("u")) l = [...new Set(l)]; return (flags.includes("r") ? l.reverse() : l).join("\n"); },
  uniq: (args, stdin) => linesOf(stdin).filter((l, i, a) => l !== a[i - 1]).join("\n"),
  find(args) {
    const start = args[0]?.startsWith("-") || !args.length ? "." : args[0], name = args[args.indexOf("-name") + 1], type = args.includes("-type") && args[args.indexOf("-type") + 1];
    const test = args.includes("-name") ? wild(name) : /./;
    return [abs(start), ...under(abs(start)).sort()].filter(k => test.test(base(k)) && (!type || (type === "d") === isDir(k))).map(k => start + k.slice(abs(start).length)).join("\n");
  },
  clear: () => "", true: () => "", whoami: () => "dev",
  git(args) {
    if (!args.length || args[0] === "--version") return "git version 2.50.0";
    const command = GIT[args[0]];
    if (!command) throw new Fail(`git: '${args[0]}' is not a git command. See 'git --help'.`);
    return command(args.slice(1));
  },
};
function cut(cmd, args, stdin, take) {
  const at = args.indexOf("-n"), n = Number(at >= 0 ? args[at + 1] : args.find(a => /^-\d+$/.test(a))?.slice(1) ?? 10);
  const names = args.filter((a, i) => !a.startsWith("-") && (at < 0 || i !== at + 1));
  return take(linesOf(inputOf(cmd, names, stdin)), n).join("\n");
}
const wild = p => new RegExp("^" + p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replaceAll("*", "[^/]*").replaceAll("?", "[^/]") + "$");

// แยกคำสั่งเป็นคำ โดยรักษาข้อความใน '...' และ "..." แล้วขยาย * เป็นชื่อไฟล์
function words(line) {
  const out = [];
  let word = null, quoted = false;
  const end = () => {
    if (word === null) return;
    const hits = !quoted && /[*?]/.test(word) ? glob(word) : [];
    out.push(...(hits.length ? hits : [word]).map(text => ({ text })));
    word = null; quoted = false;
  };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" || c === '"') {
      let j = i + 1, text = "";
      for (; j < line.length && line[j] !== c; j++) if (c === '"' && line[j] === "\\" && '"\\$'.includes(line[j + 1])) text += line[++j]; else text += line[j];
      if (j >= line.length) throw new Fail(`bash: เครื่องหมาย ${c} ไม่ได้ปิด`, 2);
      word = (word ?? "") + text; quoted = true; i = j;
    } else if (/\s/.test(c)) end();
    else if (c === "#" && word === null) break;
    else if ("|;&>".includes(c)) { end(); const op = [">>", "&&", "||"].find(o => line.startsWith(o, i)) ?? c; out.push({ op }); i += op.length - 1; }
    else word = (word ?? "") + c;
  }
  end();
  return out;
}
function glob(pattern) {
  const cutAt = pattern.lastIndexOf("/") + 1, dir = pattern.slice(0, cutAt), test = wild(pattern.slice(cutAt));
  return isDir(abs(dir || ".")) ? children(abs(dir || ".")).filter(n => test.test(n) && (!n.startsWith(".") || pattern[cutAt] === ".")).map(n => dir + n) : [];
}

function runLine(line) {
  const all = words(line);
  let output = "", ok = true, i = 0, skip = false;
  while (i < all.length) {
    let end = i;
    while (end < all.length && !["&&", "||", ";"].includes(all[end].op)) end++;
    if (!skip) {
      let stdin = "", step = [], failed = null;
      const steps = [step];
      for (const w of all.slice(i, end)) if (w.op === "|") steps.push(step = []); else step.push(w);
      for (const s of steps) {
        const at = s.findIndex(w => w.op), args = (at < 0 ? s : s.slice(0, at)).map(w => w.text), file = at < 0 ? null : s[at + 1]?.text, extra = at < 0 ? [] : s.slice(at + 2).map(w => w.text);
        failed = null;
        let text = "";
        try {
          if (at >= 0 && !file) throw new Fail("bash: syntax error near unexpected token `newline'", 2);
          const [name, ...rest] = [...args, ...extra];
          const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : null;
          if (!command) throw new Fail(`bash: ${name}: command not found`, 127);
          const result = command(rest, stdin);
          text = typeof result === "string" ? (result || (name === "echo") ? result + "\n" : "") : result.raw;
        } catch (e) {
          if (!(e instanceof Fail)) throw e;
          failed = e;
          if (e.message) output += e.message.trimEnd() + "\n";
        }
        if (file && !failed) {
          if (!isDir(parent(abs(file)))) { failed = missing("bash", file); output += failed.message + "\n"; }
          else fs.set(abs(file), s[at].op === ">>" ? (fs.get(abs(file)) ?? "") + text : text);
          text = "";
        }
        stdin = text;
      }
      output += stdin;
      ok = !failed;
    }
    const op = all[end]?.op;
    skip = op === "&&" ? !ok : op === "||" ? ok : false;
    i = end + 1;
  }
  return { output, ok };
}

function execute(script) {
  let out = "", failed = null;
  for (const line of script.split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    let result;
    try { result = runLine(line); } catch (e) { if (!(e instanceof Fail)) throw e; result = { output: e.message + "\n", ok: false }; }
    out += `$ ${line.trim()}\n${result.output}${result.output && !result.output.endsWith("\n") ? "\n" : ""}`;
    if (!result.ok) failed ??= `${line.trim()}\n${result.output.trim()}`;
    if (out.length > 20000) return { out: out + "...", failed };
  }
  return { out, failed };
}

function prepare(setup) {
  reset();
  if (!setup) return;
  const { failed } = execute(setup);
  if (failed && !/CONFLICT/.test(failed)) throw new Error("setup: " + failed);
}

function grade(code, check, setup) {
  const need = (condition, message) => { if (!condition) throw new Wrong(message); };
  const silent = line => runLine(line).output;
  const tools = {
    need, code, sh: silent, git: args => silent("git " + args).trimEnd(),
    run: () => { prepare(setup); const { out } = execute(code); return out; },
    exists: p => fs.has(abs(p)), folder: p => isDir(abs(p)), file: p => fs.get(abs(p)) ?? "", where: () => cwd,
    has: (text, ...parts) => parts.forEach(p => need(text.includes(p), `ผลลัพธ์ควรมี "${p}" แต่ตอนนี้ได้:\n${text}`)),
    lines: (p, ...want) => { need(isFile(abs(p)), `ยังไม่มีไฟล์ ${p}`); need(linesOf(fs.get(abs(p))).join("\n") === want.join("\n"), `ไฟล์ ${p} ควรมีเนื้อหา:\n${want.join("\n")}\n\nแต่ตอนนี้เป็น:\n${fs.get(abs(p)) || "(ว่าง)"}`); },
    hosted: (url, branch = "main") => { const h = hosted.get(url), c = h?.commits.get(h.branches.get(branch)); return c ? { message: c.message, files: [...c.tree.keys()], tree: c.tree, count: ancestors(h, c.hash).size } : null; },
  };
  try {
    new Function(...Object.keys(tools), check)(...Object.values(tools));
    return { passed: true };
  } catch (e) {
    return e instanceof Wrong ? { passed: false, message: e.message } : { passed: false, error: String(e.message ?? e) };
  }
}

onmessage = ({ data: { code, check, setup } }) => {
  try {
    if (check) return postMessage(grade(code, check, setup));
    prepare(setup);
    postMessage({ ...execute(code), error: null });
  } catch (e) {
    postMessage({ error: String(e) });
  }
};
postMessage("ready");
