// ตรวจชนิดและแปลง TypeScript กับ JSX เป็น JavaScript (ไม่ได้รันโค้ดของผู้เรียน)
// ลองใหม่ครั้งคี่ (?1 ?3) ใช้เซิร์ฟเวอร์สำรองที่มีไฟล์เดียวกัน
importScripts(`https://${/[13579]$/.test(location.search) ? "fastly" : "cdn"}.jsdelivr.net/npm/typescript@6.0.3/lib/typescript.js`);

const OPTIONS = {
  strict: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
  moduleDetection: ts.ModuleDetectionKind.Force, lib: ["lib.es2023.d.ts"], types: [],
};
const MAIN = "/main.ts", ENV = "/env.d.ts";
const ENV_TEXT = `
declare const console: Record<"log" | "info" | "warn" | "error" | "debug" | "table", (...data: any[]) => void>;
declare function setTimeout(handler: (...args: any[]) => void, ms?: number, ...args: any[]): number;
declare function setInterval(handler: (...args: any[]) => void, ms?: number, ...args: any[]): number;
declare function clearTimeout(id?: number): void;
declare function clearInterval(id?: number): void;
declare function structuredClone<T>(value: T): T;
interface Response { readonly ok: boolean; readonly status: number; json(): Promise<any>; text(): Promise<string>; }
declare function fetch(url: string): Promise<Response>;
`;
const HINTS = {
  2304: "ใช้ชื่อที่ยังไม่เคยประกาศ เช็กการสะกด",
  2322: "ค่าที่ใส่ไม่ตรงกับชนิดที่กำหนดไว้",
  2339: "ชนิดนี้ไม่มีข้อมูลหรือคำสั่งชื่อนั้น ถ้าเป็น union ต้องเช็กชนิดก่อนใช้",
  2345: "ค่าที่ส่งเข้าฟังก์ชันไม่ตรงกับชนิดของพารามิเตอร์",
  2353: "มีข้อมูลเกินจากที่ชนิดนี้ประกาศไว้ อาจสะกดชื่อผิด",
  2367: "เทียบค่าสองชนิดที่ไม่มีทางเท่ากัน",
  2531: "ค่านี้อาจเป็น null ต้องเช็กก่อนใช้",
  2540: "ข้อมูลนี้เป็น readonly จึงแก้ไม่ได้",
  2554: "ส่งค่าให้ฟังก์ชันไม่ครบหรือเกิน",
  2741: "ข้อมูลไม่ครบตามที่ชนิดนี้ต้องมี",
  7006: "พารามิเตอร์นี้ยังไม่ได้บอกชนิด",
  18046: "ค่านี้เป็น unknown ต้องเช็กชนิดก่อนใช้",
  18047: "ค่านี้อาจเป็น null ต้องเช็กก่อนใช้",
  18048: "ค่านี้อาจเป็น undefined ต้องเช็กก่อนใช้",
};

let libs, previous;
const parsed = new Map();
const parse = (name, text) => ts.createSourceFile(name, text, OPTIONS.target, true);
const flat = d => ts.flattenDiagnosticMessageText(d.messageText, "\n");
const lineOf = d => d.file ? d.file.getLineAndCharacterOfPosition(d.start).line + 1 : 0;
const describe = d => `บรรทัด ${lineOf(d)}: ${flat(d)} (TS${d.code})${HINTS[d.code] ? `\nคำแนะนำ: ${HINTS[d.code]}` : ""}`;

function typeErrors(code) {
  // ให้เป็น module เสมอ จึงใช้ await ชั้นนอกสุดได้ และชื่อไม่ชนกับของกลาง
  const main = ts.createSourceFile(MAIN, code, { languageVersion: OPTIONS.target, setExternalModuleIndicator: f => { f.externalModuleIndicator = true; } }, true);
  const text = name => name === ENV ? ENV_TEXT : libs[name.split("/").pop()];
  const program = previous = ts.createProgram([ENV, MAIN], OPTIONS, {
    getSourceFile(name) {
      if (name === MAIN) return main;
      if (!parsed.has(name)) parsed.set(name, text(name) === undefined ? undefined : parse(name, text(name)));
      return parsed.get(name);
    },
    fileExists: name => name === MAIN || text(name) !== undefined,
    readFile: name => name === MAIN ? code : text(name),
    getDefaultLibFileName: () => "/lib.es2023.d.ts",
    getDefaultLibLocation: () => "/",
    getCurrentDirectory: () => "/",
    getCanonicalFileName: name => name,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    writeFile() {},
  }, previous);
  return [...program.getOptionsDiagnostics(), ...program.getSyntacticDiagnostics(main), ...program.getSemanticDiagnostics(main)];
}

function compileTs({ code, types }) {
  const errors = typeErrors(code);
  if (errors.length) return { error: errors.slice(0, 6).map(describe).join("\n\n") };
  if (types) {
    // ต่อโค้ดทดสอบชนิดไว้ท้ายโค้ดผู้เรียน: บรรทัดปกติต้องผ่าน บรรทัดใต้ @ts-expect-error ต้องไม่ผ่าน
    const lines = `${code}\n${types}`.split("\n");
    const [first] = typeErrors(lines.join("\n"));
    if (first) {
      const at = lineOf(first);
      return { passed: false, message: first.code === 2578
        ? `ชนิดยังหลวมไป โค้ดนี้ควรถูกเตือนว่าผิดแต่กลับผ่าน:\n${lines[at].trim()}`
        : `ชนิดยังไม่ตรงโจทย์ โค้ดนี้ควรใช้ได้:\n${(lines[at - 1] ?? "").trim()}\n\n${flat(first)}` };
    }
  }
  const js = ts.transpileModule(code, { compilerOptions: OPTIONS }).outputText;
  return { js: js.replace(/^export (?:default )?(?=\w)/gm, "").replace(/^export \{.*\};?$/gm, "") };
}

function compileJsx({ code }) {
  const { outputText, diagnostics } = ts.transpileModule(code, {
    fileName: "/App.jsx", reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, allowJs: true, esModuleInterop: true },
  });
  return diagnostics.length ? { error: diagnostics.slice(0, 3).map(describe).join("\n") } : { js: outputText };
}

fetch("ts-lib.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(files => {
  libs = files;
  onmessage = ({ data }) => postMessage(data.jsx ? compileJsx(data) : compileTs(data));
  postMessage("ready");
}).catch(e => postMessage("failed: " + e));
