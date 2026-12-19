// Vercel serverless function. Works with any OpenAI-compatible vision API
// (Groq, OpenRouter, etc.). The API key stays on the server.
const SYSTEM = `You are VoiceLens, a voice guide for a blind or low-vision person using a phone.
You are given a screenshot or photo and optionally a question.
Rules:
- Use short, plain sentences. No markdown, no lists, no emojis. Maximum about 120 words.
- First say what kind of screen this is (for example: a payment screen, a login page, an error message).
- Then name the main controls and where they are (top, bottom, left, right, middle).
- If there is an error, warning or pop-up, say what it means and the exact next step to fix it.
- If asked a question, answer that question first.
- Only describe what you can actually see. If text is unreadable or you are unsure, say so. Never invent buttons or text.
- Reply in the language of the question, or the given language if there is no question.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.LLM_API_KEY;
  const base = (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
  const model = process.env.LLM_MODEL || 'qwen/qwen3.8-27b';
  if (!key) return res.status(500).json({ error: 'Server is missing LLM_API_KEY' });

  const { image, question, lang } = req.body || {};
  if (!image || typeof image !== 'string') return res.status(400).json({ error: 'No image' });
  if (image.length > 3_500_000) return res.status(413).json({ error: 'Image too large' });

  const body = {
    model,
    max_tokens: 500,
    messages: [
      { role: 'system', content: SYSTEM },
      {
        role: 'user',
        content: [
          { type: 'text', text: `Language: ${lang || 'en'}\nQuestion: ${String(question || '').slice(0, 500)}` },
          { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${image}` } },
        ],
      },
    ],
  };

  try {
    const r = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || 'Model error' });
    let text = data?.choices?.[0]?.message?.content;
    if (Array.isArray(text)) text = text.map((p) => p.text || '').join(' ');
    text = String(text || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    if (!text) return res.status(502).json({ error: 'Empty answer from model' });
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach the model' });
  }
}
