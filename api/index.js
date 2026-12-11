import app from "../server/src/app.js";
import connectDB from "../server/src/config/db.js";

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (err) {
    console.error("Database connection error:", err.message);
    if (!req.url?.startsWith("/api/health")) {
      return res.status(503).json({
        success: false,
        message:
          "Database unavailable. Ensure MONGO_URI (MongoDB Atlas) is configured in Vercel Environment Variables.",
      });
    }
  }

  return app(req, res);
}
