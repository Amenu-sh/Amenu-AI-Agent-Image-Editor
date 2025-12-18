import fs from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';

// Cloudinary upload (free tier). Configure via CLOUDINARY_URL or the
// individual env vars: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
export async function uploadToCloudinary({ filePath, publicId }) {
  const url = process.env.CLOUDINARY_URL;
  if (url) {
    cloudinary.config({ cloudinary_url: url });
  } else if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
  } else {
    throw new Error('Cloudinary not configured (CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME + keys)');
  }

  return new Promise((resolve, reject) => {
    const opts = { use_filename: false, unique_filename: false };
    if (publicId) opts.public_id = publicId.replace(/\.[^.]+$/, '');
    cloudinary.uploader.upload(filePath, opts, (err, result) => {
      if (err) return reject(err);
      resolve(result.secure_url);
    });
  });
}

export function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

export function readFileBase64(filePath) {
  const buf = fs.readFileSync(filePath);
  return buf.toString('base64');
}
