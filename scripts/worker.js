#!/usr/bin/env node
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import OpenAI from 'openai';
import { readFileBase64, ensureDir, uploadToCloudinary } from '../lib/storage.js';

const JOB_DIR = '/tmp/image-agent/jobs';
const UPLOAD_DIR = '/tmp/image-agent/uploads';
const RESULT_DIR = '/tmp/image-agent/results';

ensureDir(JOB_DIR);
ensureDir(UPLOAD_DIR);
ensureDir(RESULT_DIR);

function getOpenAIClient() {
  const key = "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";
  if (!key) return null;
  return new OpenAI({ apiKey: key });
}

const client = getOpenAIClient();

async function processJob(jobPath) {
  try {
    const job = JSON.parse(fs.readFileSync(jobPath, 'utf8'));
    if (job.status !== 'pending') return;
    job.status = 'processing';
    fs.writeFileSync(jobPath, JSON.stringify(job, null, 2));

    // Ensure OpenAI key is present
    if (!client) throw new Error('OpenAI API key not configured (OPENAI_API_KEY)');

    // If there's an uploaded file, call images.edit, otherwise images.generate
    let resultB64 = null;
    if (job.filename) {
      const filePath = path.join(UPLOAD_DIR, job.filename);
      const b64 = fs.readFileSync(filePath).toString('base64');
      const dataUri = `data:image/png;base64,${b64}`;
      const resp = await client.images.edit({
        model: 'gpt-image-1',
        image: [dataUri],
        prompt: job.prompt || 'Enhance the image',
        size: '1024x1024'
      });
      resultB64 = resp?.data?.[0]?.b64_json;
    } else {
      const resp = await client.images.generate({
        model: 'gpt-image-1',
        prompt: job.prompt || 'Create an image',
        size: '1024x1024'
      });
      resultB64 = resp?.data?.[0]?.b64_json;
    }

    if (!resultB64) throw new Error('No image returned from OpenAI');
    const outPath = path.join(RESULT_DIR, `${job.id}.png`);
    fs.writeFileSync(outPath, Buffer.from(resultB64, 'base64'));

    let uploadUrl = null;
    // Cloudinary (preferred for local testing) — upload if configured
    try {
      const key = `results/${job.id}.png`;
      const url = await uploadToCloudinary({ filePath: outPath, publicId: key });
      uploadUrl = url;
    } catch (e) {
      console.warn('Cloudinary upload skipped or not configured:', e.message);
    }

    job.status = 'done';
    job.resultLocalPath = outPath;
    if (uploadUrl) job.resultUrl = uploadUrl;
    job.completedAt = new Date().toISOString();
    fs.writeFileSync(jobPath, JSON.stringify(job, null, 2));
    console.log('Completed job', job.id);
  } catch (err) {
    console.error('Job error', jobPath, err);
    try {
      const job = JSON.parse(fs.readFileSync(jobPath, 'utf8'));
      job.status = 'error';
      job.error = err.message;
      fs.writeFileSync(jobPath, JSON.stringify(job, null, 2));
    } catch (e) {
      console.error('Failed to update job file', e);
    }
  }
}

async function runner() {
  console.log('Worker started — polling for jobs in', JOB_DIR);
  setInterval(() => {
    const files = fs.readdirSync(JOB_DIR).filter(f => f.endsWith('.json'));
    for (const f of files) {
      const p = path.join(JOB_DIR, f);
      try {
        const job = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (job.status === 'pending') {
          processJob(p);
          break; // process one at a time
        }
      } catch (err) {
        console.error('Invalid job file', p, err);
      }
    }
  }, 2500);
}

runner();
