// server.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connection = require('./db/db'); // เชื่อม MySQL
const path = require('path');

// โหลด .env
dotenv.config();

// สร้างแอป Express
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ เสิร์ฟ static หน้า UI จากโฟลเดอร์ public
app.use(express.static(path.join(__dirname, 'public')));

// ✅ ถ้า root ถูกเรียก → ส่งไฟล์ index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==== Routes อื่นๆ ====
// ตัวอย่าง (สามารถเปิดใช้งานภายหลัง)
// const eventRoutes = require('./routes/events');
// app.use('/api/events', eventRoutes);
// ==== Routes อื่นๆ ====
const adminRoutes = require('./routes/admin');
const cardAssetRoutes = require('./routes/cardAssets'); // ✅ เพิ่มบรรทัดนี้
const eventRoutes = require('./routes/events');
const templatesRouter = require("./routes/templates");
const wishesRoutes = require("./routes/wishes"); // ← ถ้าไฟล์ไม่อยู่จริง หรือ export ไม่ถูกจะพัง
const slipsRouter = require('./routes/slips');

app.use('/api/admin', adminRoutes);
app.use('/api/card-assets', cardAssetRoutes); // ✅ เพิ่มบรรทัดนี้
app.use('/api/events', eventRoutes); // ✅
app.use("/api/templates", templatesRouter);
app.use("/api/wishes", wishesRoutes);
app.use('/api/slips', slipsRouter);

// Port
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});
