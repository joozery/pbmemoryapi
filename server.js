// server.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const db = require('./db/db'); // เชื่อม MySQL Pool
const path = require('path');

// โหลด .env
dotenv.config();

// สร้างแอป Express
const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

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

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Unhandled Error:', err);
  
  // Log stack trace in development
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }
  
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message
  });
});

// 404 handler
app.use('*', (req, res) => {
  console.log(`❌ 404 - Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({ error: 'Route not found' });
});

// Port
const PORT = process.env.PORT || 5000;

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down gracefully');
  db.end().then(() => {
    console.log('✅ MySQL connection closed');
    process.exit(0);
  }).catch((err) => {
    console.error('❌ Error closing MySQL connection:', err);
    process.exit(1);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down gracefully');
  db.end().then(() => {
    console.log('✅ MySQL connection closed');
    process.exit(0);
  }).catch((err) => {
    console.error('❌ Error closing MySQL connection:', err);
    process.exit(1);
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});
