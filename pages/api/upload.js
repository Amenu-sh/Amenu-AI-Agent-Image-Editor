import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';

export const config = { api: { bodyParser: false } };

const UPLOAD_DIR = '/tmp/image-agent/uploads';
const JOB_DIR = '/tmp/image-agent/jobs';

function ensureDirs() {
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  if (!fs.existsSync(JOB_DIR)) fs.mkdirSync(JOB_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    ensureDirs();
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const id = uuidv4();
    const ext = (file.originalname.match(/\.[^/.]+$/) || ['.jpg'])[0];
    cb(null, `${id}${ext}`);
  }
});

const upload = multer({ storage }).single('image');

export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  upload(req, res, function (err) {
    if (err) {
      console.error('Upload error', err);
      return res.status(500).json({ error: 'Upload failed' });
    }

    const prompt = req.body.prompt || '';
    const file = req.file || null;
    const id = uuidv4();

    const job = {
      id,
      prompt,
      filename: file ? file.filename : null,
      originalname: file ? file.originalname : null,
      createdAt: new Date().toISOString(),
      status: 'pending'
    };

    ensureDirs();
    fs.writeFileSync(path.join(JOB_DIR, `${id}.json`), JSON.stringify(job, null, 2));

    return res.status(200).json({ jobId: id });
  });
}
