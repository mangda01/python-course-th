"""เปิดคอร์สในเบราว์เซอร์: python course.py"""
import http.server
import json
import pathlib
import re
import runpy
import subprocess
import sys
import tempfile
import webbrowser

ROOT = pathlib.Path(__file__).resolve().parent
PORT = 8765
HOST = f"127.0.0.1:{PORT}"
URL = f"http://{HOST}"
TIMEOUT = 10
COURSES = ("html", "js", "ts", "react", "node", "sql", "git", "bugs", "projects", "work")
STATIC = {".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".html": "text/html"}
PARTS = re.compile(r"^--- (start|hint|solution|check|types|setup|stdin)$", re.M)


def load_lessons():
    lessons = []
    for path in sorted((ROOT / "lessons").glob("*.py")):
        data = runpy.run_path(str(path))
        lessons.append({key: data[key] for key in ("title", "lesson", "quiz", "tasks")})
    return lessons


def load_course(name):
    """อ่าน courses/<name>-*.txt ดูรูปแบบไฟล์ใน README.md"""
    chapters = []
    for path in sorted((ROOT / "courses").glob(f"{name}-*.txt"), key=lambda p: int(p.stem.split("-")[1])):
        for block in re.split(r"^=== ", path.read_text(encoding="utf-8"), flags=re.M)[1:]:
            head, body = block.split("\n", 1)
            kind, _, title = head.partition(": ")
            if kind == "บท":
                chapters.append({"title": title, "lesson": body.strip(), "quiz": [], "tasks": []})
            elif kind == "ควิซ":
                for item in re.split(r"^\? ", body, flags=re.M)[1:]:
                    question, answers = re.split(r"^\+ ", item, maxsplit=1, flags=re.M)
                    right, *rest = answers.strip().split("\n")
                    chapters[-1]["quiz"].append([question.strip(), right,
                        [x[2:] for x in rest if x.startswith("- ")], next(x[2:] for x in rest if x.startswith("! "))])
            else:
                ask, *parts = PARTS.split(body)
                task = {"title": title, "ask": ask.strip(), **{k: v.strip("\n") for k, v in zip(parts[::2], parts[1::2])}}
                if lang := re.fullmatch(r"โจทย์\((\w+)\)", kind):
                    task["lang"] = lang[1]
                if "start" not in task:  # ขั้นต่อของโปรเจกต์ เริ่มจากโค้ดของขั้นก่อน
                    task |= {"start": chapters[-1]["tasks"][-1]["solution"], "carry": True}
                chapters[-1]["tasks"].append(task)
    return chapters


def run_code(code, stdin="", check=None, trace=False):
    job = json.dumps({"code": code, "stdin": stdin, "check": check, "trace": trace})
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        try:
            done = subprocess.run(
                [sys.executable, "-X", "utf8", str(ROOT / "runner.py")],
                input=job, capture_output=True, encoding="utf-8", errors="replace",
                cwd=folder, timeout=TIMEOUT,
            )
        except subprocess.TimeoutExpired:
            return {"error": f"โค้ดรันเกิน {TIMEOUT} วินาทีจึงถูกหยุด มักเกิดจากลูปที่ไม่มีวันจบ"}
    try:
        return json.loads(done.stdout.splitlines()[-1])
    except (IndexError, ValueError):
        return {"error": done.stderr or "โปรแกรมปิดตัวก่อนทำงานจบ"}


class Handler(http.server.BaseHTTPRequestHandler):
    def reply(self, body, kind="application/json", status=200):
        self.send_response(status)
        self.send_header("Content-Type", f"{kind}; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") != HOST:
            self.send_error(403)
        elif self.path == "/":
            self.reply((ROOT / "index.html").read_bytes(), "text/html")
        elif self.path == "/lessons.json":
            self.reply(json.dumps(load_lessons()).encode())
        elif self.path[1:-5] in COURSES and self.path.endswith(".json"):
            self.reply(json.dumps(load_course(self.path[1:-5])).encode())
        elif (file := ROOT / self.path[1:].split("?")[0]).parent == ROOT and file.suffix in STATIC and file.is_file():
            self.reply(file.read_bytes(), STATIC[file.suffix])
        else:
            self.send_error(404)

    def do_POST(self):
        # เว็บอื่นที่เปิดอยู่ในเบราว์เซอร์ต้องสั่งรันโค้ดบนเครื่องนี้ไม่ได้
        if self.headers.get("Host") != HOST or self.headers.get("Origin") != URL:
            self.send_error(403)
            return
        try:
            job = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            check = None
            if "task" in job:
                name = job.get("course", "python")
                if name != "python" and name not in COURSES:
                    raise ValueError(name)
                chapters = load_lessons() if name == "python" else load_course(name)
                check = chapters[job["lesson"]]["tasks"][job["task"]]["check"]
            result = run_code(job["code"], job.get("stdin", ""), check, bool(job.get("trace")))
        except (KeyError, IndexError, TypeError, ValueError):
            self.send_error(400)
            return
        self.reply(json.dumps(result).encode())

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False  # บน Windows ค่า True ทำให้เปิดซ้อนพอร์ตเดิมได้
    request_queue_size = 64  # หน้าเว็บขอหลายไฟล์พร้อมกัน


if __name__ == "__main__":
    try:
        server = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        print("คอร์สเปิดอยู่แล้ว กำลังเปิดหน้าเว็บให้")
        webbrowser.open(URL)
        sys.exit()
    print(f"คอร์สเปิดที่ {URL}\nอย่าปิดหน้าต่างนี้ระหว่างเรียน เลิกเรียนแล้วปิดได้เลย")
    webbrowser.open(URL)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
