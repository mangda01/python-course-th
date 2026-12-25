"""ตรวจคอร์สทั้งหมด: เฉลยต้องผ่าน โค้ดตั้งต้นต้องไม่ผ่าน ตัวอย่างต้องรันได้  (python test_course.py)

ถ้าไม่พบปัญหา จะเขียน lessons.json ที่เว็บ GitHub Pages ใช้ให้ใหม่
"""
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor

from course import ROOT, load_lessons, run_code

jobs = []
problems = []
for n, lesson in enumerate(load_lessons(), 1):
    for q, (question, right, wrong, why) in enumerate(lesson["quiz"], 1):
        if len({right, *wrong}) != len(wrong) + 1 or not (question and why):
            problems.append(f"บท {n} ข้อ {q}: ตัวเลือกซ้ำหรือข้อมูลไม่ครบ")
    for t, task in enumerate(lesson["tasks"], 1):
        jobs.append((f"บท {n} โจทย์ {t} เฉลย", task["solution"], "", task["check"], "pass"))
        jobs.append((f"บท {n} โจทย์ {t} โค้ดตั้งต้น", task["start"], "", task["check"], "fail"))
    for e, (arg, code) in enumerate(re.findall(r"^```python ?(.*)\n([\s\S]*?)\n```$", lesson["lesson"], re.M), 1):
        stdin = arg.partition("in=")[2].replace("|", "\n") + "\n"
        jobs.append((f"บท {n} ตัวอย่าง {e}", code, stdin, None, "error" if arg.startswith("error") else "ok"))


def test(job):
    name, code, stdin, check, want = job
    result = run_code(code, stdin, check)
    got = ("pass" if result.get("passed") else "fail") if check else ("error" if result["error"] else "ok")
    return None if got == want else f"{name}: ควรเป็น {want} แต่เป็น {got}\n{result}"


with ThreadPoolExecutor(8) as pool:
    problems += filter(None, pool.map(test, jobs))
print("\n".join(problems))
print(f"ตรวจ {len(jobs)} รายการ พบปัญหา {len(problems)}")
if not problems:
    (ROOT / "lessons.json").write_text(json.dumps(load_lessons(), ensure_ascii=False), encoding="utf-8")
sys.exit(bool(problems))
