const express = require("express");
const router = express.Router();
const db = require('../db/db'); // เชื่อมต่อฐานข้อมูลแบบ mysql2 ปกติ (ไม่ใช่ promise)

// POST /api/templates
router.post("/", (req, res) => {
  const { name, background, frame, textbox, elements } = req.body;

  db.execute(
    "INSERT INTO templates (name, background, frame, textbox) VALUES (?, ?, ?, ?)",
    [name, background, frame, textbox],
    (err, result) => {
      if (err) {
        console.error("❌ Insert template error:", err);
        return res.status(500).json({ error: "DB error" });
      }

      const templateId = result.insertId;

      if (!elements || elements.length === 0) {
        return res.status(201).json({ success: true, templateId });
      }

      const insertTasks = elements.map((el) => {
        return new Promise((resolve, reject) => {
          db.execute(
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
            ],
            (err) => {
              if (err) return reject(err);
              resolve();
            }
          );
        });
      });

      Promise.all(insertTasks)
        .then(() => {
          res.status(201).json({ success: true, templateId });
        })
        .catch((err) => {
          console.error("❌ Insert element error:", err);
          res.status(500).json({ error: "Element insert failed" });
        });
    }
  );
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

// GET /api/templates/:id - ดึง template พร้อม elements
router.get("/:id", (req, res) => {
    const templateId = req.params.id;
  
    db.execute("SELECT * FROM templates WHERE id = ?", [templateId], (err, templateResults) => {
      if (err || templateResults.length === 0) {
        console.error("❌ Get template error:", err);
        return res.status(404).json({ error: "Template not found" });
      }
  
      const template = templateResults[0];
  
      db.execute(
        "SELECT * FROM template_elements WHERE template_id = ?",
        [templateId],
        (err, elementResults) => {
          if (err) {
            console.error("❌ Get template elements error:", err);
            return res.status(500).json({ error: "Element fetch failed" });
          }
  
          res.json({ ...template, elements: elementResults });
        }
      );
    });
  });

  // PUT /api/templates/:id - แก้ไข template + ลบและเพิ่ม elements ใหม่
router.put("/:id", (req, res) => {
    const templateId = req.params.id;
    const { name, background, frame, textbox, elements } = req.body;
  
    db.execute(
      "UPDATE templates SET name = ?, background = ?, frame = ?, textbox = ? WHERE id = ?",
      [name, background, frame, textbox, templateId],
      (err) => {
        if (err) {
          console.error("❌ Update template error:", err);
          return res.status(500).json({ error: "Update failed" });
        }
  
        // ลบ elements เก่าก่อน
        db.execute("DELETE FROM template_elements WHERE template_id = ?", [templateId], (err) => {
          if (err) {
            console.error("❌ Delete old elements error:", err);
            return res.status(500).json({ error: "Delete elements failed" });
          }
  
          const insertTasks = elements.map((el) => {
            return new Promise((resolve, reject) => {
              db.execute(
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
                ],
                (err) => {
                  if (err) return reject(err);
                  resolve();
                }
              );
            });
          });
  
          Promise.all(insertTasks)
            .then(() => res.json({ success: true }))
            .catch((err) => {
              console.error("❌ Insert updated elements error:", err);
              res.status(500).json({ error: "Insert elements failed" });
            });
        });
      }
    );
  });

  router.delete('/:id', (req, res) => {
    const id = req.params.id;
  
    db.execute("DELETE FROM templates WHERE id = ?", [id], (err, result) => {
      if (err) {
        console.error("❌ ลบ template ล้มเหลว:", err);
        return res.status(500).json({ error: "Delete failed" });
      }
  
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "ไม่พบเทมเพลต" });
      }
  
      return res.json({ success: true });
    });
  });

module.exports = router;