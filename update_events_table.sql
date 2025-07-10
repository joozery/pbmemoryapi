-- อัปเดตตาราง events เพื่อเพิ่มฟิลด์ใหม่สำหรับข้อมูลธนาคารและ QR Code
-- รันคำสั่งนี้ในฐานข้อมูล MySQL ของคุณ

-- เพิ่มฟิลด์ใหม่สำหรับข้อมูลธนาคาร
ALTER TABLE events 
ADD COLUMN show_bank_account BOOLEAN DEFAULT FALSE AFTER promptpay_bride,
ADD COLUMN groom_bank VARCHAR(50) NULL AFTER show_bank_account,
ADD COLUMN groom_account_number VARCHAR(20) NULL AFTER groom_bank,
ADD COLUMN groom_account_name VARCHAR(100) NULL AFTER groom_account_number,
ADD COLUMN groom_qr_code TEXT NULL AFTER groom_account_name,
ADD COLUMN bride_bank VARCHAR(50) NULL AFTER groom_qr_code,
ADD COLUMN bride_account_number VARCHAR(20) NULL AFTER bride_bank,
ADD COLUMN bride_account_name VARCHAR(100) NULL AFTER bride_account_number,
ADD COLUMN bride_qr_code TEXT NULL AFTER bride_account_name;

-- อัปเดตข้อมูลที่มีอยู่ให้มีค่าเริ่มต้น
UPDATE events SET 
show_bank_account = FALSE,
groom_bank = NULL,
groom_account_number = NULL,
groom_account_name = NULL,
groom_qr_code = NULL,
bride_bank = NULL,
bride_account_number = NULL,
bride_account_name = NULL,
bride_qr_code = NULL
WHERE show_bank_account IS NULL;

-- แสดงโครงสร้างตารางหลังจากอัปเดต
DESCRIBE events; 