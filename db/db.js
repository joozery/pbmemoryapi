// db/db.js
const mysql = require('mysql2');
require('dotenv').config();

// สร้าง Connection Pool แทน Single Connection
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  acquireTimeout: 60000,
  timeout: 60000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  reconnect: true,
  // การตั้งค่าสำหรับ production
  idleTimeout: 300000, // 5 นาที
  maxIdle: 10,
  maxReuse: 1000,
  // ตั้งค่า timezone
  timezone: '+07:00'
});

// ทดสอบการเชื่อมต่อ
pool.getConnection((err, connection) => {
  if (err) {
    console.error('❌ MySQL Connection Pool Error:', err);
    
    // ถ้าเป็น production จะไม่หยุดทำงาน แต่จะลองเชื่อมต่อใหม่
    if (process.env.NODE_ENV === 'production') {
      console.log('⚠️  Continuing in production mode, will retry connections...');
    } else {
      process.exit(1);
    }
  } else {
    console.log('✅ MySQL Connected!');
    connection.release(); // คืน connection กลับไปที่ pool
  }
});

// สร้าง wrapper function สำหรับ query ที่มี error handling
const query = (sql, params) => {
  return new Promise((resolve, reject) => {
    pool.query(sql, params, (err, results) => {
      if (err) {
        console.error('❌ Database Query Error:', err);
        reject(err);
      } else {
        resolve(results);
      }
    });
  });
};

// สร้าง execute method เพื่อ compatibility
const execute = (sql, params) => {
  return query(sql, params);
};

// Export pool และ methods
module.exports = {
  pool,
  query,
  execute,
  // รักษา compatibility กับโค้ดเดิม
  end: () => pool.end(),
  // เพิ่ม method สำหรับการใช้งาน
  getConnection: () => pool.getConnection()
};
