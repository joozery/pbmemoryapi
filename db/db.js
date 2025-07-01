// db/db.js
const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

connection.connect((err) => {
  if (err) {
    console.error('❌ MySQL Connection Error:', err);
    process.exit(1); // Exit gracefully instead of throwing
  }
  console.log('✅ MySQL Connected!');
});

// Add execute method to maintain compatibility
connection.execute = connection.query.bind(connection);

module.exports = connection;
