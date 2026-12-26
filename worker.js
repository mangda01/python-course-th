// รัน Python ในเบราว์เซอร์ แยกจากหน้าเว็บเพื่อให้หยุดลูปที่ไม่มีวันจบได้
import "./download.js";
const HOSTS = ["cdn", "fastly"].map(name => `https://${name}.jsdelivr.net/pyodide/v314.0.8/full/`);
const FILES = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
try {
  const { host, files } = await downloadAll(HOSTS, FILES);
  const realFetch = fetch;
  self.fetch = (url, ...rest) => {
    const file = files.get(String(url.url ?? url).split("/").pop());
    return file ? Promise.resolve(new Response(file)) : realFetch(url, ...rest);
  };
  const { loadPyodide } = await import(host + "pyodide.mjs");
  const [python, runner] = await Promise.all([
    loadPyodide({ indexURL: host }),
    fetch("runner.py").then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }),
  ]);
  self.fetch = realFetch;
  files.clear();
  python.FS.writeFile("runner.py", runner);
  const run = python.runPython("import runner; runner.web");
  onmessage = e => postMessage(JSON.parse(run(JSON.stringify(e.data))));
  postMessage("ready");
} catch (e) {
  postMessage("failed: " + e);
}
