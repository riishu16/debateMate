module.exports = async (to, subject, text) => {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: 'DebateMate', email: process.env.MAIL_FROM },
      to: [{ email: to }],
      subject,
      textContent: text
    })
  });
  if (!res.ok) {
    console.error('❌ Email not sent:', res.status, await res.text());
    throw Object.assign(new Error('Could not send the email. Please try again.'), { status: 502 });
  }
};
