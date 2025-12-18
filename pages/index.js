import { useState } from "react";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [fileDataUrl, setFileDataUrl] = useState(null);
  const [fileObject, setFileObject] = useState(null);
  const [resultSrc, setResultSrc] = useState(null);
  const [loading, setLoading] = useState(false);

  function handleFileChange(e) {
    const f = e.target.files?.[0];
    if (!f) return (setFileDataUrl(null), setFileObject(null));
    setFileObject(f);
    const reader = new FileReader();
    reader.onload = () => setFileDataUrl(reader.result);
    reader.readAsDataURL(f);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setResultSrc(null);
    try {
      const form = new FormData();
      form.append('prompt', prompt || '');
      if (fileObject) form.append('image', fileObject);

      const res = await fetch('/api/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!data?.jobId) throw new Error('Upload failed');
      const jobId = data.jobId;

      // Poll job status
      let status = null;
      for (let i = 0; i < 60; i++) {
        const st = await fetch(`/api/job?id=${jobId}`);
        const js = await st.json();
        status = js.status;
        if (status === 'done') break;
        await new Promise(r => setTimeout(r, 2000));
      }
      if (status !== 'done') throw new Error('Job timed out');
      const resImg = await fetch(`/api/result?id=${jobId}`);
      const imgJson = await resImg.json();
      if (imgJson?.image) setResultSrc(imgJson.image);
      else alert('No image returned.');
    } catch (err) {
      console.error(err);
      alert('Request failed. Check server logs.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: '48px auto', fontFamily: 'Arial, sans-serif' }}>
      <h1>Amenu AI-Agent — Image Editor</h1>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <label>
          Prompt
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe what you want the model to create or edit"
            style={{ width: '100%', padding: 8, marginTop: 6 }}
          />
        </label>

        <label>
          Optional: Upload an image to edit
          <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'block', marginTop: 6 }} />
        </label>

        {fileDataUrl && (
          <div>
            <div style={{ fontSize: 12, marginBottom: 6 }}>Preview (uploaded):</div>
            <img src={fileDataUrl} alt="upload-preview" style={{ maxWidth: '100%', borderRadius: 8 }} />
          </div>
        )}

        <button type="submit" disabled={loading} style={{ padding: '10px 14px', cursor: 'pointer' }}>
          {loading ? 'Working…' : 'Generate / Edit'}
        </button>
      </form>

      {resultSrc && (
        <div style={{ marginTop: 24 }}>
          <h3>Result</h3>
          <img src={resultSrc} alt="result" style={{ maxWidth: '100%', borderRadius: 8 }} />
        </div>
      )}
    </div>
  );
}
