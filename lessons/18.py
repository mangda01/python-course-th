title = "generator, decorator และ context manager"

lesson = r"""
สามเรื่องนี้คือสิ่งที่แยกคนเขียน Python ได้ กับคนที่เข้าใจ Python ใช้บ่อยในไลบรารีดัง ๆ ทั้งหมด อ่านช้า ๆ และรันทุกตัวอย่าง

## generator: ผลิตทีละค่าเมื่อถูกขอ
```python
def count_up(limit):
    n = 1
    while n <= limit:
        print("  กำลังผลิต", n)
        yield n
        n += 1

for x in count_up(3):
    print("ได้รับ", x)
```

ดูลำดับที่พิมพ์ออกมา: ผลิตหนึ่ง ใช้หนึ่ง สลับกัน `yield` ส่งค่าออกไปแล้ว **หยุดค้างไว้** รอจนถูกขอค่าถัดไปจึงทำต่อจากจุดเดิม ต่างจาก `return` ที่จบเลย

## ทำไมต้องใช้
```python
import sys
numbers = [n * n for n in range(100_000)]
lazy = (n * n for n in range(100_000))
print(sys.getsizeof(numbers) > 100 * sys.getsizeof(lazy))
print(sum(lazy))
```

รายการเก็บทุกค่าในหน่วยความจำ ส่วน generator เก็บแค่ "ตอนนี้ถึงไหน" จึงเหมาะกับไฟล์ใหญ่หรือข้อมูลไม่มีที่สิ้นสุด

```python
from itertools import islice

def evens():
    n = 0
    while True:
        yield n
        n += 2

print(list(islice(evens(), 5)))
```

`while True` ไม่ค้าง เพราะผลิตเท่าที่ขอ `islice` หยิบแค่ 5 ตัวแรก

> generator ใช้ได้รอบเดียว วนจบแล้วจะว่างเปล่า

```python
g = (x for x in [1, 2, 3])
print(sum(g))
print(sum(g))
```

## ต่อเป็นสายพาน
```python
def read_lines(lines):
    for line in lines:
        yield line.strip()

def only_errors(lines):
    for line in lines:
        if "ERROR" in line:
            yield line

log = ["INFO start\n", "ERROR disk\n", "INFO ok\n", "ERROR net\n"]
for line in only_errors(read_lines(log)):
    print(line)
```

ทีละบรรทัดไหลผ่านทุกขั้น ใช้กับไฟล์หลายกิกะไบต์ได้ ถ้าจะส่งต่อทั้งชุดใช้ `yield from ชุดข้อมูล`

## closure: ฟังก์ชันที่จำค่าได้
```python
def multiplier(n):
    def multiply(x):
        return x * n
    return multiply

double = multiplier(2)
triple = multiplier(3)
print(double(10), triple(10))
```

`multiply` จำค่า `n` ไว้แม้ `multiplier` จบไปแล้ว นี่คือพื้นฐานของ decorator

## decorator: ห่อฟังก์ชันเพื่อเพิ่มความสามารถ
สมมติอยากรู้ว่าฟังก์ชันใช้เวลาเท่าไร โดยไม่แก้โค้ดข้างใน

```python
import time
from functools import wraps

def timer(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        seconds = time.perf_counter() - start
        print(f"{func.__name__} ใช้เวลาไม่ถึง {seconds + 1:.0f} วินาที")
        return result
    return wrapper

@timer
def work(n):
    return sum(range(n))

print(work(1000))
```

แยกดูทีละส่วน

1. `timer` รับฟังก์ชันเดิม แล้วคืนฟังก์ชันใหม่ชื่อ `wrapper`
2. `*args, **kwargs` รับอะไรมาก็ส่งต่อไปแบบนั้น จึงใช้กับฟังก์ชันไหนก็ได้
3. ต้อง `return result` ไม่อย่างนั้นค่าที่ได้จะหาย
4. `@timer` เหนือ `def work` เท่ากับเขียน `work = timer(work)`
5. `@wraps(func)` ให้ฟังก์ชันใหม่ยังใช้ชื่อเดิม ช่วยตอนไล่บั๊ก

## decorator ที่รับค่า
เพิ่มอีกหนึ่งชั้นด้านนอก

```python
from functools import wraps

def repeat(times):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for _ in range(times):
                result = func(*args, **kwargs)
            return result
        return wrapper
    return decorator

@repeat(3)
def hello():
    print("สวัสดี")

hello()
```

## decorator สำเร็จรูปที่ควรรู้จัก
```python
from functools import lru_cache

@lru_cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(80))
```

`lru_cache` จำคำตอบที่เคยคิดแล้ว ถ้าไม่มีบรรทัดนั้น `fib(80)` จะใช้เวลานานเกินรอ ใช้กับฟังก์ชันที่ให้ผลเดิมเสมอเมื่อค่าเข้าเหมือนเดิมเท่านั้น

## context manager: เบื้องหลัง with
`with` รับประกันว่าเปิดแล้วต้องปิด สร้างเองได้ง่ายด้วย `contextmanager`

```python
from contextlib import contextmanager

@contextmanager
def door(name):
    print("เปิดประตู", name)
    try:
        yield name.upper()
    finally:
        print("ปิดประตู", name)

try:
    with door("a") as d:
        print("อยู่ข้างใน", d)
        raise ValueError("เกิดเรื่อง")
except ValueError as e:
    print("จับได้:", e)
```

- ก่อน `yield` คือขั้นเปิด
- ค่าที่ `yield` คือสิ่งที่ได้หลัง `as`
- ใน `finally` คือขั้นปิด ทำเสมอแม้ข้างในพัง

แบบคลาสให้เขียน `__enter__` และ `__exit__` ความหมายเดียวกัน

## สรุป
- `yield` ผลิตทีละค่า ประหยัดหน่วยความจำ ใช้ได้รอบเดียว
- decorator คือฟังก์ชันที่รับฟังก์ชัน คืนฟังก์ชัน
- context manager รับประกันการเก็บกวาด
"""

quiz = [
    ("`yield` ต่างจาก `return` อย่างไร", "ส่งค่าแล้วหยุดค้างไว้ ทำต่อได้", ["ส่งค่าแล้วจบเหมือนกันทุกอย่าง", "พิมพ์ค่าออกจอ", "ส่งได้เฉพาะตัวเลข"], "เมื่อขอค่าถัดไปจะทำต่อจากจุดเดิม"),
    ("โค้ดนี้พิมพ์อะไร\n```\ng = (x for x in [1, 2])\nlist(g)\nprint(list(g))\n```", "`[]`", ["`[1, 2]`", "`[1, 2, 1, 2]`", "เกิด error"], "generator ใช้ได้รอบเดียว"),
    ("`@timer` เหนือ `def work()` เท่ากับอะไร", "`work = timer(work)`", ["`timer(work())`", "`timer = work`", "`work(timer)`"], "ชื่อเดิมถูกแทนด้วยฟังก์ชันที่ห่อแล้ว"),
    ("ใน decorator ถ้า `wrapper` ลืม `return result` จะเกิดอะไร", "ฟังก์ชันที่ห่อจะคืน `None`", ["ทำงานปกติ", "เกิด SyntaxError", "ฟังก์ชันเดิมไม่ถูกเรียก"], "ฟังก์ชันเดิมทำงาน แต่ค่าหายไป"),
    ("`*args, **kwargs` ใน `wrapper` มีไว้ทำอะไร", "รับและส่งต่อค่าทุกแบบไปยังฟังก์ชันเดิม", ["ทำให้เร็วขึ้น", "คูณและยกกำลังค่า", "บังคับโดยไวยากรณ์ของ `@`"], "ทำให้ห่อฟังก์ชันใดก็ได้"),
    ("`lru_cache` เหมาะกับฟังก์ชันแบบใด", "ค่าเข้าเหมือนเดิมให้ผลเหมือนเดิมเสมอ", ["อ่านเวลาปัจจุบัน", "สุ่มตัวเลข", "เขียนไฟล์"], "เพราะครั้งต่อไปจะคืนคำตอบที่จำไว้โดยไม่ทำงานจริง"),
    ("ใน `@contextmanager` ทำไมต้องวางขั้นปิดไว้ใน `finally`", "ให้ปิดเสมอแม้ใน `with` เกิด error", ["ให้ปิดก่อนเปิด", "ให้ทำงานเร็วขึ้น", "ไม่จำเป็น วางตรงไหนก็เหมือนกัน"], "ถ้าไม่มี `finally` ขั้นปิดจะถูกข้ามเมื่อเกิด error"),
]

tasks = [
    dict(
        title="แบ่งเป็นชุด",
        ask="เขียน generator `chunks(items, size)` ที่ส่งออกทีละชุด ชุดละ `size` ตัว ชุดสุดท้ายอาจสั้นกว่า เช่น `list(chunks([1,2,3,4,5], 2))` ได้ `[[1, 2], [3, 4], [5]]` ต้องใช้ `yield`",
        start="def chunks(items, size):\n    pass\n",
        hint="วน `range(0, len(items), size)` แล้ว `yield items[i:i + size]`",
        solution="def chunks(items, size):\n    for i in range(0, len(items), size):\n        yield items[i:i + size]\n\nprint(list(chunks([1, 2, 3, 4, 5], 2)))",
        check='run()\nneed("yield" in code, "ข้อนี้ต้องใช้ yield")\neq("list(chunks([1, 2, 3, 4, 5], 2))", [[1, 2], [3, 4], [5]])\neq("list(chunks([], 3))", [])\neq("list(chunks([1, 2], 5))", [[1, 2]])',
    ),
    dict(
        title="decorator นับครั้ง",
        ask="เขียน decorator `counted` ที่นับว่าฟังก์ชันถูกเรียกกี่ครั้ง เก็บใน attribute `calls` เช่น เรียก `hi()` สองครั้งแล้ว `hi.calls` เป็น `2` ฟังก์ชันต้องรับค่าและคืนค่าได้เหมือนเดิม และชื่อ `__name__` ต้องไม่เปลี่ยน",
        start="from functools import wraps\n\ndef counted(func):\n    return func\n",
        hint="ใน `wrapper` ทำ `wrapper.calls += 1` แล้วคืนผลของ `func(*args, **kwargs)` อย่าลืมตั้ง `wrapper.calls = 0` ก่อน `return wrapper`",
        solution="from functools import wraps\n\ndef counted(func):\n    @wraps(func)\n    def wrapper(*args, **kwargs):\n        wrapper.calls += 1\n        return func(*args, **kwargs)\n    wrapper.calls = 0\n    return wrapper\n\n@counted\ndef add(a, b):\n    return a + b\n\nprint(add(1, b=2), add.calls)",
        check='''run()
counted = val("counted")
@counted
def add(a, b=1):
    return a + b
@counted
def other():
    pass
need(add.calls == 0, f"ยังไม่เรียก calls ต้องเป็น 0 แต่ได้ {add.calls}")
need((add(2), add(2, b=5)) == (3, 7), "ฟังก์ชันที่ห่อต้องรับและคืนค่าเหมือนเดิม")
need(add.calls == 2, f"เรียก 2 ครั้ง calls ต้องเป็น 2 แต่ได้ {add.calls}")
need(other.calls == 0, "แต่ละฟังก์ชันต้องนับแยกกัน")
need(add.__name__ == "add", "ใช้ @wraps(func) เพื่อรักษาชื่อเดิม")''',
    ),
    dict(
        title="ลองใหม่เมื่อพัง",
        ask="""ใช้จริงบ่อยมากเวลาต่อเน็ต เขียน decorator แบบรับค่า `retry(times)` ที่เรียกฟังก์ชันซ้ำเมื่อเกิด `Exception` รวมไม่เกิน `times` ครั้ง

- สำเร็จครั้งไหนก็คืนค่าทันที
- ถ้าพังครบทุกครั้ง ให้ปล่อย error ครั้งสุดท้ายออกไป""",
        start="def retry(times):\n    pass\n",
        hint="โครงสามชั้นแบบ `repeat` ในบทเรียน ใน `except Exception:` เช็กว่าเป็นรอบสุดท้ายไหม (`attempt == times`) ถ้าใช่ให้ `raise` เฉย ๆ",
        solution="from functools import wraps\n\ndef retry(times):\n    def decorator(func):\n        @wraps(func)\n        def wrapper(*args, **kwargs):\n            for attempt in range(1, times + 1):\n                try:\n                    return func(*args, **kwargs)\n                except Exception:\n                    if attempt == times:\n                        raise\n        return wrapper\n    return decorator",
        check='''run()
retry = val("retry")
need(callable(retry(3)), "retry(3) ต้องคืน decorator")
log = []
@retry(3)
def flaky(ok_at):
    log.append(1)
    if len(log) < ok_at:
        raise ValueError(f"ครั้งที่ {len(log)}")
    return "สำเร็จ"
need(flaky(3) == "สำเร็จ" and len(log) == 3, f"ควรสำเร็จในครั้งที่ 3 แต่เรียกไป {len(log)} ครั้ง")
log.clear()
need(flaky(1) == "สำเร็จ" and len(log) == 1, "สำเร็จครั้งแรกแล้วต้องไม่เรียกซ้ำ")
log.clear()
try:
    flaky(99)
except ValueError as e:
    need(str(e) == "ครั้งที่ 3" and len(log) == 3, f"ต้องลอง 3 ครั้งแล้วปล่อย error ครั้งสุดท้าย แต่ได้ {e} หลังเรียก {len(log)} ครั้ง")
else:
    need(False, "พังครบแล้วต้องปล่อย error ออกมา")''',
    ),
]
