
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// =====================================
// MYSQL DATABASE CONNECTION POOL
// =====================================

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "event_management",

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  // Better connection handling
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

// =====================================
// CHECK MYSQL CONNECTION
// =====================================

export const connectDB = async () => {
  try {
    const connection = await db.getConnection();

    console.log("MySQL Connected Successfully!");

    connection.release();

    return true;

  } catch (error) {
    console.error("MySQL Connection Error:", error.message);
    throw error;
  }
};

// =====================================
// EXPORT DATABASE
// =====================================

// Named export
export { db };

// Default export
export default db;
