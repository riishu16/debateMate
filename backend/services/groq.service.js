module.exports = async (messages, extra = {}) => {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: process.env.GROQ_MODEL, messages, reasoning_effort: 'low', ...extra })
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error?.message || 'Groq error'), { status: res.status === 429 ? 429 : 502 });
  return data.choices[0].message.content;
};
