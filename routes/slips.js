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
    allowedFormats: ['jpg', 'jpeg', 'png'], // F ตัวใหญ่
  },
});
const upload = multer({ storage: storage });

// GET /api/slips - ดึง slip ทั้งหมด
router.get('/', (req, res) => {
  const { eventId } = req.query;
  
  let query = 'SELECT * FROM slips';
  let params = [];
  
  if (eventId) {
    query += ' WHERE event_id = ?';
    params.push(eventId);
  }
  
  query += ' ORDER BY created_at DESC';
  
  db.query(query, params, (err, results) => {
    if (err) {
      console.error('Get slips error:', err);
      return res.status(500).json({ error: 'Failed to get slips' });
    }
    res.json(results);
  });
});

// GET /api/slips/event/:eventId - ดึง slip ตาม eventId
router.get('/event/:eventId', (req, res) => {
  const { eventId } = req.params;
  
  db.query(
    'SELECT * FROM slips WHERE event_id = ? ORDER BY created_at DESC',
    [eventId],
    (err, results) => {
      if (err) {
        console.error('Get slips by event error:', err);
        return res.status(500).json({ error: 'Failed to get slips' });
      }
      res.json(results);
    }
  );
});

// GET /api/slips/summary - ดึงสรุปยอด slip ทั้งหมด
router.get('/summary', (req, res) => {
  db.query(`
    SELECT 
      e.id as event_id,
      e.title as event_name,
      COUNT(s.id) as total_slips,
      SUM(CASE WHEN s.side = 'bride' THEN s.amount ELSE 0 END) as total_bride,
      SUM(CASE WHEN s.side = 'groom' THEN s.amount ELSE 0 END) as total_groom,
      SUM(s.amount) as total_amount
    FROM events e
    LEFT JOIN slips s ON e.id = s.event_id
    GROUP BY e.id, e.title
    ORDER BY e.created_at DESC
  `, (err, results) => {
    if (err) {
      console.error('Get slip summary error:', err);
      return res.status(500).json({ error: 'Failed to get slip summary' });
    }
    res.json(results);
  });
});

// POST /api/slips/upload
router.post('/upload', upload.single('slip'), (req, res) => {
  const { name, side, amount, eventId } = req.body;
  if (!req.file) {
    return res.status(400).json({ error: 'No slip file uploaded' });
  }
  const slipUrl = req.file.path;

  db.query(
    'INSERT INTO slips (event_id, name, side, amount, slip_url, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
    [eventId, name, side, amount, slipUrl],
    (err, results) => {
      if (err) {
        console.error('Upload slip error:', err);
        return res.status(500).json({ error: 'Upload failed' });
      }
      res.json({ success: true, slipUrl });
    }
  );
});

module.exports = router;