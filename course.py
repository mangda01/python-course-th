"""เปิดคอร์สเรียน Python ในเบราว์เซอร์: python course.py"""
import http.server
import json
import pathlib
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


def load_lessons():
    lessons = []
    for path in sorted((ROOT / "lessons").glob("*.py")):
        data = runpy.run_path(str(path))
        lessons.append({key: data[key] for key in ("title", "lesson", "quiz", "tasks")})
    return lessons


def run_code(code, stdin="", check=None):
    job = json.dumps({"code": code, "stdin": stdin, "check": check})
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
                check = load_lessons()[job["lesson"]]["tasks"][job["task"]]["check"]
            result = run_code(job["code"], job.get("stdin", ""), check)
        except (KeyError, IndexError, TypeError, ValueError):
            self.send_error(400)
            return
        self.reply(json.dumps(result).encode())

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False  # บน Windows ค่า True ทำให้เปิดซ้อนพอร์ตเดิมได้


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
