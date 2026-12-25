"""ตรวจคอร์สและสร้างไฟล์ .json ที่หน้าเว็บใช้  (python -X utf8 test_course.py)

Python: เฉลยต้องผ่าน โค้ดตั้งต้นต้องไม่ผ่าน ตัวอย่างต้องรันได้
ภาษาอื่น: ตรวจแค่ว่าเนื้อหาครบ ส่วนการรันจริงให้เปิด test.html ในเบราว์เซอร์
"""
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor

from course import COURSES, ROOT, load_course, load_lessons, run_code

jobs = []
problems = []
for name in COURSES:
    for n, chapter in enumerate(load_course(name), 1):
        where = f"{name} บท {n}"
        practice = name in ("bugs", "projects")  # ชุดฝึกไม่มีแบบทดสอบ มีแต่โจทย์
        if (len(chapter["quiz"]) < 5 or len(chapter["tasks"]) != 3) and not (practice and len(chapter["tasks"]) >= 4):
            problems.append(f"{where}: มี {len(chapter['quiz'])} คำถาม {len(chapter['tasks'])} โจทย์")
        if chapter["lesson"].count("```") % 2:
            problems.append(f"{where}: ``` ไม่ครบคู่")
        for q, (question, right, wrong, why) in enumerate(chapter["quiz"], 1):
            if len(wrong) != 3 or len({right, *wrong}) != 4 or not why:
                problems.append(f"{where} ข้อ {q}: ตัวเลือกซ้ำหรือไม่ครบ")
        for task in chapter["tasks"]:
            if missing := {"start", "hint", "solution", "check"} - task.keys():
                problems.append(f"{where} โจทย์ {task['title']}: ขาด {missing}")
            # โจทย์ Python ในคอร์สอื่นตรวจได้ตรงนี้เลย
            if task.get("lang") == "python":
                jobs.append((f"{where} {task['title']} เฉลย", task["solution"], "", task["check"], "pass"))
                jobs.append((f"{where} {task['title']} โค้ดตั้งต้น", task["start"], "", task["check"], "fail"))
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
    for name, data in [("lessons", load_lessons()), *((name, load_course(name)) for name in COURSES)]:
        (ROOT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
sys.exit(bool(problems))
