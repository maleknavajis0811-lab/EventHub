
import db, { connectDB } from "./config/db.js";

const testConnection = async () => {
  try {
    await connectDB();

    const [rows] = await db.query("SHOW TABLES");

    console.log("Database Tables:");
    console.table(rows);

  } catch (error) {
    console.error("Database Test Failed:", error.message);
  } finally {
    await db.end();
  }
};

testConnection();
