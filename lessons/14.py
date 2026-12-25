title = "โมดูล ไลบรารี และ pip"

lesson = r"""
โมดูลคือไฟล์ `.py` ที่มีคำสั่งพร้อมใช้ เราไม่ต้องเขียนทุกอย่างเอง Python มีโมดูลติดมาให้หลายร้อยตัว และมีของคนอื่นให้ติดตั้งเพิ่มอีกหลายแสนตัว

## วิธี import
```python
import math
from random import randint, choice
import datetime as dt

print(math.sqrt(16))
print(randint(1, 6))
print(choice(["หัว", "ก้อย"]))
print(dt.date(2026, 12, 25))
```

- `import math` ใช้ผ่านชื่อ `math.` เห็นชัดว่ามาจากไหน
- `from x import y` หยิบเฉพาะบางตัว
- `as` ตั้งชื่อย่อ
- เลี่ยง `from x import *` เพราะไม่รู้ว่าได้ชื่ออะไรมาบ้าง และอาจทับของเดิม

## random: สุ่ม
```python
import random
random.seed(1)
print(random.randint(1, 100))
print(random.random())
deck = ["A", "K", "Q", "J"]
random.shuffle(deck)
print(deck)
print(random.sample(range(1, 50), 6))
```

- `randint(1, 100)` **รวม** 100 ด้วย ต่างจาก `range`
- `seed` ทำให้ผลสุ่มเหมือนเดิมทุกครั้ง ใช้ตอนทดสอบ
- รหัสผ่านหรือรหัสลับห้ามใช้ `random` ให้ใช้โมดูล `secrets`

## datetime: วันที่และเวลา
```python
from datetime import date, datetime, timedelta

start = date(2026, 12, 25)
print(start + timedelta(days=30))
new_year = date(2027, 1, 1)
print((new_year - start).days)
print(start.strftime("%d/%m/%Y"))
when = datetime.strptime("25/12/2026 14:30", "%d/%m/%Y %H:%M")
print(when.hour, when.weekday())
```

- ลบวันที่กันได้ `timedelta`
- `strftime` แปลงวันที่เป็นข้อความ `strptime` แปลงข้อความเป็นวันที่
- `weekday()` ให้ 0 คือวันจันทร์
- วันเวลาปัจจุบันใช้ `datetime.now()`

## collections และตัวช่วยอื่น
```python
from collections import Counter, defaultdict

print(Counter("mississippi").most_common(2))
groups = defaultdict(list)
for word in ["ant", "bee", "ape"]:
    groups[word[0]].append(word)
print(dict(groups))
```

| โมดูล | ใช้ทำอะไร |
|---|---|
| `pathlib` | ที่อยู่ไฟล์ |
| `json` `csv` | อ่านเขียนข้อมูล |
| `re` | ค้นข้อความตามรูปแบบ |
| `statistics` | ค่าเฉลี่ย มัธยฐาน |
| `time` | จับเวลา หน่วงเวลา |
| `subprocess` | สั่งโปรแกรมอื่น |
| `sqlite3` | ฐานข้อมูล |

## re: ค้นด้วยรูปแบบ
```python
import re
text = "โทร 081-234-5678 หรือ 02-111-2222"
print(re.findall(r"\d{2,3}-\d{3}-\d{4}", text))
print(re.sub(r"\d", "x", "รหัส 1234"))
```

`\d` คือตัวเลข `{2,3}` คือ 2 ถึง 3 ตัว ใส่ `r` หน้าข้อความเพื่อให้ `\` เป็นตัวอักษรธรรมดา ถ้า `in` หรือ `split` ทำได้ก็ไม่ต้องใช้ `re`

## สร้างโมดูลเอง
ไฟล์ `.py` ทุกไฟล์คือโมดูล วางไว้โฟลเดอร์เดียวกันแล้ว import ชื่อไฟล์ (ไม่มี .py) ตัวอย่างนี้เขียนไฟล์ขึ้นมาแล้ว import ให้ดู

```python
code = '''
def vat(price):
    return price * 0.07

if __name__ == "__main__":
    print("รันไฟล์นี้ตรง ๆ")
'''
with open("shop.py", "w", encoding="utf-8") as f:
    f.write(code)

import shop
print(round(shop.vat(100), 2))
```

`if __name__ == "__main__":` หมายถึง "ทำเฉพาะเมื่อรันไฟล์นี้โดยตรง" จึงไม่พิมพ์ตอนถูก import ควรใส่ในทุกไฟล์ที่ทั้งรันได้และถูก import ได้

> อย่าตั้งชื่อไฟล์ซ้ำกับโมดูล เช่น `random.py` หรือ `json.py` เพราะ Python จะหยิบไฟล์ของคุณแทนของจริง

## pip: ติดตั้งของคนอื่น
พิมพ์คำสั่งเหล่านี้ใน PowerShell ไม่ใช่ในโค้ด Python

```
python -m pip install requests
python -m pip list
python -m pip uninstall requests
```

| ไลบรารี | ใช้ทำอะไร |
|---|---|
| `requests` | คุยกับเว็บ |
| `pandas` | ตารางข้อมูลขนาดใหญ่ |
| `matplotlib` | กราฟ |
| `openpyxl` | ไฟล์ Excel |
| `flask` `fastapi` | ทำเว็บและ API |
| `pytest` | ทดสอบโค้ด |

> ใครก็อัปโหลดขึ้น PyPI ได้ เช็กการสะกดชื่อและความน่าเชื่อถือก่อนติดตั้ง ชื่อที่สะกดคล้ายของดังอาจเป็นของปลอม

## venv: แยกห้องให้แต่ละงาน
งานคนละตัวอาจต้องใช้ไลบรารีคนละเวอร์ชัน `venv` สร้างห้องแยกให้

```
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install requests
python -m pip freeze > requirements.txt
```

คนอื่นติดตั้งตามได้ด้วย `python -m pip install -r requirements.txt` ถ้า PowerShell ไม่ยอมให้รัน Activate ให้เรียก `.venv\Scripts\python.exe` ตรง ๆ แทนได้

## อ่านคู่มือเป็น
```python
import math
print(math.gcd.__doc__)
print([name for name in dir(math) if "log" in name])
```

คู่มือเต็มอยู่ที่ docs.python.org ก่อนเขียนอะไรใหม่ ลองหาก่อนว่ามีคนทำไว้แล้วไหม

## สรุป
- `import` ของที่มีอยู่ก่อนเขียนเอง
- ไฟล์ `.py` ทุกไฟล์เป็นโมดูลได้ ใส่ `if __name__ == "__main__":`
- หนึ่งงานหนึ่ง `venv`
"""

quiz = [
    ("หลัง `import math` เรียก `sqrt` อย่างไร", "`math.sqrt(9)`", ["`sqrt(9)`", "`import.sqrt(9)`", "`math(sqrt, 9)`"], "ถ้าอยากเรียก `sqrt` เฉย ๆ ต้อง `from math import sqrt`"),
    ("`random.randint(1, 6)` ได้เลขใดได้บ้าง", "1 ถึง 6 รวม 6", ["1 ถึง 5", "0 ถึง 6", "0 ถึง 5"], "`randint` รวมทั้งสองปลาย"),
    ("`if __name__ == \"__main__\":` ใช้ทำอะไร", "ให้โค้ดทำงานเฉพาะเมื่อรันไฟล์นั้นโดยตรง", ["ทำให้โปรแกรมเร็วขึ้น", "บังคับให้ต้องมี ไม่อย่างนั้น error", "ตั้งชื่อโปรแกรม"], "เมื่อถูก import ค่า `__name__` จะเป็นชื่อโมดูล"),
    ("ตั้งชื่อไฟล์ตัวเองว่า `random.py` เกิดปัญหาอะไร", "`import random` จะได้ไฟล์ของเราแทนของจริง", ["Python ลบไฟล์ทิ้ง", "ไม่มีปัญหา", "รันไฟล์ไม่ได้เลย"], "Python หาในโฟลเดอร์ของสคริปต์ก่อน"),
    ("`venv` มีไว้ทำอะไร", "แยกไลบรารีของแต่ละงานออกจากกัน", ["ทำให้โค้ดเร็วขึ้น", "ป้องกันไวรัส", "สำรองข้อมูล"], "แต่ละงานใช้เวอร์ชันของตัวเองได้"),
    ("`date(2026, 1, 10) - date(2026, 1, 1)` ได้ชนิดใด", "`timedelta`", ["`date`", "`int`", "`str`"], "เอาจำนวนวันด้วย `.days` ได้ 9"),
    ("สร้างรหัสลับแบบสุ่มควรใช้โมดูลใด", "`secrets`", ["`random`", "`math`", "`time`"], "`random` เดาย้อนได้ ไม่เหมาะกับความปลอดภัย"),
]

tasks = [
    dict(
        title="นับวัน",
        ask="เขียน `days_between(a, b)` รับข้อความวันที่แบบ `25/12/2026` สองค่า คืนจำนวนวันที่ห่างกันเป็นบวกเสมอ",
        start="from datetime import datetime\n\ndef days_between(a, b):\n    pass\n",
        hint='`datetime.strptime(a, "%d/%m/%Y")` แล้วลบกัน ใช้ `.days` กับ `abs()`',
        solution='from datetime import datetime\n\ndef days_between(a, b):\n    form = "%d/%m/%Y"\n    gap = datetime.strptime(a, form) - datetime.strptime(b, form)\n    return abs(gap.days)\n\nprint(days_between("25/12/2026", "01/01/2027"))',
        check='run()\neq("days_between(\'25/12/2026\', \'01/01/2027\')", 7)\neq("days_between(\'01/03/2024\', \'01/02/2024\')", 29)\neq("days_between(\'05/05/2026\', \'05/05/2026\')", 0)',
    ),
    dict(
        title="ทอยลูกเต๋า",
        ask="เขียน `roll(times)` ที่ทอยลูกเต๋า 6 หน้า `times` ครั้ง แล้วคืน dict ที่มี key 1 ถึง 6 **ครบทุกหน้า** (หน้าที่ไม่ออกเป็น 0) และ value คือจำนวนครั้ง",
        start="import random\n\ndef roll(times):\n    pass\n",
        hint="สร้าง dict ที่มี 1 ถึง 6 เป็น 0 ก่อน แล้ววนทอย `result[random.randint(1, 6)] += 1`",
        solution="import random\n\ndef roll(times):\n    result = {}\n    for face in range(1, 7):\n        result[face] = 0\n    for _ in range(times):\n        result[random.randint(1, 6)] += 1\n    return result\n\nprint(roll(600))",
        check='run()\neq("roll(0)", {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0})\nr = val("roll(6000)")\nneed(sorted(r) == [1, 2, 3, 4, 5, 6], f"ต้องมี key 1 ถึง 6 แต่ได้ {sorted(r)}")\nneed(sum(r.values()) == 6000, "จำนวนครั้งรวมต้องเท่ากับ times")\nneed(min(r.values()) > 700, f"การสุ่มดูไม่สม่ำเสมอ: {r}")',
    ),
    dict(
        title="ดึงแฮชแท็ก",
        ask="เขียน `hashtags(text)` ที่คืนแฮชแท็กภาษาอังกฤษทั้งหมดเป็นตัวเล็ก ไม่มี `#` เรียงตามจำนวนที่พบจากมากไปน้อย ไม่ซ้ำกัน เช่น `\"#Cat #dog #cat\"` ได้ `['cat', 'dog']` ใช้ `re` และ `Counter`",
        start="import re\nfrom collections import Counter\n\ndef hashtags(text):\n    pass\n",
        hint=r'`re.findall(r"#(\w+)", text.lower())` แล้วใช้ `Counter(...).most_common()` ซึ่งให้คู่ (คำ, จำนวน)',
        solution='import re\nfrom collections import Counter\n\ndef hashtags(text):\n    found = re.findall(r"#(\\w+)", text.lower())\n    result = []\n    for tag, count in Counter(found).most_common():\n        result.append(tag)\n    return result\n\nprint(hashtags("#Cat #dog #cat"))',
        check='run()\neq("hashtags(\'#Cat #dog #cat\')", ["cat", "dog"])\neq("hashtags(\'no tags\')", [])\neq("hashtags(\'#a, #b! #b. #c #b #c\')", ["b", "c", "a"])',
    ),
]
