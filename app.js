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
  try { const shared = JSON.parse(decodeURIComponent(location.hash.slice(3))); if (valid(shared)) { settings = shared; return true; } } catch { /* Ignore malformed links. */ }
}
const fromInvitation = readLink();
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
  if ($('play-round').hidden) return;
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
  const candidates=[[8,8],[maxX,8],[8,maxY],[maxX,maxY],...Array.from({length:28},()=>[8+Math.random()*(maxX-8),8+Math.random()*(maxY-8)])];
  for (const [x,top] of candidates) {
    const left = a.left + x, upper = a.top + top;
    const overlapsYes = left < y.right + 12 && left + width > y.left - 12 && upper < y.bottom + 12 && upper + height > y.top - 12;
    if (overlapsYes) continue;
    const score = Math.hypot(left + width / 2 - clientX, upper + height / 2 - clientY);
    if (score > best.score) best = { x, top, score };
  }
  if (!Number.isFinite(best.score)) return; // Never land on Yes in a short or unusually narrow arena.
  no.style.left = `${best.x}px`; no.style.top = `${best.top}px`;
  no.classList.remove('is-dodging'); void no.offsetWidth; no.classList.add('is-dodging');
  dodgeCount++;
  const lines = ['Nope, not here! ✦', 'Too slow, bestie ♡', 'No is on a tiny adventure.', 'Catch me? In your dreams ✿', 'Still just a little shy…'];
  $('hint').textContent = lines[(dodgeCount - 1) % lines.length];
  const card = $('main-card'); card.classList.remove('bunny-hop'); void card.offsetWidth; card.classList.add('bunny-hop');
  chirp();
}
$('arena').addEventListener('pointermove', (event) => {
  if (!$('editor').hidden || $('celebration').open || $('gallery').open) return;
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
window.addEventListener('hashchange', () => { if (readLink()) resetRound(); else openEditor(); });
$('sound-toggle').addEventListener('click', () => { sound = !sound; try { localStorage.setItem('answer-game-sound', sound ? 'on' : 'off'); } catch {} $('sound-toggle').textContent = sound ? '♫ Sound on' : '♫ Sound off'; $('sound-toggle').setAttribute('aria-pressed',String(sound)); chirp('tap'); });
function showStage(stage) {
  $('main-card').dataset.stage = stage;
  $('editor').hidden = stage !== 'setup'; $('player-stage').hidden = stage === 'setup';
  $('edit-button').hidden = stage === 'setup';
  $('folio').textContent = ({setup:'01',name:'02',play:'03'})[stage] + ' / 03';
}
function openEditor(focus = false) {
  showStage('setup');
  $('question-input').value = settings.question; $('yes-input').value = settings.yes; $('no-input').value = settings.no;
  $('editor-status').textContent = ''; countCharacters(); refreshSetup();
  if (focus) $('question-input').focus();
}
function countCharacters() { $('character-count').textContent = $('question-input').value.length + ' / 180'; }
$('question-input').addEventListener('input', countCharacters);
$('edit-button').addEventListener('click', () => openEditor(true));
document.querySelector('.brand').addEventListener('click', event => { event.preventDefault(); if (saving) return; if (location.hash) history.replaceState(null,'',location.pathname + location.search); openEditor(); });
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
$('editor-form').addEventListener('submit', (event) => { event.preventDefault(); const next = collect(); if (!next || capped) return; save(next); resetRound(true); chirp('tap'); });
$('share-button').addEventListener('click', async () => {
  const next = collect(); if (!next || capped) return;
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
let playerName = '';
let galleryFromSetup = false;
let setupRequest = 0;
let capped = false; let capacityRequest = 0;
let saving = false;
let finished = false;
let lastCertificate;
let previewURL;
let galleryURLs = [];
const CAP = AnswerCertificates.limit;
function styledWord(text) { const node=document.createElement('em'); node.textContent=text; return node; }
function resetRound(focus = false) {
  playerName = '';
  finished = false;
  $('player-name').value = '';
  $('name-form').hidden = false;
  $('play-round').hidden = true;
  showStage('name'); $('stage-label').textContent = '02 · PLAYER CHECK-IN';
  $('player-heading').replaceChildren('Who’s ',styledWord('playing?'));
  $('round-intro').textContent = 'A question is waiting for you. What should we write on your keepsake?';
  $('round-status').textContent = '';
  $('yes-button').disabled = false;
  if (focus) $('player-heading').focus();
  const token = ++capacityRequest;
  AnswerCertificates.all().then(records => {
    if (token === capacityRequest && records.length >= CAP && $('main-card').dataset.stage === 'name') {
      $('name-form').hidden = true; $('round-intro').textContent = 'Your 10 certificate slots are full. Open Certificates to make room, then come back to play.';
    }
  }).catch(()=>{});
  render();
}
$('name-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = $('player-name').value.replace(/\s+/g, ' ').trim();
  if (!name || name.length > 48) { $('player-name').setCustomValidity('Enter a name or nickname.'); $('player-name').reportValidity(); return; }
  const token = ++capacityRequest;
  try {
    const full = (await AnswerCertificates.all()).length >= CAP;
    if (token !== capacityRequest || $('main-card').dataset.stage !== 'name') return;
    if (full) { $('name-form').hidden=true; $('round-intro').textContent='Your 10 certificate slots are full. Open Certificates to make room, then come back to play.'; return; }
  } catch { $('round-intro').textContent='This browser cannot save a certificate. Allow local storage or try a different browser.'; return; }
  playerName = name;
  $('name-form').hidden = true;
  $('play-round').hidden = false;
  showStage('play'); $('stage-label').textContent = '03 · THE GREAT ESCAPE';
  $('player-heading').replaceChildren('Catch that ',styledWord('No!'));
  $('round-intro').textContent = `Your move, ${name}. Try No, or choose Yes for a keepsake.`;
  $('yes-button').focus();
  requestAnimationFrame(resetNo);
  chirp('tap');
});
$('player-name').addEventListener('input', () => $('player-name').setCustomValidity(''));
function setSetupCount(count) {
  capped = count >= CAP;
  $('preview-button').disabled = capped;
  $('share-button').disabled = capped;
  $('setup-storage').hidden = count < CAP - 2;
  $('setup-count').textContent = capped ? '10 of 10 saved. Clear some certificates before starting a new question.' :
    `${count} of 10 saved. Almost full! Make room any time.`;
}
async function refreshSetup() {
  const token=++setupRequest; capped = true; $('preview-button').disabled = true; $('share-button').disabled = true;
  try { const count=(await AnswerCertificates.all()).length; if(token===setupRequest) setSetupCount(count); }
  catch { if(token===setupRequest) { $('setup-storage').hidden=true; $('editor-status').textContent = 'This browser cannot save certificates. Allow local storage, then reload this page.'; } }
}
function action(label, handler) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label; b.addEventListener('click', handler);
  return b;
}
function cleanGalleryURLs() {
  galleryURLs.forEach((url) => URL.revokeObjectURL(url)); galleryURLs = [];
}
let galleryRender = 0;
async function renderGallery() {
  const token = ++galleryRender;
  try {
    const records = await AnswerCertificates.all();
    if (token !== galleryRender || !$('gallery').open) return;
    cleanGalleryURLs(); $('certificate-list').replaceChildren();
    $('gallery-count').textContent = `${records.length} of 10 saved. You can keep up to 10 on this device.`;
    $('gallery-clear').disabled = !records.length;
    if (!records.length) {
      const li = document.createElement('li'); li.className = 'empty-drawer'; li.textContent = 'No keepsakes yet. A happy Yes will fill this drawer!'; $('certificate-list').append(li);
    }
    for (const cert of records) {
      const li = document.createElement('li'), img = document.createElement('img'), title = document.createElement('strong'),
        question = document.createElement('p'), buttons = document.createElement('div');
      const url = URL.createObjectURL(cert.png); galleryURLs.push(url);
      img.src = url; img.alt = ''; img.loading = 'lazy';
      title.textContent = cert.name; question.textContent = cert.question;
      buttons.className = 'storage-actions';
      buttons.append(action('Save PNG', () => AnswerCertificates.download(cert)),
        action('Delete', async () => {
          try { await AnswerCertificates.remove(cert.id); await renderGallery(); $('gallery-count').focus(); }
          catch { $('gallery-count').textContent = 'Could not delete the certificate. Please try again.'; }
        }));
      buttons.lastChild.setAttribute('aria-label', `Delete certificate for ${cert.name}`);
      li.append(img, title, question);
      if (cert.dateLabel) {
        const date = document.createElement('p'); date.className = 'fine certificate-date';
        date.textContent = `Said Yes on ${cert.dateLabel}`;
        li.append(date);
      }
      li.append(buttons); $('certificate-list').append(li);
    }
  } catch { if (token === galleryRender) $('gallery-count').textContent = 'Local certificate storage is unavailable.'; }
}
function openGallery(fromSetup = false) {
  galleryFromSetup = fromSetup;

  $('gallery').showModal();
  renderGallery();
}
$('view-certificates').addEventListener('click', () => openGallery());
$('setup-gallery').addEventListener('click', () => openGallery(true));
for (const id of ['close-gallery', 'gallery-done']) $(id).addEventListener('click', () => $('gallery').close());
$('gallery').addEventListener('close', () => {
  galleryRender++;
  cleanGalleryURLs(); $('certificate-list').replaceChildren();
  if (galleryFromSetup || !$('editor').hidden) { galleryFromSetup = false; refreshSetup(); } else if ($('main-card').dataset.stage === 'name' && $('name-form').hidden) resetRound();
});
async function clearCertificates() {
  if (!confirm('Clear all saved certificates on this device?')) return;
  try {
    await AnswerCertificates.clear();
    if ($('gallery').open) await renderGallery();
    if (!$('editor').hidden) { setSetupCount(0); $('editor-status').textContent = 'Drawer cleared. You’re ready for another round!'; }
    $('round-status').textContent = '';
  } catch { ($('gallery').open ? $('gallery-count') : $('editor-status')).textContent = 'Could not clear certificates. Try again.'; }
}
$('gallery-clear').addEventListener('click', clearCertificates);
$('setup-clear').addEventListener('click', clearCertificates);
$('download-certificate').addEventListener('click', () => { if (lastCertificate) AnswerCertificates.download(lastCertificate); });
function releasePreview() {
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = undefined; lastCertificate = undefined;
  $('certificate-preview').removeAttribute('src'); $('certificate-preview').hidden = true;
  $('download-certificate').hidden = true;
}
$('yes-button').addEventListener('click', async () => {
  if (!playerName || saving || finished) return;
  saving = true; $('edit-button').disabled = true; $('view-certificates').disabled = true; $('yes-button').disabled = true; $('round-status').textContent = 'Making your certificate…';
  const name = playerName, question = settings.question;
  try {
    const cert = await AnswerCertificates.save(name, question);
    if (!cert) { $('round-status').textContent = 'Your 10 certificate slots are full. Choose Certificates to clear some first.'; return; }
    finished = true; releasePreview(); lastCertificate = cert;
    previewURL = URL.createObjectURL(cert.png);
    $('certificate-preview').src = previewURL; $('certificate-preview').hidden = false;
    $('download-certificate').hidden = false;
    $('celebration-title').replaceChildren('A big ',styledWord('YES!'));
    $('certificate-preview').alt = `${name} said YES enthusiastically and happily to the question: ${question}` +
      (cert.dateLabel ? ` (Said Yes on ${cert.dateLabel})` : '');
    $('celebration-question').textContent = question;
    $('certificate-status').textContent = `Saved for ${name} in this browser. Download the PNG to keep a copy outside the game.`;
    $('round-status').textContent = 'Certificate saved.';
    $('celebration').appendChild($('confetti')); $('celebration').showModal(); chirp('yay'); confetti();
  } catch {
    $('round-status').textContent = 'Could not save a certificate. Check that this browser allows local storage and try again.';
  } finally {
    saving = false; $('edit-button').disabled = false; $('view-certificates').disabled = false;
    $('yes-button').disabled = finished;
  }
});
$('close-celebration').addEventListener('click', () => $('celebration').close());
$('celebration').addEventListener('close', () => { cancelAnimationFrame(celebrationFrame); releasePreview(); if (finished) resetRound(); });
$('play-again').addEventListener('click', () => { $('celebration').close(); resetRound(true); });
$('make-another').addEventListener('click', () => { $('celebration').close(); finished=false; openEditor(true); });
render(); if (fromInvitation) resetRound(); else openEditor();
