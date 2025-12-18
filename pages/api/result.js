import fs from 'fs';
import path from 'path';

const RESULT_DIR = '/tmp/image-agent/results';

export default function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const { id } = req.query;
  if (!id) return res.status(400).json({ error: 'Provide job id' });
  const file = path.join(RESULT_DIR, `${id}.png`);
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'Result not ready' });
  const b64 = fs.readFileSync(file).toString('base64');
  res.status(200).json({ image: `data:image/png;base64,${b64}` });
}
