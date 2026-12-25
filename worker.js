// รัน Python ในเบราว์เซอร์ แยกจากหน้าเว็บเพื่อให้หยุดลูปที่ไม่มีวันจบได้
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
try {
  const { loadPyodide } = await import(PYODIDE + "pyodide.mjs");
  const [python, runner] = await Promise.all([
    loadPyodide({ indexURL: PYODIDE }),
    fetch("runner.py").then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }),
  ]);
  python.FS.writeFile("runner.py", runner);
  const run = python.runPython("import runner; runner.web");
  onmessage = e => postMessage(JSON.parse(run(JSON.stringify(e.data))));
  postMessage("ready");
} catch (e) {
  postMessage("failed: " + e);
}
