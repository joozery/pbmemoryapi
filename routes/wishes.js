const express = require("express");
const router = express.Router();
const db = require("../db/db");
const multer = require("multer");

// ✅ ตั้งค่า multer
const storage = multer.memoryStorage(); 
const upload = multer({ storage });

// ✅ POST /api/wishes
router.post("/", upload.single("image"), (req, res) => {
  const { name, message, side, agreement, eventId } = req.body;

  if (!name || !message || !side || !eventId) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const imageBuffer = req.file ? req.file.buffer.toString("base64") : null;

  const sql = `
    INSERT INTO wishes (name, message, side, image, agreement, event_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.execute(
    sql,
    [name, message, side, imageBuffer, agreement == "true" || agreement === true, eventId],
    (err, result) => {
      if (err) {
        console.error("❌ Insert wish error:", err);
        return res.status(500).json({ error: "Database error" });
      }

      res.status(201).json({ success: true, wishId: result.insertId });
    }
  );
});

module.exports = router;