"""รันโค้ดของผู้เรียนในโปรเซสแยก รับงานเป็น JSON ทาง stdin ส่งผลเป็น JSON บรรทัดสุดท้าย"""
import builtins
import importlib
import io
import json
import linecache
import math
import os
import sys
import tempfile
import traceback
import types

MAX_OUTPUT = 20000
REAL_INPUT = builtins.input
HINTS = {
    "SyntaxError": "เขียนผิดรูปแบบภาษา ดูบรรทัดที่บอกและบรรทัดก่อนหน้า มักลืม : หรือวงเล็บหรือเครื่องหมายคำพูด",
    "IndentationError": "ย่อหน้าไม่ตรงกัน โค้ดในบล็อกเดียวกันต้องเว้นหน้าเท่ากัน (ใช้ 4 ช่อง)",
    "NameError": "ใช้ชื่อที่ยังไม่เคยสร้าง อาจสะกดผิด หรือลืมใส่เครื่องหมายคำพูดรอบข้อความ",
    "TypeError": "ใช้ข้อมูลผิดชนิด เช่น เอาข้อความไปบวกตัวเลข หรือส่งค่าให้ฟังก์ชันไม่ครบ",
    "ValueError": "ชนิดถูกแต่ค่าใช้ไม่ได้ เช่น int('abc')",
    "IndexError": "ขอตำแหน่งที่ไม่มีอยู่ อย่าลืมว่าตำแหน่งแรกคือ 0",
    "KeyError": "ไม่มี key นี้ใน dict ลองใช้ .get() หรือเช็กด้วย in ก่อน",
    "ZeroDivisionError": "หารด้วยศูนย์ไม่ได้",
    "AttributeError": "ของชิ้นนี้ไม่มีคำสั่งหรือข้อมูลชื่อนั้น เช็กการสะกดและชนิดข้อมูล",
    "ModuleNotFoundError": "ไม่พบโมดูลนี้ อาจสะกดผิดหรือยังไม่ได้ติดตั้ง",
    "FileNotFoundError": "ไม่พบไฟล์ เช็กชื่อและที่อยู่ไฟล์",
    "UnboundLocalError": "ใช้ตัวแปรในฟังก์ชันก่อนให้ค่ามัน",
    "RecursionError": "ฟังก์ชันเรียกตัวเองไม่หยุด",
    "EOFError": "โค้ดเรียก input() มากกว่าจำนวนค่าที่ใส่ไว้ในช่อง \"ค่าสำหรับ input()\"",
}


class TooMuchOutput(BaseException):
    pass


class Wrong(Exception):
    pass


class Output(io.StringIO):
    def write(self, text):
        if self.tell() > MAX_OUTPUT:
            raise TooMuchOutput
        return super().write(text)


def echo_input(prompt=""):
    print(prompt, end="")
    line = sys.stdin.readline()
    if not line:
        raise EOFError
    print(line.rstrip("\n"))
    return line.rstrip("\n")


def execute(code, stdin):
    module = types.ModuleType("__main__")
    sys.modules["__main__"] = module
    sys.stdin = io.StringIO(stdin)
    sys.stdout = Output()
    error = None
    try:
        exec(compile(code, "main.py", "exec"), module.__dict__)
    except SystemExit:
        pass
    except BaseException as e:
        error = e
    return sys.stdout.getvalue(), module.__dict__, error


def explain(error):
    if isinstance(error, TooMuchOutput):
        return "โปรแกรมพิมพ์ข้อความเยอะเกินไปจึงถูกหยุด อาจเป็นลูปที่ไม่มีวันจบ"
    tb = error.__traceback__
    while tb and tb.tb_frame.f_code.co_filename != "main.py":
        tb = tb.tb_next
    text = "".join(traceback.format_exception(type(error), error, tb))
    hint = HINTS.get(type(error).__name__)
    return text + (f"\nคำแนะนำ: {hint}" if hint else "")


def grade(code, check):
    space = {}

    def need(condition, message):
        if not condition:
            raise Wrong(message)

    def run(*inputs):
        out, names, error = execute(code, "".join(f"{i}\n" for i in inputs))
        if error:
            raise error
        space.clear()
        space.update(names)
        return out

    def val(expression):
        return eval(expression, space)

    def eq(expression, expected):
        got = val(expression)
        same_value = (
            math.isclose(got, expected, abs_tol=1e-9)
            if isinstance(expected, float) and isinstance(got, (int, float))
            else got == expected
        )
        need(same_value, f"{expression} ควรได้ {expected!r} แต่ได้ {got!r}")

    def printed(expression):
        sys.stdout = Output()
        val(expression)
        return sys.stdout.getvalue()

    def has(out, *texts):
        for text in texts:
            need(text in out, f"ผลลัพธ์ควรมี {text!r} แต่ตอนนี้พิมพ์ว่า:\n{out or '(ไม่มีอะไรเลย)'}")

    def same(out, expected):
        clean = [line.rstrip() for line in out.strip().splitlines()]
        want = expected.strip().splitlines()
        need(clean == want, "ควรพิมพ์ว่า:\n" + "\n".join(want) + "\n\nแต่ได้:\n" + ("\n".join(clean) or "(ไม่มีอะไรเลย)"))

    tools = dict(need=need, run=run, val=val, eq=eq, printed=printed, has=has, same=same, code=code)
    try:
        exec(check, tools)
    except Wrong as e:
        return {"passed": False, "message": str(e)}
    except BaseException as e:
        return {"passed": False, "error": explain(e)}
    return {"passed": True}


def work(job):
    sys.path[0] = ""  # ให้ import หาไฟล์ในโฟลเดอร์งานของผู้เรียน ไม่ใช่โฟลเดอร์คอร์ส
    with open("main.py", "w", encoding="utf-8") as f:
        f.write(job["code"])
    if job.get("check"):
        builtins.input = REAL_INPUT
        return grade(job["code"], job["check"])
    builtins.input = echo_input
    out, _, error = execute(job["code"], job["stdin"])
    return {"out": out, "error": explain(error) if error else None}


def web(text):
    """worker.js เรียกซ้ำใน Python ตัวเดิม จึงต้องล้างไฟล์และโมดูลของรอบก่อนเอง"""
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        os.chdir(folder)
        importlib.invalidate_caches()
        linecache.clearcache()
        try:
            return json.dumps(work(json.loads(text)))
        finally:
            os.chdir("/")
            for name, module in list(sys.modules.items()):
                if (getattr(module, "__file__", None) or "").startswith(folder):
                    del sys.modules[name]


def main():
    result = work(json.loads(sys.stdin.read()))
    print("\n" + json.dumps(result), file=sys.__stdout__)


if __name__ == "__main__":
    main()
