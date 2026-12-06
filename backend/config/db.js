
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "event_management",

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
};

if (isProduction) {
  const caPath = path.resolve(
    process.cwd(),
    process.env.DB_SSL_CA_PATH || "certificates/ca.pem"
  );

  if (!fs.existsSync(caPath)) {
    throw new Error(`SSL certificate not found: ${caPath}`);
  }

  dbConfig.ssl = {
    ca: fs.readFileSync(caPath, "utf8"),
    rejectUnauthorized: true
  };
}

const db = mysql.createPool(dbConfig);

export const connectDB = async () => {
  try {
    const connection = await db.getConnection();
    console.log("MySQL Connected Successfully!");
    connection.release();
    return true;
  } catch (error) {
    console.error("MySQL Connection Error:", error);
    throw error;
  }
};

export { db };
export default db;
