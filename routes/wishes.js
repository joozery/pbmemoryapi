// routes/wishes.js
const express = require("express");
const router = express.Router();
const db = require("../db/db");

// POST /api/wishes
router.post("/", (req, res) => {
  const { event_id, name, message, side, image_url } = req.body;

  const query = `
    INSERT INTO wishes (event_id, name, message, side, image_url)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.execute(query, [event_id, name, message, side, image_url], (err, result) => {
    if (err) {
      console.error("❌ Insert wish failed:", err);
      return res.status(500).json({ error: "Insert failed" });
    }
    res.json({ success: true, id: result.insertId });
  });
});

module.exports = router;