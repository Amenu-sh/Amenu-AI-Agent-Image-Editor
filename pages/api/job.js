import fs from 'fs';
import path from 'path';

const JOB_DIR = '/tmp/image-agent/jobs';

export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const { id } = req.query;
  if (!id) return res.status(400).json({ error: 'Provide job id' });
  const p = path.join(JOB_DIR, `${id}.json`);
  if (!fs.existsSync(p)) return res.status(404).json({ error: 'Job not found' });
  const data = JSON.parse(fs.readFileSync(p, 'utf8'));
  return res.status(200).json(data);
}
