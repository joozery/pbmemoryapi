const express = require("express");
const router = express.Router();
const db = require('../db/db'); // ✅ ต้องตรง path

// POST /api/templates
router.post("/", async (req, res) => {
    const { name, background, frame, textbox, elements } = req.body;
    try {
      const templateResult = await query(
        "INSERT INTO templates (name, background, frame, textbox) VALUES (?, ?, ?, ?)",
        [name, background, frame, textbox]
      );
  
      const templateId = templateResult.insertId;
  
      for (const el of elements) {
        await query(
          `INSERT INTO template_elements (template_id, type, text, src, x, y, width, height, fontSize)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            templateId,
            el.type,
            el.text || null,
            el.src || null,
            el.x,
            el.y,
            el.width,
            el.height,
            el.fontSize || null,
          ]
        );
      }
  
      res.status(201).json({ success: true, templateId });
    } catch (err) {
      console.error("❌ Save template error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

// GET /api/templates
router.get("/", (req, res) => {
    db.execute("SELECT * FROM templates ORDER BY created_at DESC", (err, results) => {
      if (err) {
        console.error("❌ Get templates error:", err);
        return res.status(500).json({ error: "Internal server error" });
      }
  
      res.json(results);
    });
  });

module.exports = router;