title = "คลาสขั้นต่อไป: สืบทอด dataclass และเมธอดพิเศษ"

lesson = r"""
บทที่แล้วสร้างคลาสเดี่ยว ๆ ได้แล้ว บทนี้ทำให้คลาสใช้โค้ดร่วมกัน และทำตัวเหมือนชนิดข้อมูลที่ติดมากับ Python

## การสืบทอด (inheritance)
คลาสลูกได้ทุกอย่างจากคลาสแม่ แล้วเพิ่มหรือเปลี่ยนเฉพาะที่ต่าง

```python
class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

    def introduce(self):
        return f"ฉันคือ{self.name} {self.speak()}"

class Cat(Animal):
    def speak(self):
        return "เหมียว"

class Dog(Animal):
    def speak(self):
        return "โฮ่ง"

for pet in [Cat("ส้ม"), Dog("ด่าง"), Animal("ปริศนา")]:
    print(pet.introduce())
```

`introduce` เขียนครั้งเดียวในแม่ แต่ได้ผลต่างกันตามลูก เพราะ `self.speak()` เรียกของตัวจริง การที่ของต่างชนิดตอบคำสั่งเดียวกันในแบบของตัวเอง เรียกว่า polymorphism

## super: เรียกของแม่
```python
class Employee:
    def __init__(self, name, salary):
        self.name = name
        self.salary = salary

    def pay(self):
        return self.salary

class Manager(Employee):
    def __init__(self, name, salary, bonus):
        super().__init__(name, salary)
        self.bonus = bonus

    def pay(self):
        return super().pay() + self.bonus

m = Manager("มะลิ", 30000, 5000)
print(m.name, m.pay())
print(isinstance(m, Employee), isinstance(m, Manager))
```

ถ้าลูกมี `__init__` ของตัวเองแล้วลืม `super().__init__(...)` ข้อมูลของแม่จะไม่ถูกตั้งค่า

## สืบทอด หรือ เก็บไว้ข้างใน
ลองพูดเป็นประโยค

- "แมว **เป็น** สัตว์" ใช้การสืบทอด
- "รถ **มี** เครื่องยนต์" เก็บเป็น attribute

ถ้าไม่แน่ใจ ให้เก็บไว้ข้างใน เพราะแก้ภายหลังง่ายกว่า และไม่ควรสืบทอดลึกเกิน 2 ชั้น

## บังคับให้ลูกเขียนเอง (ABC)
```python error
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self):
        ...

class Square(Shape):
    pass

Square()
```

ได้ `TypeError` ตั้งแต่ตอนสร้าง ดีกว่าไปพังตอนเรียก `area` ในภายหลัง

## เมธอดพิเศษ (dunder)
ชื่อที่มี `__` หัวท้ายคือจุดที่ Python เรียกให้เมื่อใช้เครื่องหมายหรือคำสั่งมาตรฐาน

| เขียน | Python เรียก |
|---|---|
| `a + b` | `a.__add__(b)` |
| `a == b` | `a.__eq__(b)` |
| `a < b` | `a.__lt__(b)` |
| `len(a)` | `a.__len__()` |
| `a[i]` | `a.__getitem__(i)` |
| `x in a` | `a.__contains__(x)` |
| `for x in a` | `a.__iter__()` |

```python
class Money:
    def __init__(self, baht):
        self.baht = baht

    def __add__(self, other):
        return Money(self.baht + other.baht)

    def __eq__(self, other):
        return isinstance(other, Money) and self.baht == other.baht

    def __lt__(self, other):
        return self.baht < other.baht

    def __repr__(self):
        return f"Money({self.baht})"

print(Money(50) + Money(30))
print(Money(5) == Money(5))
print(sorted([Money(9), Money(2)]))
```

ถ้าไม่เขียน `__eq__` ออบเจกต์สองตัวจะเท่ากันก็ต่อเมื่อเป็นตัวเดียวกันจริง ๆ แม้ข้อมูลข้างในเหมือนกันหมด

## dataclass: คลาสเก็บข้อมูลแบบไม่ต้องพิมพ์เยอะ
```python
from dataclasses import dataclass, field

@dataclass
class Item:
    name: str
    price: int
    tags: list = field(default_factory=list)

    def with_vat(self):
        return self.price * 1.07

a = Item("ไข่", 5)
b = Item("ไข่", 5)
print(a)
print(a == b)
a.tags.append("สด")
print(b.tags)
```

`@dataclass` สร้าง `__init__`, `__repr__`, `__eq__` ให้เอง

- ค่าเริ่มต้นที่เป็น list ต้องใช้ `field(default_factory=list)`
- `@dataclass(order=True)` เปรียบเทียบและเรียงลำดับได้
- `@dataclass(frozen=True)` ห้ามแก้หลังสร้าง และใช้เป็น key ของ dict ได้

## classmethod: ทางเลือกในการสร้าง
```python
from dataclasses import dataclass

@dataclass
class User:
    name: str
    age: int

    @classmethod
    def from_text(cls, text):
        name, age = text.split(",")
        return cls(name.strip(), int(age))

print(User.from_text("มะลิ, 20"))
```

`cls` คือตัวคลาส เหมาะกับการสร้างจากแหล่งต่าง ๆ เช่น ข้อความ ไฟล์ หรือ JSON ส่วน `@staticmethod` คือฟังก์ชันธรรมดาที่แค่อยู่ในคลาส ไม่รับทั้ง `self` และ `cls`

## สรุป
- `class ลูก(แม่):` และอย่าลืม `super().__init__()`
- "เป็น" ใช้สืบทอด "มี" ใช้เก็บไว้ข้างใน
- คลาสเก็บข้อมูลใช้ `@dataclass`
"""

quiz = [
    ("`class Cat(Animal):` หมายความว่าอะไร", "`Cat` ได้ทุกอย่างจาก `Animal`", ["`Cat` รับ `Animal` เป็นพารามิเตอร์", "`Animal` ได้ทุกอย่างจาก `Cat`", "`Cat` คัดลอกออบเจกต์ `Animal`"], "ในวงเล็บคือคลาสแม่"),
    ("`super().__init__(name)` ใช้ทำอะไร", "เรียก `__init__` ของคลาสแม่", ["สร้างคลาสแม่ตัวใหม่แยกต่างหาก", "ทำให้คลาสเร็วขึ้น", "ลบ `__init__` ของแม่"], "ให้แม่ตั้งค่าส่วนของตัวเอง"),
    ("ความสัมพันธ์ใดเหมาะกับการสืบทอด", "นักเรียน เป็น คน", ["รถ มี ล้อ", "บ้าน มี ห้อง", "ตะกร้า มี สินค้า"], "ใช้คำว่า เป็น ได้ จึงสืบทอดได้"),
    ("อยากให้ `a + b` ใช้กับคลาสของเราได้ ต้องเขียนอะไร", "`__add__`", ["`__plus__`", "`__sum__`", "`add`"], "Python แปล `a + b` เป็น `a.__add__(b)`"),
    ("`@dataclass` **ไม่ได้** สร้างอะไรให้", "การบันทึกลงไฟล์", ["`__init__`", "`__repr__`", "`__eq__`"], "ได้สามอย่างนั้นเป็นค่าเริ่มต้น ส่วนการบันทึกต้องทำเอง"),
    ("ค่าเริ่มต้นเป็นรายการว่างใน dataclass เขียนอย่างไร", "`field(default_factory=list)`", ["`[]`", "`None or []`", "`list`"], "เขียน `[]` ตรง ๆ Python จะ error เพื่อกันการใช้ร่วมกัน"),
    ("คลาสไม่มี `__eq__` แล้ว `Money(5) == Money(5)` ได้อะไร", "`False`", ["`True`", "เกิด error", "`None`"], "ค่าเริ่มต้นเทียบว่าเป็นออบเจกต์ตัวเดียวกันไหม"),
]

tasks = [
    dict(
        title="รูปทรง",
        ask="""สร้าง `Shape` เป็นคลาสแม่ที่มี method `describe()` คืนข้อความ `พื้นที่ 12.00` (ทศนิยม 2 ตำแหน่ง) โดยเรียก `self.area()`

แล้วสร้าง `Square(side)` และ `Circle(radius)` ที่สืบทอดจาก `Shape` โดยเขียนแค่ `__init__` กับ `area()` ใช้ `math.pi`""",
        start="import math\n\nclass Shape:\n    pass\n",
        hint='ใน `Shape.describe` เขียน `return f"พื้นที่ {self.area():.2f}"`',
        solution='import math\n\nclass Shape:\n    def describe(self):\n        return f"พื้นที่ {self.area():.2f}"\n\nclass Square(Shape):\n    def __init__(self, side):\n        self.side = side\n\n    def area(self):\n        return self.side ** 2\n\nclass Circle(Shape):\n    def __init__(self, radius):\n        self.radius = radius\n\n    def area(self):\n        return math.pi * self.radius ** 2',
        check='run()\neq("Square(3).describe()", "พื้นที่ 9.00")\neq("Circle(1).describe()", "พื้นที่ 3.14")\neq("issubclass(Square, Shape) and issubclass(Circle, Shape)", True)\nneed(code.count("def describe") == 1, "describe ควรเขียนครั้งเดียวในคลาสแม่")',
    ),
    dict(
        title="เวกเตอร์",
        ask="สร้างคลาส `Vector(x, y)` ที่บวกกันได้ด้วย `+`, เทียบกันได้ด้วย `==`, คูณตัวเลขได้ด้วย `v * 3` และ `repr` เป็น `Vector(x=1, y=2)` (`dataclass` ช่วยได้มาก)",
        start="from dataclasses import dataclass\n",
        hint="`@dataclass` ให้ `__init__`, `__eq__`, `__repr__` แล้ว เหลือเขียน `__add__` กับ `__mul__`",
        solution="from dataclasses import dataclass\n\n@dataclass\nclass Vector:\n    x: float\n    y: float\n\n    def __add__(self, other):\n        return Vector(self.x + other.x, self.y + other.y)\n\n    def __mul__(self, n):\n        return Vector(self.x * n, self.y * n)\n\nprint(Vector(1, 2) + Vector(3, 4))",
        check='run()\neq("repr(Vector(1, 2))", "Vector(x=1, y=2)")\neq("Vector(1, 2) == Vector(1, 2)", True)\neq("Vector(1, 2) == Vector(2, 1)", False)\neq("Vector(1, 2) + Vector(3, 4) == Vector(4, 6)", True)\neq("Vector(1, 2) * 3 == Vector(3, 6)", True)',
    ),
    dict(
        title="บัญชีออมทรัพย์",
        ask="""มี `Account` ให้แล้ว ห้ามแก้ สร้าง `SavingsAccount(owner, balance, rate)` ที่สืบทอดมา

- `add_interest()` เพิ่มดอกเบี้ย `balance * rate` เข้าบัญชี
- `withdraw` ต้องเหลือเงินอย่างน้อย 100 ไม่อย่างนั้น `raise ValueError` นอกนั้นใช้กฎของแม่
- `from_dict(data)` เป็น classmethod สร้างจาก dict ที่มี key `owner`, `balance`, `rate`""",
        start='class Account:\n    def __init__(self, owner, balance=0):\n        self.owner = owner\n        self.balance = balance\n\n    def withdraw(self, amount):\n        if amount <= 0 or amount > self.balance:\n            raise ValueError("ถอนไม่ได้")\n        self.balance -= amount\n\n# เขียน SavingsAccount ตรงนี้\n',
        hint='ใน `withdraw` เช็ก `self.balance - amount < 100` แล้วเรียก `super().withdraw(amount)` ส่วน `from_dict` ใช้ `return cls(**data)` ได้',
        solution='class Account:\n    def __init__(self, owner, balance=0):\n        self.owner = owner\n        self.balance = balance\n\n    def withdraw(self, amount):\n        if amount <= 0 or amount > self.balance:\n            raise ValueError("ถอนไม่ได้")\n        self.balance -= amount\n\nclass SavingsAccount(Account):\n    def __init__(self, owner, balance, rate):\n        super().__init__(owner, balance)\n        self.rate = rate\n\n    def add_interest(self):\n        self.balance += self.balance * self.rate\n\n    def withdraw(self, amount):\n        if self.balance - amount < 100:\n            raise ValueError("ต้องเหลืออย่างน้อย 100")\n        super().withdraw(amount)\n\n    @classmethod\n    def from_dict(cls, data):\n        return cls(**data)',
        check='''run()
eq("issubclass(SavingsAccount, Account)", True)
s = val("SavingsAccount('มะลิ', 1000, 0.05)")
s.add_interest()
need(abs(s.balance - 1050) < 1e-6, f"หลังคิดดอกเบี้ยควรเป็น 1050 แต่ได้ {s.balance}")
s.withdraw(950)
need(abs(s.balance - 100) < 1e-6, f"ถอน 950 ควรเหลือ 100 แต่ได้ {s.balance}")
for amount in (1, -50, 0):
    try:
        s.withdraw(amount)
    except ValueError:
        pass
    else:
        need(False, f"เหลือ 100 แล้วถอน {amount} ต้อง raise ValueError")
d = val("SavingsAccount.from_dict({'owner': 'ก้อง', 'balance': 500, 'rate': 0.1})")
need((d.owner, d.balance, d.rate) == ("ก้อง", 500, 0.1), "from_dict ตั้งค่าไม่ถูก")''',
    ),
]
