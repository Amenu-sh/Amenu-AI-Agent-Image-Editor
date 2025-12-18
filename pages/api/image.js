import OpenAI from 'openai';

function getOpenAIClient() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  return new OpenAI({ apiKey: key });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { prompt, image } = req.body || {};

  if (!prompt && !image) {
    return res.status(400).json({ error: 'Provide a `prompt` or an `image` to edit.' });
  }

  // Ensure API key is configured
  const client = getOpenAIClient();
  if (!client) return res.status(500).json({ error: 'OpenAI API key not configured (OPENAI_API_KEY).' });

  try {
    // If an image is provided, attempt an edit. Otherwise generate a new image.
    if (image) {
      // For edits we pass the image as an array of base64 data URIs.
      const resp = await client.images.edit({
        model: 'gpt-image-1',
        image: [image],
        prompt: prompt || 'Enhance the image',
        size: '1024x1024'
      });
      const b64 = resp?.data?.[0]?.b64_json;
      if (!b64) return res.status(500).json({ error: 'No image returned from OpenAI.' });
      return res.status(200).json({ image: `data:image/png;base64,${b64}` });
    }

    // Generation path
    const gen = await client.images.generate({
      model: 'gpt-image-1',
      prompt,
      size: '1024x1024'
    });
    const b64 = gen?.data?.[0]?.b64_json;
    if (!b64) return res.status(500).json({ error: 'No image returned from OpenAI.' });
    return res.status(200).json({ image: `data:image/png;base64,${b64}` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || 'OpenAI request failed' });
  }
}
