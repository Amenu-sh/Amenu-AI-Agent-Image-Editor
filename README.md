# Image AI Agent — Minimal Next.js scaffold

Quick scaffold for an image generator/editor using the OpenAI Images API.

Prerequisites
- Node.js 18+
- An OpenAI API key set as `OPENAI_API_KEY` in your environment

Install and run

```bash
npm install
npm run dev
```

Usage
- Open http://localhost:3000
- Upload an image optionally, enter a prompt, and click "Generate/Edit".

Notes
- The server uses the `openai` npm package and expects `OPENAI_API_KEY`.
- This is a minimal starting point. Next steps: UI polish, mask editing, S3 storage, auth, cost controls.

Background worker & storage

This scaffold includes a simple filesystem-backed job queue and optional S3 upload for results.

Run the background worker (processes queued uploads and calls OpenAI):

```bash
npm run worker
```

S3 upload (optional): set the following environment variables to enable automatic upload of results to S3:

- `AWS_REGION` or `AWS_DEFAULT_REGION`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `S3_BUCKET`
- optionally `S3_BASE_URL` to override public URL format

Cloudinary (free-tier alternative)

If you prefer a free hosted image storage option, Cloudinary offers a generous free tier and is supported by the worker.

Set either `CLOUDINARY_URL` or these variables:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

When Cloudinary is configured the worker will upload results there when an S3 bucket isn't set.
