import fs from "fs";
import os from "os";
import path from "path";
import multer from "multer";

const uploadDir = process.env.VERCEL
  ? path.join(os.tmpdir(), "arenaslot-uploads", "club")
  : path.resolve("uploads", "club");

try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch {
  // Handled at upload destination time on read-only environments
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `club-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error("Only JPG, PNG, and WebP images are allowed.");
    err.statusCode = 400;
    cb(err, false);
  }
};

export const uploadClubMedia = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 6,
  },
});
