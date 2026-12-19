'use strict';
const $ = (id) => document.getElementById(id);
const state = { image: null, last: '', micOk: false, runId: 0, rec: null };
const DESCRIBE_Q = 'Describe what this screen is about and what the person can do on it.';
const YES = /\b(yes|yeah|yep|yup|ok|okay|sure|continue|go ahead|haan|han|haa)\b/i;
const NO = /\b(no|nope|cancel|nahi|nahin)\b/i;

// ---------- speech ----------
function speak(text) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = navigator.language || 'en-US';
    u.rate = 0.95;
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
    setTimeout(resolve, Math.min(90000, 3000 + text.length * 90));
  });
}
function say(text) {
  $('status').textContent = text;
  return speak(text);
}
function listen() {
  return new Promise((resolve, reject) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return reject(new Error('unsupported'));
    const r = new SR();
    state.rec = r;
    r.lang = navigator.language || 'en-US';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => resolve(e.results[0][0].transcript);
    r.onerror = (e) => (e.error === 'no-speech' || e.error === 'aborted' ? resolve('') : reject(new Error(e.error)));
    r.onend = () => resolve('');
    r.start();
  });
}
async function askMic() {
  try {
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return false;
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach((t) => t.stop());
    return true;
  } catch (e) {
    return false;
  }
}
// Speak a prompt, then listen. Returns text, '' if nothing heard twice, null if cancelled or no mic.
async function hear(id, prompt) {
  for (let i = 0; i < 2; i++) {
    await say(i ? 'I did not catch that. ' + prompt : prompt);
    if (id !== state.runId || !state.micOk) return null;
    let t = '';
    try { t = (await listen()).trim(); } catch (e) { state.micOk = false; return null; }
    if (id !== state.runId) return null;
    if (t) return t;
  }
  return '';
}
function stopAll() {
  speechSynthesis.cancel();
  try { if (state.rec) state.rec.abort(); } catch (e) {}
  state.runId++;
}

// ---------- screen buttons ----------
function showActions(list) {
  const box = $('actions');
  box.textContent = '';
  list.forEach(({ label, cls, fn }) => {
    const b = document.createElement('button');
    b.textContent = label;
    if (cls) b.className = cls;
    b.addEventListener('click', () => { stopAll(); fn(); });
    box.appendChild(b);
  });
}

// ---------- images and AI ----------
async function toJpegBase64(blob, maxSide = 1280) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const out = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
  return await new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1]);
    fr.onerror = rej;
    fr.readAsDataURL(out);
  });
}
async function askModel(question) {
  const res = await fetch('/api/describe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: state.image, question, lang: navigator.language || 'en' }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'request failed');
  return data.text;
}
async function callModel(q, id) {
  $('status').textContent = 'Reading your screen. One moment.';
  speak('One moment.');
  try {
    return await askModel(q);
  } catch (e) {
    if (id === state.runId) {
      showActions([
        { label: 'Try again', fn: describeStep },
        { label: 'Choose a different screenshot', cls: 'secondary', fn: pickStep },
      ]);
      await say('Something went wrong. Check your internet. Double tap the first button to try again.');
    }
    return null;
  }
}

// ---------- the guided flow ----------
async function pickStep() {
  const id = ++state.runId;
  showActions([
    { label: 'Double tap here to choose your screenshot', cls: 'big', fn: () => $('pick').click() },
    { label: 'Use the camera instead', cls: 'secondary', fn: () => $('camera').click() },
  ]);
  await say('Make sure you have already taken a screenshot. Double tap anywhere on the screen to choose it. Your photos will open. Pick the newest picture, usually the first one.');
  return id;
}

async function confirmStep(id) {
  showActions([
    { label: 'Yes, read my screen', fn: describeStep },
    { label: 'No, cancel', cls: 'secondary', fn: pickStep },
  ]);
  const ans = await hear(id, 'I received your picture. To read it, I will send it to an AI service. Say yes to continue, or no to cancel. You can also use the buttons.');
  if (ans === null || id !== state.runId) return;
  if (YES.test(ans)) return describeStep();
  if (NO.test(ans)) { await say('Okay, cancelled.'); return pickStep(); }
  await say('Double tap the first button to continue.');
}

async function describeStep() {
  const id = ++state.runId;
  showActions([]);
  const text = await callModel(DESCRIBE_Q, id);
  if (text === null || id !== state.runId) return;
  state.last = text;
  await say(text);
  if (id !== state.runId) return;
  return loopStep(id, true);
}

async function loopStep(id, first) {
  showActions([
    { label: 'Ask a question', fn: () => loopStep(++state.runId, false) },
    { label: 'Hear the last answer again', cls: 'secondary', fn: () => say(state.last) },
    { label: 'Choose a new screenshot', cls: 'secondary', fn: pickStep },
  ]);
  const prompt = first
    ? 'What do you want to do on this screen? Tell me after I finish speaking, or say stop.'
    : 'Anything else? Ask another question, say repeat, say new screenshot, or say stop.';
  const t = await hear(id, prompt);
  if (t === null || id !== state.runId || !t) return;
  if (/\b(stop|exit|done|nothing|no)\b/i.test(t)) return endStep();
  if (/\b(new|another)\b.*\b(screenshot|picture|photo|screen)\b/i.test(t)) return pickStep();
  if (/\b(repeat|again)\b/i.test(t)) { await say(state.last); return loopStep(++state.runId, false); }
  const q = `The person said: "${t}". Answer that. If they want to do something, tell them exactly which control to tap, where it is on the screen, and what to do next.`;
  const ans = await callModel(q, id);
  if (ans === null || id !== state.runId) return;
  state.last = ans;
  await say(ans);
  if (id !== state.runId) return;
  return loopStep(++state.runId, false);
}

async function endStep() {
  showActions([{ label: 'Start again', cls: 'big', fn: pickStep }]);
  await say('Okay. Double tap anywhere to start again.');
}

async function onFile(input) {
  const f = input.files && input.files[0];
  input.value = '';
  if (!f) return;
  const id = ++state.runId;
  try { state.image = await toJpegBase64(f); }
  catch (e) { return say('I could not open that picture. Double tap to try another one.'); }
  return confirmStep(id);
}

// ---------- start ----------
async function start() {
  $('start').hidden = true;
  $('app').hidden = false;
  const id = ++state.runId;
  showActions([]);
  await say('Welcome to VoiceLens. I will explain what is on your phone screen and tell you what to do next. First I need your microphone. A permission box may appear. Please choose Allow.');
  if (id !== state.runId) return;
  state.micOk = await askMic();
  if (id !== state.runId) return;
  await say(state.micOk ? 'Thank you. The microphone is on.' : 'The microphone is not available, so please use the buttons.');
  if (id !== state.runId) return;
  if (state.image) return confirmStep(++state.runId);
  return pickStep();
}

async function takeSharedImage() {
  if (!new URLSearchParams(location.search).has('shared') || !('caches' in window)) return;
  const cache = await caches.open('shared');
  const hit = await cache.match('/shared-image');
  if (hit) {
    state.image = await toJpegBase64(await hit.blob());
    await cache.delete('/shared-image');
  }
  history.replaceState(null, '', '/');
}

$('start').addEventListener('click', start);
['camera', 'pick'].forEach((n) => {
  $(n).addEventListener('change', (e) => onFile(e.target));
  $(n).addEventListener('cancel', () => say('No picture was chosen. Double tap anywhere to try again.'));
});
takeSharedImage().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
