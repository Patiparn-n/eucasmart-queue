# 🌿 EucaSmart Queue

ระบบจัดการคิวและโควตาจำหน่ายกล้ายูคาลิปตัส สำหรับกลุ่มบริษัทชัยโย
(ต้นแบบ/Prototype เพื่อส่งมอบให้ฝ่าย MIS พัฒนาต่อ)

## 🔗 เดโมออนไลน์

หลังเปิด GitHub Pages แล้ว จะเข้าใช้งานได้ที่:
`https://<username>.github.io/eucasmart-queue/`

## 👤 บัญชีทดลอง

รหัสผ่านทุกบัญชี: `demo1234` (หรือคลิกปุ่มบัญชีทดลองที่หน้า Login เพื่อกรอกอัตโนมัติ)

| บทบาท | อีเมล | หน้าที่ |
|---|---|---|
| พนักงานขาย (Sales) | `sompong@company.com` | สร้างออเดอร์ / ประวัติ / ผลงานรายเดือน |
| แปลงเพาะ (Nursery) | `wichai@company.com` | คิวหน้าลาน / นำเข้าสต็อก |
| ผู้ดูแลระบบ (Admin) | `mana@company.com` | ภาพรวม / ตั้งค่า / จัดการผู้ใช้ |
| ผู้ตรวจสอบ (Auditor) | `suda@company.com` | ประวัติการใช้งาน / ส่งออกรายงาน |

## ✨ ความสามารถหลัก

- 📅 พยากรณ์สต็อกล่วงหน้า 30 วัน แยกตาม **สายพันธุ์ (SS11/SS13/SS14)** และ **เกรด (A/B)**
- 📝 สร้างออเดอร์จอง/เงินสด พร้อมราคาตามเกรด และตรวจสอบเบอร์โทร/เลขบัตรประชาชนไทย
- 🚛 คิวหน้าลานแบบเรียลไทม์ (จองก่อน–เงินสดทีหลัง, FIFO) และกดจ่ายกล้า
- 📈 หน้าผลงานรายเดือนสำหรับพนักงานส่งเสริม (ค่าตอบแทนคำนวณในระบบ HR แยกต่างหาก)
- ⚙️ ตั้งค่าราคา/โควตา/โหมดฤดูกาล และจัดการผู้ใช้งาน
- 📜 บันทึกการใช้งาน (Audit Trail) และส่งออกรายงาน CSV

## 🛠️ เทคโนโลยี

เว็บ static ล้วน (HTML + CSS + JavaScript ไม่มี framework) — ข้อมูลปัจจุบันเป็นข้อมูลจำลอง (mock) เก็บใน `localStorage` ของเบราว์เซอร์
เพื่อใช้งานจริง ฝ่าย MIS ต้องพัฒนา backend + ฐานข้อมูลจริง และย้าย business logic/การตรวจสอบไปฝั่งเซิร์ฟเวอร์

## ▶️ รันในเครื่อง

**วิธีที่ 1 (ง่ายสุด):** ดับเบิลคลิก `index.html` เปิดในเบราว์เซอร์

**วิธีที่ 2 (มีเว็บเซิร์ฟเวอร์):** รันผ่าน PowerShell แล้วเปิด http://localhost:8123
```powershell
powershell -ExecutionPolicy Bypass -File .claude/static-server.ps1 -Port 8123
```

## 📁 โครงสร้าง

```
index.html            หน้าหลัก + โครง app
src/
  api/client.js       ชั้นข้อมูล (mock + persist localStorage)
  auth/login.js       ระบบล็อกอิน + เมนูตามบทบาท
  modules/            หน้าจอแยกตามบทบาท (sales / nursery / admin / auditor)
  components/         คอมโพเนนต์ที่ใช้ซ้ำ (modal, toast, queue-card ฯลฯ)
  utils/              router, state, date, validators
  styles/             CSS
```

---
🌱 Powered by SAAA Group · FSC Certified Process
