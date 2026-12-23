# Astraveil Web

อัปโหลด index.html พร้อมโฟลเดอร์ css, js และ assets ไปยัง static web host โดยคงโครงสร้างเดิม เปิดผ่านเว็บเซิร์ฟเวอร์ในเครื่องได้เช่นกัน

- css/ รูปแบบหน้าจอ โหลดตามลำดับใน index.html
- js/ กติกา ข้อมูลเกม และหน้าจอ โหลดตามลำดับใน index.html
- js/assets.js รายการพาธภาพชุดหลัก อยู่ใน assets/images/
- assets/boss/ ภาพบอสและฉากเพิ่มเติม แก้รายการใน js/assets-extra.js

เซฟใช้ localStorage ของเว็บไซต์เดิม หากเปลี่ยนโดเมนให้ส่งออกและนำเข้าเซฟในเกม
