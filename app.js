'use strict';
const $ = (id) => document.getElementById(id);
const defaults = { question: 'Are we getting a sweet treat today?', yes: 'Yes!', no: 'No' };
const storageKey = 'answer-game-v1';
let settings = { ...defaults };
let sound = true;
let audio;
let audioUnlocked = false;
for (const event of ['pointerdown', 'keydown']) document.addEventListener(event, () => { audioUnlocked = true; }, { capture: true, once: true });
let dodgeCount = 0;
let lastDodge = 0;
let celebrationFrame;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function valid(data) {
  return data && typeof data.question === 'string' && data.question.trim().length > 0 && data.question.length <= 180 && ['yes', 'no'].every((key) => typeof data[key] === 'string' && data[key].trim().length > 0 && data[key].length <= 20);
}
try { const saved = JSON.parse(localStorage.getItem(storageKey)); if (valid(saved)) settings = saved; sound = localStorage.getItem('answer-game-sound') !== 'off'; } catch { /* Storage may be disabled. */ }
function readLink() {
  if (!location.hash.startsWith('#q=') || location.hash.length > 5000) return;
  try { const shared = JSON.parse(decodeURIComponent(location.hash.slice(3))); if (valid(shared)) settings = shared; } catch { /* Ignore malformed links. */ }
}
readLink();
function render() {
  $('question-display').textContent = settings.question;
  $('yes-button').textContent = settings.yes;
  $('no-button').textContent = settings.no;
  $('no-button').setAttribute('aria-label', `${settings.no} — playful runaway button`);
  $('sound-toggle').textContent = sound ? '♫ Sound on' : '♫ Sound off';
  $('sound-toggle').setAttribute('aria-pressed', String(sound));
  dodgeCount = 0;
  $('hint').textContent = 'Psst… No has somewhere else to be.';
  requestAnimationFrame(resetNo);
}
function chirp(kind = 'dodge') {
  if (!sound || !audioUnlocked) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const notes = kind === 'yay' ? [523.25, 659.25, 783.99, 1046.5] : kind === 'tap' ? [660, 880] : [580, 850];
    notes.forEach((frequency, i) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + i * 0.08;
      oscillator.type = 'sine'; oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start); gain.gain.linearRampToValueAtTime(0.06, start + 0.01); gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      oscillator.connect(gain); gain.connect(audio.destination); oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); }; oscillator.start(start); oscillator.stop(start + 0.2);
    });
  } catch { /* The game still works if audio is unavailable. */ }
}
function resetNo() {
  const arena = $('arena'), no = $('no-button'), yes = $('yes-button');
  arena.style.minHeight = '';
  const a = arena.getBoundingClientRect(), y = yes.getBoundingClientRect();
  no.style.position = 'absolute';
  const rightX = y.right - a.left + 22;
  const fitsBeside = rightX + no.offsetWidth + 8 <= a.width;
  no.style.left = `${fitsBeside ? rightX : Math.max(8, (a.width - no.offsetWidth) / 2)}px`;
  const top = fitsBeside ? Math.max(8, y.top - a.top) : y.bottom - a.top + 18;
  if (!fitsBeside) arena.style.minHeight = `${top + no.offsetHeight + 12}px`;
  no.style.top = `${top}px`;
}
function dodge(clientX, clientY, force = false) {
  const now = performance.now();
  if (!force && now - lastDodge < 110) return;
  lastDodge = now;
  const arena = $('arena'), no = $('no-button'), yes = $('yes-button');
  const a = arena.getBoundingClientRect(), y = yes.getBoundingClientRect();
  const width = no.offsetWidth, height = no.offsetHeight;
  const maxX = Math.max(8, a.width - width - 8), maxY = Math.max(8, a.height - height - 8);
  let best = { x: 8, top: maxY, score: -Infinity };
  for (let i = 0; i < 40; i++) {
    const x = 8 + Math.random() * (maxX - 8), top = 8 + Math.random() * (maxY - 8);
    const left = a.left + x, upper = a.top + top;
    const overlapsYes = left < y.right + 12 && left + width > y.left - 12 && upper < y.bottom + 12 && upper + height > y.top - 12;
    if (overlapsYes) continue;
    const score = Math.hypot(left + width / 2 - clientX, upper + height / 2 - clientY);
    if (score > best.score) best = { x, top, score };
  }
  no.style.left = `${best.x}px`; no.style.top = `${best.top}px`;
  no.classList.remove('is-dodging'); void no.offsetWidth; no.classList.add('is-dodging');
  dodgeCount++;
  const lines = ['Nope, not here! ✦', 'Too slow, bestie ♡', 'No is on a tiny adventure.', 'Catch me? In your dreams ✿', 'Still just a little shy…'];
  $('hint').textContent = lines[(dodgeCount - 1) % lines.length];
  chirp();
}
$('arena').addEventListener('pointermove', (event) => {
  if ($('editor').open || $('celebration').open) return;
  const r = $('no-button').getBoundingClientRect();
  const dx = Math.max(r.left - event.clientX, 0, event.clientX - r.right);
  const dy = Math.max(r.top - event.clientY, 0, event.clientY - r.bottom);
  if (Math.hypot(dx, dy) < 85) dodge(event.clientX, event.clientY);
});
for (const type of ['pointerdown', 'click', 'dblclick', 'contextmenu']) $('no-button').addEventListener(type, (event) => {
  event.preventDefault(); event.stopPropagation();
  const r = $('no-button').getBoundingClientRect();
  dodge(event.clientX || r.left, event.clientY || r.top, true);
});
$('no-button').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); const r = $('no-button').getBoundingClientRect(); dodge(r.left, r.top, true); }
});
$('no-button').addEventListener('animationend', () => $('no-button').classList.remove('is-dodging'));
window.addEventListener('resize', resetNo);
window.addEventListener('hashchange', () => { readLink(); render(); });
$('sound-toggle').addEventListener('click', () => { sound = !sound; try { localStorage.setItem('answer-game-sound', sound ? 'on' : 'off'); } catch {} render(); chirp('tap'); });
function openEditor() {
  $('question-input').value = settings.question; $('yes-input').value = settings.yes; $('no-input').value = settings.no;
  $('editor-status').textContent = '';
  $('editor').showModal();
  $('question-input').focus();
}
$('edit-button').addEventListener('click', openEditor);
$('close-editor').addEventListener('click', () => $('editor').close());
function collect() {
  const next = { question: $('question-input').value.trim(), yes: $('yes-input').value.trim(), no: $('no-input').value.trim() };
  if (!valid(next)) { $('editor-status').textContent = 'Add a question and both button labels first.'; return null; }
  return next;
}
function save(next) {
  settings = next;
  try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch { $('editor-status').textContent = 'Storage is unavailable. Your question works until you close this page.'; }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  render();
}
$('editor-form').addEventListener('submit', (event) => { event.preventDefault(); const next = collect(); if (!next) return; save(next); $('editor').close(); chirp('tap'); });
$('share-button').addEventListener('click', async () => {
  const next = collect(); if (!next) return;
  save(next);
  const url = location.href.split('#')[0] + '#q=' + encodeURIComponent(JSON.stringify(next));
  if (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname)) { $('editor-status').textContent = 'This is a local game. Publish it to a web address before sharing a link with friends.'; return; }
  try { await navigator.clipboard.writeText(url); $('editor-status').textContent = 'Copied! The link contains your question, so share only what you want others to see.'; } catch { $('editor-status').textContent = 'Copy this link: ' + url; }
});
function confetti() {
  cancelAnimationFrame(celebrationFrame);
  const canvas = $('confetti'), ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (reducedMotion.matches) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
  const w = innerWidth, h = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  const colors = ['#f18cb7', '#bca0ed', '#ffd575', '#91d4bd', '#ffffff'];
  const particles = Array.from({ length: w < 600 ? 45 : 70 }, () => ({ x: w / 2, y: h * .4, vx: (Math.random() - .5) * 15, vy: -5 - Math.random() * 11, angle: Math.random() * 6, size: 4 + Math.random() * 7, color: colors[Math.floor(Math.random() * colors.length)] }));
  const start = performance.now(); let last = start;
  function frame(now) {
    const dt = Math.min(2, (now - last) / 16.67); last = now;
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .2 * dt; p.angle += .06 * dt; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle); ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size / 2); ctx.restore(); }
    if (now - start < (reducedMotion.matches ? 800 : 3500)) celebrationFrame = requestAnimationFrame(frame); else ctx.clearRect(0, 0, w, h);
  }
  celebrationFrame = requestAnimationFrame(frame);
}
$('yes-button').addEventListener('click', () => { $('celebration-question').textContent = settings.question; $('celebration').appendChild($('confetti')); $('celebration').showModal(); chirp('yay'); confetti(); });
$('play-again').addEventListener('click', () => { $('celebration').close(); render(); });
$('make-another').addEventListener('click', () => { $('celebration').close(); openEditor(); });
render();
