const $ = id => document.getElementById(id);
let token = sessionStorage.getItem('token'), debateId;

const show = id => {
  ['auth', 'setup', 'debate', 'report', 'dashboard'].forEach(x => $(x).hidden = x !== id);
  $('logout').hidden = $('dash').hidden = id === 'auth';
};
const add = (parent, text, cls) => {
  const el = document.createElement('div');
  el.className = cls; el.style.whiteSpace = 'pre-wrap'; el.textContent = text; $(parent).append(el);
};

async function api(url, body, method = 'POST') {
  const res = await fetch('/api' + url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: method === 'GET' ? undefined : JSON.stringify(body || {})
  }).catch(() => { throw new Error('Cannot reach the server. Check that it is running.'); });
  const data = await res.json();
  if (res.status === 401 && !url.startsWith('/auth')) show('auth');
  if (!res.ok) throw new Error(data.error);
  return data;
}

const on = (id, fn) => $(id).onclick = async () => {
  $(id).disabled = true; $('status').textContent = 'Please wait...';
  try { await fn(); $('status').textContent = ''; }
  catch (e) { $('status').textContent = e.message; }
  $(id).disabled = false;
};

let mode = 'login';
const setMode = m => {
  mode = m;
  $('nameRow').hidden = m !== 'register';
  $('otpRow').hidden = m === 'login';
  $('forgot').hidden = m !== 'login';
  $('tabLogin').classList.toggle('active', m === 'login');
  $('tabRegister').classList.toggle('active', m === 'register');
  $('passLabel').textContent = m === 'reset' ? 'New password' : 'Password';
  $('authBtn').textContent = { login: 'Login', register: 'Create account', reset: 'Reset password' }[m];
  $('otp').required = m !== 'login';
  $('otp').value = $('password').value = $('status').textContent = '';
};
$('forgot').onclick = () => setMode('reset');
$('sendOtp').onclick = async () => {
  $('sendOtp').disabled = true; $('status').textContent = 'Sending OTP...';
  try {
    const { message } = await api('/auth/send-otp', { email: $('email').value.trim(), purpose: mode });
    $('status').textContent = message;
  } catch (err) { $('status').textContent = err.message; }
  $('sendOtp').disabled = false;
};
$('tabLogin').onclick = () => setMode('login');
$('tabRegister').onclick = () => setMode('register');
$('peek').onchange = e => $('password').type = e.target.checked ? 'text' : 'password';
$('logout').onclick = () => { sessionStorage.clear(); location.reload(); };

$('authForm').onsubmit = async e => {
  e.preventDefault();
  $('authBtn').disabled = true; $('status').textContent = 'Please wait...';
  try {
    const data = await api('/auth/' + (mode === 'reset' ? 'reset-password' : mode), { otp: $('otp').value.trim(), name: $('name').value.trim(), email: $('email').value.trim(), password: $('password').value });
    token = data.token; sessionStorage.setItem('token', token);
    $('status').textContent = ''; show('setup');
  } catch (err) { $('status').textContent = err.message; }
  $('authBtn').disabled = false;
};

on('start', async () => {
  debateId = (await api('/debates', { topic: $('topic').value, userStance: $('stance').value, difficulty: $('difficulty').value })).id;
  $('title').textContent = $('topic').value;
  $('mySide').textContent = $('stance').value;
  $('aiSide').textContent = $('stance').value === 'For' ? 'Against' : 'For';
  show('debate');
});

on('send', async () => {
  const text = $('text').value.trim();
  if (!text) throw new Error('Type your argument first');
  add('chat', text, 'msg user');
  const mine = $('chat').lastChild;
  add('chat', '', 'msg typing');
  const dots = $('chat').lastChild;
  dots.innerHTML = '<i></i><i></i><i></i>';
  dots.scrollIntoView({ behavior: 'smooth', block: 'center' });
  try {
    const { reply } = await api(`/debates/${debateId}/message`, { text });
    add('chat', reply, 'msg'); $('text').value = '';
    $('chat').lastChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (e) { mine.remove(); throw e; }
  finally { dots.remove(); }
});

const el = (parent, tag, cls, text = '') => {
  const node = document.createElement(tag);
  node.className = cls; node.textContent = text; parent.append(node);
  return node;
};

const renderReport = report => {
  const box = $('report'); box.replaceChildren();
  const ring = el(box, 'div', 'ring');
  ring.style.setProperty('--score', Number(report.overall) || 0);
  el(ring, 'b', '', report.overall);
  el(ring, 'span', '', 'Overall score');
  const scores = el(box, 'div', 'grid');
  const names = { argumentQuality: 'Argument quality', logic: 'Logic', relevance: 'Relevance', clarity: 'Clarity', rebuttal: 'Rebuttal', vocabulary: 'Vocabulary' };
  for (const [key, name] of Object.entries(names)) {
    const card = el(scores, 'div', 'card');
    el(card, 'span', '', name); el(card, 'b', '', report[key]);
    el(el(card, 'div', 'bar'), 'i', '').style.width = `${Number(report[key]) || 0}%`;
    if (report.reasons?.[key]) el(card, 'p', '', report.reasons[key]);
  }
  const notes = el(box, 'div', 'grid');
  for (const key of ['strengths', 'weaknesses', 'suggestions']) {
    const card = el(notes, 'div', 'card');
    el(card, 'h3', '', key[0].toUpperCase() + key.slice(1));
    const list = el(card, 'ul', '');
    for (const item of [report[key] || []].flat()) el(list, 'li', '', item);
  }
  el(box, 'button', 'again', 'Start a new debate').onclick = newDebate;
  show('report');
};

on('end', async () => renderReport(await api(`/debates/${debateId}/end`)));

const newDebate = () => {
  $('chat').replaceChildren(); $('topic').value = ''; $('text').value = ''; $('status').textContent = ''; show('setup');
};
$('newDebate').onclick = newDebate;

const resume = (id, debate) => {
  debateId = id;
  $('chat').replaceChildren(); $('text').value = ''; $('status').textContent = '';
  $('title').textContent = debate.topic;
  $('mySide').textContent = debate.userStance;
  $('aiSide').textContent = debate.userStance === 'For' ? 'Against' : 'For';
  for (const m of debate.messages) add('chat', m.content, m.role === 'user' ? 'msg user' : 'msg');
  show('debate');
};

on('dash', async () => {
  const list = await api('/debates/history', null, 'GET');
  const scored = list.filter(d => d.report);
  const scores = scored.map(d => Number(d.report.overall) || 0);
  $('stats').replaceChildren(); $('trend').replaceChildren(); $('history').replaceChildren();
  const stats = {
    'Debates completed': scored.length,
    'Average score': scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : '-',
    'Best score': scores.length ? Math.max(...scores) : '-'
  };
  for (const [name, value] of Object.entries(stats)) {
    const card = el($('stats'), 'div', 'card');
    el(card, 'span', '', name); el(card, 'b', '', value);
  }
  for (const score of scores.slice(0, 10).reverse()) {
    const column = el($('trend'), 'div', 'column');
    el(column, 'span', '', score);
    el(column, 'i', '').style.height = `${score}px`;
  }
  if (!list.length) el($('history'), 'p', '', 'No debates yet. Start your first one.');
  for (const d of list) {
    const row = el($('history'), 'button', 'past');
    el(row, 'span', '', `${d.topic} (${new Date(d.createdAt).toLocaleDateString('en-IN')})`);
    el(row, 'b', '', d.report ? `${d.report.overall}/100` : 'Continue');
    row.onclick = async () => {
      try {
        const debate = await api(`/debates/${d._id}`, null, 'GET');
        if (debate.report) renderReport(debate.report);
        else resume(d._id, debate);
      }
      catch (e) { $('status').textContent = e.message; }
    };
  }
  show('dashboard');
});

document.querySelectorAll('.chips button').forEach(c => c.onclick = () => $('topic').value = c.textContent);

if (token) show('setup');

$('text').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !$('send').disabled) $('send').click(); };

$('text').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !$('send').disabled) $('send').click(); };
