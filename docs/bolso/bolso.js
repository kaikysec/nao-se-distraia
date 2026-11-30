'use strict';
// Foco de bolso: timer de foco no celular para as tarefas "de bolso" do app Não Se Distraia.
// Sem servidor, sem conta, sem nuvem:
//   PC → celular: o app do PC mostra um QR com o plano do dia (lido aqui pela câmera, com jsQR).
//   celular → PC: este app mostra um QR / código NSD1.… com as sessões feitas aqui.
// Tudo fica no armazenamento deste navegador. No iPhone, o app instalado na Tela de Início tem
// armazenamento separado do Safari, por isso a leitura do QR acontece aqui dentro.

const KEY = 'nsd-bolso-v1';
const TZ = 'America/Sao_Paulo';
const MAX_SEC = 600 * 60;
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const newId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const hmFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const spDay = (ms) => dayFmt.format(new Date(ms));
const today = () => spDay(Date.now());
const fmtDay = (iso) => `${+iso.slice(8)} ${MONTHS[+iso.slice(5, 7) - 1]}`;
function fmtClock(ms) { const s = Math.floor(ms / 1000); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`; }
function fmtDur(ms) { const m = Math.floor(ms / 60000), h = Math.floor(m / 60); return h ? `${h}h ${pad(m % 60)}min` : `${m}min`; }

const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ---------------- estado (só neste aparelho) ----------------
// { plan, running: { taskId, lessonId, title, lessonTitle, startedAt, acc, since }, sessions: [...], wake }
function load() {
  const empty = { plan: null, running: null, sessions: [], wake: false };
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!s || typeof s !== 'object') return empty;
    return { plan: s.plan && typeof s.plan === 'object' ? s.plan : null, running: s.running && typeof s.running === 'object' ? s.running : null, sessions: Array.isArray(s.sessions) ? s.sessions : [], wake: !!s.wake };
  } catch { return empty; }
}
let st = load();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { toast('Não deu para salvar neste aparelho (armazenamento cheio ou bloqueado).', 'warn'); } };

const elapsed = (r = st.running) => (r ? r.acc + (r.since ? Date.now() - r.since : 0) : 0);
function todayMs() {
  const d = today();
  let ms = st.plan && st.plan.day === d ? st.plan.today * 60000 : 0;
  for (const s of st.sessions) if (spDay(s.start * 1000) === d) ms += s.sec * 1000;
  if (st.running && spDay(st.running.startedAt) === d) ms += elapsed();
  return ms;
}
function goalInfo() {
  const goal = (st.plan ? st.plan.goal : 30) * 60000;
  const ms = todayMs();
  const met = ms >= goal;
  let streak = st.plan ? st.plan.streak : 0;
  if (st.plan && st.plan.day === today() && !st.plan.met && met) streak += 1;
  return { goal, ms, met, streak, fresh: !!st.plan && st.plan.day === today() };
}

// ---------------- toasts e folha ----------------
function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), kind === 'warn' ? 6000 : 3500);
}
let onSheetClose = null;
function openSheet(html, onClose) {
  closeSheet();
  const sh = $('#sheet');
  sh.querySelector('.sheet-card').innerHTML = html;
  sh.hidden = false;
  onSheetClose = onClose || null;
  return sh.querySelector('.sheet-card');
}
function closeSheet() {
  const sh = $('#sheet');
  if (sh.hidden) return;
  sh.hidden = true;
  sh.querySelector('.sheet-card').innerHTML = '';
  const f = onSheetClose; onSheetClose = null;
  if (f) f();
}
$('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });

// ---------------- tela ----------------
const SHARE_ICON = '<svg class="ios-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';

function render() {
  const app = $('#app');
  const g = goalInfo();
  const parts = [];

  if (isIOS && !isStandalone()) {
    parts.push(`<section class="card install">
      <div class="kicker">primeiro passo</div>
      <h2 class="display">Instale na Tela de Início</h2>
      <ol>
        <li>Toque em <b>Compartilhar</b> ${SHARE_ICON} na barra do Safari.</li>
        <li>Escolha <b>Adicionar à Tela de Início</b>.</li>
        <li>Abra o <b>Foco de bolso</b> pelo ícone e toque em <b>Ler QR do PC</b>.</li>
      </ol>
      <p class="note">O iPhone guarda os dados do app instalado separados do Safari. Por isso as tarefas são lidas de novo lá dentro.</p>
    </section>`);
  }

  if (st.running) {
    const r = st.running;
    parts.push(`<section class="card run ${r.since ? '' : 'paused'}">
      <div class="kicker"><span class="dot"></span>${r.since ? 'em foco' : 'pausado'}</div>
      <div class="run-time" id="runTime">${fmtClock(elapsed())}</div>
      <div class="run-task">${esc(r.title)}</div>
      ${r.lessonTitle ? `<div class="run-les">${esc(r.lessonTitle)}</div>` : ''}
      <div class="run-actions">
        <button class="btn" data-a="pause">${r.since ? 'Pausar' : '▶ Retomar'}</button>
        <button class="btn primary" data-a="stop">■ Parar</button>
      </div>
      ${'wakeLock' in navigator ? `<div class="wake"><button class="switch ${st.wake ? 'on' : ''}" data-a="wake" role="switch" aria-checked="${st.wake}" aria-label="Manter a tela acesa"></button>manter a tela acesa</div>` : ''}
    </section>`);
  }

  if (st.plan) {
    const R = 36, C = 2 * Math.PI * R;
    const pct = Math.min(1, g.ms / g.goal);
    parts.push(`<section class="card day ${g.met ? 'met' : ''}">
      <div class="ring">
        <svg class="r" width="88" height="88" viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="${R}" class="track"/><circle cx="44" cy="44" r="${R}" class="fill" id="ringFill" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct)).toFixed(1)}"/></svg>
        <span class="m">${mascot('watch', g.met ? 'happy' : st.running ? 'focus' : g.ms ? 'wave' : 'sleep', 46)}</span>
      </div>
      <div>
        <div class="kicker">meta de hoje</div>
        <div class="day-num" id="dayNum">${Math.floor(g.ms / 60000)}<small> /${g.goal / 60000} min</small></div>
        <div class="day-sub" id="daySub">${daySub(g)}</div>
      </div>
    </section>`);
  }

  if (st.sessions.length) {
    const ms = st.sessions.reduce((a, s) => a + s.sec * 1000, 0);
    parts.push(`<section class="card send">
      <div class="send-t"><b>${st.sessions.length} sess${st.sessions.length === 1 ? 'ão' : 'ões'} para o PC</b><span>${fmtDur(ms)} feitos aqui · ainda não importados</span></div>
      <button class="btn primary sm" data-a="send">Enviar para o PC</button>
    </section>`);
  }

  if (!st.plan) {
    parts.push(`<section class="card empty">
      ${mascot('watch', 'wave', 120)}
      <h1 class="display">Traga suas tarefas <span class="hl">do PC</span></h1>
      <ol class="steps">
        <li>No app do PC, marque as tarefas que dá para fazer no celular como <b>de bolso</b>.</li>
        <li>No PC, abra <b>Celular › Levar para o celular</b>.</li>
        <li>Aqui, toque em <b>Ler QR do PC</b> e aponte para a tela.</li>
      </ol>
      <button class="btn primary big wide" data-a="scan">Ler QR do PC</button>
    </section>`);
  } else {
    const tasks = st.plan.tasks;
    parts.push(`<div class="list-head"><h2 class="display">de <span class="hl">bolso</span></h2><span class="kicker">${tasks.length} tarefa${tasks.length === 1 ? '' : 's'}</span></div>`);
    parts.push(tasks.length ? tasks.map((t) => `
      <section class="card task" data-task="${esc(t.id)}">
        <div class="task-top">
          <div class="task-main"><div class="task-title">${esc(t.title)}</div>${t.project ? `<div class="task-proj">${esc(t.project)}</div>` : ''}</div>
          ${t.next.length ? '' : `<button class="play" data-a="start">▶ focar</button>`}
        </div>
        ${t.next.length ? `<div class="next">${t.next.map((l, i) => `
          <button class="next-l" data-a="start" data-lesson="${esc(l.id)}"><span class="n">${i ? 'depois' : 'próxima'}</span><span class="t">${esc(l.title)}</span><span class="go">▶</span></button>`).join('')}
          <button class="next-l" data-a="start"><span class="n">livre</span><span class="t muted">focar sem escolher aula</span><span class="go">▶</span></button>
        </div>` : ''}
      </section>`).join('') : '<section class="card task-none">Nenhuma tarefa de bolso no PC. Marque algumas no app (ícone de celular) e leia o QR de novo.</section>');
    parts.push(`<p class="foot">tarefas do PC de ${fmtDay(spDay(st.plan.at * 1000))}, ${hmFmt.format(new Date(st.plan.at * 1000))} · sem conta, sem nuvem</p>`);
  }

  app.innerHTML = parts.join('');
}

function daySub(g) {
  return `${g.streak ? `sequência de <b>${g.streak}</b> dia${g.streak === 1 ? '' : 's'}` : 'comece a sequência hoje'}${g.fresh ? '' : ` · tarefas de ${fmtDay(st.plan.day)}`}`;
}

// atualiza relógio e anel sem redesenhar tudo
function tick() {
  const rt = $('#runTime');
  if (rt) rt.textContent = fmtClock(elapsed());
  const fill = $('#ringFill');
  if (fill && st.plan) {
    const g = goalInfo();
    const C = 2 * Math.PI * 36;
    fill.setAttribute('stroke-dashoffset', (C * (1 - Math.min(1, g.ms / g.goal))).toFixed(1));
    const num = $('#dayNum');
    if (num) num.innerHTML = `${Math.floor(g.ms / 60000)}<small> /${g.goal / 60000} min</small>`;
    const sub = $('#daySub');
    if (sub) sub.innerHTML = daySub(g);
  }
}
setInterval(tick, 1000);

// ---------------- timer ----------------
function startTimer(taskId, lessonId) {
  if (st.running) { toast('Já tem um foco rodando. Pare ele antes.', 'warn'); return; }
  const t = st.plan && st.plan.tasks.find((x) => x.id === taskId);
  if (!t) return;
  const l = lessonId ? t.next.find((x) => x.id === lessonId) : null;
  const now = Date.now();
  st.running = { taskId, lessonId: l ? l.id : null, title: t.title, lessonTitle: l ? l.title : '', startedAt: now, acc: 0, since: now };
  persist();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  syncWake();
}
function togglePause() {
  const r = st.running;
  if (!r) return;
  if (r.since) { r.acc += Date.now() - r.since; r.since = null; } else r.since = Date.now();
  persist(); render(); syncWake();
}
function stopTimer() {
  const r = st.running;
  if (!r) return;
  const ms = elapsed(r);
  const finish = (lessonDone) => {
    const before = goalInfo().met;
    st.running = null;
    if (ms >= 60000) {
      const sec = Math.min(Math.round(ms / 1000), MAX_SEC);
      st.sessions.push({ id: newId(), taskId: r.taskId, lessonId: r.lessonId, start: Math.floor(r.startedAt / 1000), sec, lessonDone: !!lessonDone });
      if (lessonDone && st.plan) {
        const t = st.plan.tasks.find((x) => x.id === r.taskId);
        if (t) t.next = t.next.filter((x) => x.id !== r.lessonId);
      }
    }
    persist(); closeSheet(); render(); syncWake();
    if (ms < 60000) { toast('Menos de 1 minuto: essa sessão não foi salva.'); return; }
    if (!before && goalInfo().met) celebrate();
    else toast(`+${fmtDur(ms)} de foco. Envie ao PC quando puder.`);
  };
  if (ms >= 60000 && r.lessonId) {
    const card = openSheet(`<div class="kicker">sessão encerrada · ${fmtDur(ms)}</div>
      <h3>Terminou a aula?</h3><p>${esc(r.lessonTitle)}</p>
      <div class="sheet-actions"><button class="btn" data-x="no">Ainda não</button><button class="btn primary" data-x="yes">Sim, concluí</button></div>`);
    card.querySelector('[data-x=no]').onclick = () => finish(false);
    card.querySelector('[data-x=yes]').onclick = () => finish(true);
    return;
  }
  finish(false);
}
function celebrate() {
  const g = goalInfo();
  const card = openSheet(`<div style="text-align:center">${mascot('watch', 'happy', 130)}<h3>meta <span class="hl">batida!</span></h3>
    <p>${Math.floor(g.ms / 60000)} min hoje · sequência de ${g.streak} dia${g.streak === 1 ? '' : 's'}</p>
    <button class="btn primary wide" data-x="ok">Boa!</button></div>`);
  card.querySelector('[data-x=ok]').onclick = closeSheet;
}

// manter a tela acesa (opcional; o iOS solta quando o app sai da frente)
let wakeLock = null;
async function syncWake() {
  const want = !!(st.wake && st.running && st.running.since && document.visibilityState === 'visible');
  try {
    if (want && !wakeLock && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { tick(); render(); } syncWake(); });

// ---------------- PC → celular (ler QR / colar código) ----------------
async function applyPlanText(text, source) {
  const code = NSDCodec.find(text, 'plan');
  if (!code) throw new Error('Esse QR não é do app do PC.');
  const plan = await NSDCodec.decodePlan(code);
  if (st.plan && plan.at < st.plan.at) throw new Error('Esse QR é mais antigo do que as tarefas que já estão aqui.');
  const ack = new Set(plan.ack);
  const before = st.sessions.length;
  st.sessions = st.sessions.filter((s) => !ack.has(s.id));
  st.plan = plan;
  persist(); render();
  const cleared = before - st.sessions.length;
  toast(`${plan.tasks.length} tarefa${plan.tasks.length === 1 ? '' : 's'} de bolso atualizada${plan.tasks.length === 1 ? '' : 's'}${cleared ? ` · ${cleared} sessão(ões) já importada(s) no PC` : ''}.`);
  if (source === 'link' && isIOS && !isStandalone()) setTimeout(() => toast('Carregado neste Safari. No app instalado, use "Ler QR do PC".'), 1200);
}

function openScan() {
  let stream = null, raf = 0, busy = false, stopped = false;
  const card = openSheet(`<div class="kicker">PC → celular</div><h3>Ler QR do PC</h3>
    <p>No app do PC, abra <b>Celular › Levar para o celular</b> e aponte a câmera para o QR.</p>
    <div class="cam"><video playsinline muted autoplay></video><div class="cam-msg" id="camMsg">abrindo a câmera…</div></div>
    <div class="err" id="scanErr" role="alert"></div>
    <details class="paste"><summary class="link">Sem câmera? Colar o código</summary>
      <textarea class="code" id="pasteCode" placeholder="NSDB1.…" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
      <button class="btn sm" data-x="paste" type="button">Usar código</button>
    </details>
    <div class="sheet-actions"><button class="btn" data-x="close">Fechar</button></div>`, () => { stopped = true; cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach((t) => t.stop()); });
  const video = card.querySelector('video');
  const err = card.querySelector('#scanErr');
  const msg = card.querySelector('#camMsg');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  card.querySelector('[data-x=close]').onclick = closeSheet;
  card.querySelector('[data-x=paste]').onclick = async () => {
    try { await applyPlanText(card.querySelector('#pasteCode').value, 'paste'); closeSheet(); } catch (e) { err.textContent = e.message; }
  };
  const loop = () => {
    if (stopped) return;
    if (!busy && video.readyState >= 2 && video.videoWidth) {
      const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
      if (hit && hit.data) {
        busy = true;
        applyPlanText(hit.data, 'camera').then(closeSheet, (e) => { err.textContent = e.message; setTimeout(() => { busy = false; }, 1500); });
      }
    }
    raf = requestAnimationFrame(loop);
  };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    msg.textContent = 'câmera indisponível neste navegador';
    return;
  }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
    .then((s) => {
      if (stopped) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s; video.srcObject = s; video.play().catch(() => {});
      msg.textContent = 'procurando o QR…';
      loop();
    })
    .catch(() => { msg.textContent = 'sem acesso à câmera'; err.textContent = 'Permita a câmera para este app (Ajustes › Safari › Câmera) ou cole o código.'; });
}

// ---------------- celular → PC (QR + código) ----------------
function qrSvg(text) {
  const qr = qrcode(0, 'L');
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount(), q = 4;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
  return { n, svg: `<svg class="qr" viewBox="0 0 ${n + 2 * q} ${n + 2 * q}" shape-rendering="crispEdges" role="img" aria-label="QR com as sessões para o PC"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#111"/></svg>` };
}
async function openSend() {
  if (!st.sessions.length) return;
  const code = await NSDCodec.encodeSessions(st.sessions);
  let qr = null;
  try { qr = qrSvg(code); } catch { qr = null; }
  const titleOf = (s) => { const t = st.plan && st.plan.tasks.find((x) => x.id === s.taskId); return t ? t.title : 'tarefa'; };
  const card = openSheet(`<div class="kicker">celular → PC</div><h3>Enviar para o PC</h3>
    <p>No PC, abra <b>Celular › Trazer do celular</b> e mostre este QR para a webcam. Sem webcam? Copie o código e cole lá.</p>
    ${qr ? qr.svg : ''}
    ${!qr ? '<div class="qr-warn">Sessões demais para um QR. Use o código abaixo.</div>' : qr.n > 89 ? '<div class="qr-warn">QR grande: aproxime bem da webcam ou use o código.</div>' : ''}
    <textarea class="code" readonly id="sendCode">${esc(code)}</textarea>
    <div class="sheet-actions">
      <button class="btn" data-x="copy">Copiar código</button>
      ${navigator.share ? '<button class="btn" data-x="share">Compartilhar</button>' : ''}
    </div>
    <ul class="pending">${st.sessions.map((s) => `<li><span>${esc(titleOf(s))}${s.lessonDone ? ' · aula concluída' : ''}</span><span>${fmtDur(s.sec * 1000)}</span></li>`).join('')}</ul>
    <p class="muted" style="margin-top:12px;font-size:13px">A lista some sozinha quando você ler o próximo QR do PC. O PC não conta a mesma sessão duas vezes.</p>
    <div class="sheet-actions"><button class="btn" data-x="close">Fechar</button></div>`);
  card.querySelector('[data-x=close]').onclick = closeSheet;
  card.querySelector('[data-x=copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(code); toast('Código copiado.'); }
    catch { const ta = card.querySelector('#sendCode'); ta.focus(); ta.select(); toast('Selecionei o código: copie e cole no PC.'); }
  };
  const share = card.querySelector('[data-x=share]');
  if (share) share.onclick = () => navigator.share({ title: 'Sessões do Foco de bolso', text: code }).catch(() => {});
}

// ---------------- eventos ----------------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a;
  if (a === 'scan') openScan();
  if (a === 'send') openSend();
  if (a === 'pause') togglePause();
  if (a === 'stop') stopTimer();
  if (a === 'wake') { st.wake = !st.wake; persist(); render(); syncWake(); }
  if (a === 'start') { const t = b.closest('[data-task]'); if (t) startTimer(t.dataset.task, b.dataset.lesson || null); }
});
$('#scanBtn').onclick = openScan;

// ---------------- início ----------------
$('#logo').innerHTML = logoMark(34);
render();
syncWake();
// primeira instalação: o QR do PC também é um link (…/bolso/#NSDB1.…)
if (/NSDB1\./.test(location.hash)) {
  const h = decodeURIComponent(location.hash.slice(1));
  history.replaceState(null, '', location.pathname);
  applyPlanText(h, 'link').catch((e) => toast(e.message, 'warn'));
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
