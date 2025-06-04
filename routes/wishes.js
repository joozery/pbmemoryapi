// routes/wishes.js
const express = require("express");
const router = express.Router();
const db = require("../db/db");

// POST /api/wishes
router.post("/", (req, res) => {
    const { name, message, side, image, agreement, event_id } = req.body;
  
    if (!name || !message || !side || !event_id) {
      return res.status(400).json({ error: "Missing required fields" });
    }
  
    const sql = `
      INSERT INTO wishes (name, message, side, image, agreement, event_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
  
    db.execute(
      sql,
      [name, message, side, image || null, agreement || false, event_id],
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