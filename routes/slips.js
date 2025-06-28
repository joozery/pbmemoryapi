const express = require('express');
const router = express.Router();
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const db = require("../db/db");
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// ตั้งค่า Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ตั้งค่า storage สำหรับ multer
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'slips',
    allowedFormats: ['jpg', 'jpeg', 'png'], // ← F ตัวใหญ่
  },
});
const upload = multer({ storage: storage });

// POST /api/slips/upload
router.post('/upload', upload.single('slip'), async (req, res) => {
  try {
    const { name, side, amount, eventId } = req.body;
    if (!req.file) {
      return res.status(400).json({ error: 'No slip file uploaded' });
    }
    const slipUrl = req.file.path;

    // บันทึกลงฐานข้อมูล
    await db.query(
      'INSERT INTO slips (event_id, name, side, amount, slip_url, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [eventId, name, side, amount, slipUrl]
    );

    res.json({ success: true, slipUrl });
  } catch (err) {
    console.error('Upload slip error:', err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

module.exports = router;