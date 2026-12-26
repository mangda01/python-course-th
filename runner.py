"""รันโค้ดของผู้เรียนในโปรเซสแยก รับงานเป็น JSON ทาง stdin ส่งผลเป็น JSON บรรทัดสุดท้าย"""
import ast
import builtins
import importlib
import io
import itertools
import json
import linecache
import math
import os
import reprlib
import sys
import tempfile
import traceback
import types

MAX_OUTPUT = 20000
MAX_STEPS = 300
MAX_ITEMS = 12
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


def execute(code, stdin, tracer=None):
    module = types.ModuleType("__main__")
    sys.modules["__main__"] = module
    sys.stdin = io.StringIO(stdin)
    sys.stdout = Output()
    error = None
    try:
        program = compile(code, "main.py", "exec")
        sys.settrace(tracer)
        exec(program, module.__dict__)
    except SystemExit:
        pass
    except BaseException as e:
        error = e
    finally:
        sys.settrace(None)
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


class Enough(BaseException):
    """ครบ MAX_STEPS แล้ว หยุดโปรแกรมของผู้เรียน"""


class Short(reprlib.Repr):
    def __init__(self):
        super().__init__(maxlevel=2, maxlist=6, maxtuple=6, maxdict=4, maxset=6, maxstring=40, maxother=40)

    def repr1(self, x, level):
        try:
            return super().repr1(x, level)
        except Exception:  # เช่นเลขหลายพันหลักที่ Python ไม่ยอมแปลงเป็นข้อความ
            return f"{type(x).__name__}(…)"

    def repr_instance(self, x, level):
        # ไม่เรียก __repr__ ของผู้เรียน เพราะอาจพังหรือพิมพ์อะไรออกมา
        return f"{type(x).__name__}(…)" if type(x).__module__ == "__main__" else super().repr_instance(x, level)


short = Short().repr


def is_hidden(name, value):
    return name.startswith("__") or callable(value) or isinstance(value, types.ModuleType)


def snapshot(names, seen):
    """ค่าของตัวแปรตอนนี้: ข้อความ หรือกล่อง {kind, items, size} seen ใช้บอกว่าสองชื่อชี้ของชิ้นเดียวกัน"""
    shown = {}
    for name, value in list(names.items()):
        if is_hidden(name, value):
            continue
        kind = type(value).__name__
        if type(value) in (list, tuple, set, dict):
            pairs = value.items() if type(value) is dict else enumerate(value)
            items = [[short(k) if type(value) is dict else k, short(v)] for k, v in itertools.islice(pairs, MAX_ITEMS)]
            box = {"kind": kind, "items": items, "size": len(value)}
        elif type(value).__module__ == "__main__" and hasattr(value, "__dict__"):
            items = [[k, short(v)] for k, v in itertools.islice(vars(value).items(), MAX_ITEMS)]
            box = {"kind": kind, "items": items, "size": len(vars(value))}
        else:
            shown[name] = short(value)
            continue
        if kind != "tuple" and seen.setdefault(id(value), name) != name:
            box["same"] = seen[id(value)]
        shown[name] = box
    return shown


def plain(value):
    if isinstance(value, str):
        return value
    left, right = {"list": "[]", "tuple": "()", "set": "{}", "dict": "{}"}.get(value["kind"], "()")
    items = [f"{k}: {v}" if value["kind"] == "dict" else f"{k}={v}" if left == "(" and value["kind"] != "tuple" else v for k, v in value["items"]]
    if value["size"] > len(items):
        items.append("…")
    return ("" if value["kind"] in ("list", "tuple", "set", "dict") else value["kind"]) + left + ", ".join(items) + right


def tick(text):
    """ใส่กรอบโค้ดแบบ Markdown ค่าที่มี ` อยู่แล้วจะทำให้กรอบเพี้ยน"""
    return "`" + " ".join(str(text).replace("`", "'").split()) + "`"


class Tracer:
    """จดว่าแต่ละบรรทัดทำอะไรไป เป็นรายการขั้นให้หน้าเว็บเล่นทีละขั้น"""

    def __init__(self, code):
        self.steps = []
        self.stack = []  # frame ที่กำลังทำงาน จากนอกเข้าใน
        self.state = {}  # frame -> last บรรทัดที่กำลังจะทำ, vars ค่าก่อนทำ, rounds รอบของแต่ละลูป
        self.out = 0
        self.code = code
        self.nodes = {}
        for node in ast.walk(ast.parse(code)):  # ตัวในมาทีหลังจึงทับตัวนอก
            if isinstance(node, (ast.stmt, ast.excepthandler)):
                for line in range(node.lineno, node.end_lineno + 1):
                    self.nodes[line] = node

    def source(self, node):
        return ast.get_source_segment(self.code, node) or ""

    def add(self, line, note):
        frames, seen = [], {}
        for frame in self.stack:
            names = snapshot(frame.f_locals, seen)
            frames.append({"name": "" if frame.f_code.co_name == "<module>" else frame.f_code.co_name, "vars": names})
        self.out = sys.stdout.tell()
        self.steps.append({"line": line, "note": note, "frames": frames, "out": self.out})
        if len(self.steps) >= MAX_STEPS:
            raise Enough

    def __call__(self, frame, event, arg):
        code = frame.f_code
        # ข้ามไลบรารี ตัวคลาส lambda และ comprehension
        if code.co_filename != "main.py" or not (code.co_name == "<module>" or code.co_flags & 1 and code.co_name[0] != "<"):
            return None
        back = frame in self.state
        self.stack.append(frame)
        if not back:
            self.state[frame] = {"last": None, "vars": {}, "rounds": {}}
        if code.co_name != "<module>":
            args = snapshot(frame.f_locals, {})
            if back:
                note = f"กลับมาทำ {tick(code.co_name)} ต่อจากที่หยุดไว้"
            elif code.co_flags & 0x20:
                note = f"เข้า {tick(code.co_name)} ซึ่งจะส่งค่าออกมาทีละตัว"
            else:
                note = f"เข้าไปทำในฟังก์ชัน {tick(code.co_name)}"
            if args and not back:
                note += " โดย " + ", ".join(tick(f"{k} = {plain(v)}") for k, v in args.items())
            self.add(code.co_firstlineno, note)
            self.state[frame]["vars"] = args
        return self.inside

    def inside(self, frame, event, arg):
        state = self.state[frame]
        if event == "line":
            line, node = frame.f_lineno, self.nodes.get(frame.f_lineno)
            last = state["last"] and self.nodes.get(state["last"])
            if node is not last or isinstance(node, (ast.For, ast.While, ast.AsyncFor)):
                self.finish(frame, line)
                if isinstance(node, (ast.For, ast.While, ast.AsyncFor)) and not (last and node.lineno <= last.lineno <= node.end_lineno):
                    state["rounds"][node] = 0
                state["last"] = line
        elif event == "exception":
            kind, value, _ = arg
            try:
                said = str(value)
            except Exception:  # __str__ ของผู้เรียนพังเองได้
                said = ""
            if kind is not StopIteration and state["last"]:
                self.add(frame.f_lineno, f"บรรทัดนี้เกิด {tick(kind.__name__)}: {tick(said or kind.__name__)}")
            state["last"] = None
        elif event == "return":
            self.finish(frame, None, arg)
            if self.stack and self.stack[-1] is frame:
                self.stack.pop()
        return self.inside

    def finish(self, frame, next_line, result=None):
        """บรรทัดก่อนหน้าทำเสร็จแล้ว ดูว่าอะไรเปลี่ยนไป"""
        state = self.state[frame]
        line, state["last"] = state["last"], None
        if not line:
            return
        node, before = self.nodes.get(line), state["vars"]
        now = state["vars"] = snapshot(frame.f_locals, {})
        self.add(node.lineno if node else line, self.explain(node, before, now, next_line, result, state["rounds"], frame))

    def explain(self, node, before, now, next_line, result, rounds, frame):
        inside = next_line and hasattr(node, "body") and node.body[0].lineno <= next_line <= node.body[-1].end_lineno
        if isinstance(node, (ast.If, ast.While)):
            test = tick(self.source(node.test))
            used = {n.id: before[n.id] for n in ast.walk(node.test) if isinstance(n, ast.Name) and n.id in before}
            why = f" (ตอนนี้ {', '.join(tick(f'{k} = {plain(v)}') for k, v in used.items())})" if used else ""
            if isinstance(node, ast.If):
                return f"ถาม {test}{why} **จริง** จึงเข้าไปทำข้างใน" if inside else f"ถาม {test}{why} **เท็จ** จึงข้ามไป"
            if inside:
                rounds[node] = rounds.get(node, 0) + 1
                return f"รอบที่ {rounds[node]}: ถาม {test}{why} **จริง** จึงทำต่อ"
            return f"ถาม {test}{why} **เท็จ** จึงออกจากลูป"
        if isinstance(node, (ast.For, ast.AsyncFor)):
            if not inside:
                return "หยิบครบทุกตัวแล้ว จึงออกจากลูป"
            rounds[node] = rounds.get(node, 0) + 1
            names = [n.id for n in ast.walk(node.target) if isinstance(n, ast.Name) and n.id in now]
            return f"รอบที่ {rounds[node]}: หยิบตัวถัดไป ได้ " + ", ".join(tick(f"{k} = {plain(now[k])}") for k in names) if names else f"รอบที่ {rounds[node]}"
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            return f"จำฟังก์ชัน {tick(node.name)} ไว้ก่อน ยังไม่ทำข้างใน"
        if isinstance(node, ast.ClassDef):
            return f"จำแบบของ {tick(node.name)} ไว้ใช้สร้างของทีหลัง"
        if isinstance(node, (ast.Import, ast.ImportFrom)):
            return "นำเครื่องมือจากโมดูลเข้ามาใช้"
        if isinstance(node, ast.excepthandler):
            return "ตรงกับ `except` นี้ จึงเข้าไปทำข้างใน" if inside else "ไม่ตรงกับ `except` นี้"
        if isinstance(node, ast.Try):
            return "เริ่มลองทำ ถ้าพังจะกระโดดไปที่ `except`"
        if isinstance(node, ast.Break):
            return "`break` ออกจากลูปทันที"
        if isinstance(node, ast.Continue):
            return "`continue` ข้ามที่เหลือ ไปเริ่มรอบถัดไป"
        said = []
        for name, value in now.items():
            if name not in before:
                said.append(f"สร้าง {tick(name)} เก็บค่า {tick(plain(value))}")
            elif before[name] != value:
                said.append(f"{tick(name)} เปลี่ยนจาก {tick(plain(before[name]))} เป็น {tick(plain(value))}")
        said += [f"ลบ {tick(name)} ทิ้ง" for name in before if name not in now]
        printed = sys.stdout.getvalue()[self.out:].strip("\n")
        if printed:
            said.append("พิมพ์ออกจอ " + tick(printed if len(printed) < 80 else printed[:80] + "…"))
        if isinstance(node, ast.Return):
            said.append(f"ส่งค่า {tick(short(result))} กลับไปให้บรรทัดที่เรียก แล้วจบฟังก์ชัน")
        elif next_line is None and any(isinstance(n, (ast.Yield, ast.YieldFrom)) for n in ast.walk(node)):
            said.append(f"ส่งค่า {tick(short(result))} ออกไป แล้วหยุดรอ")
        if not said and isinstance(node, (ast.Assign, ast.AugAssign, ast.AnnAssign)):
            said.append("ได้ค่าเดิม ตัวแปรจึงไม่เปลี่ยน")
        return " และ ".join(said) or ("`pass` ไม่ต้องทำอะไร" if isinstance(node, ast.Pass) else "ทำบรรทัดนี้เสร็จ")


def trace(code, stdin):
    try:
        tracer = Tracer(code)
    except SyntaxError:
        tracer = None  # ให้ execute รายงาน error แบบเดียวกับตอนกดรัน
    out, _, error = execute(code, stdin, tracer)
    more = isinstance(error, Enough)
    return {"out": out, "error": explain(error) if error and not more else None, "steps": tracer.steps if tracer else [], "more": more}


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
    if job.get("trace"):
        return trace(job["code"], job["stdin"])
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
