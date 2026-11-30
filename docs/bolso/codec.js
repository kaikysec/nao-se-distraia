'use strict';
// Foco de bolso · formato dos códigos trocados entre o app do PC e o celular (sem servidor).
// Este arquivo é igual no app do PC e no celular: mude as duas cópias juntas.
//
//   PC → celular:  NSDB1.<z|j><base64url>   plano do dia: meta, progresso, sequência e tarefas "de bolso"
//   celular → PC:  NSD1.<z|j><base64url>    sessões feitas no celular
//   z = JSON comprimido (deflate-raw), j = JSON puro (quando o navegador não comprime)
//
// O código lido ou colado é texto NÃO confiável: tudo é validado de forma estrita, com limites de
// tamanho; nada é executado (sem eval) e quem mostra os títulos na tela deve escapá-los.

const NSDCodec = (() => {
  const MAX_CODE = 20000;          // caracteres do código
  const MAX_JSON = 200000;         // bytes depois de descomprimir
  const MAX_TASKS = 40;
  const MAX_NEXT = 3;
  const MAX_ACK = 100;
  const MAX_SESSIONS = 150;
  const MAX_TITLE = 140;
  const MAX_SEC = 600 * 60;        // sessão de até 600 min
  const ID = /^[A-Za-z0-9_-]{1,64}$/;
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const PREFIX = { plan: 'NSDB1.', sessions: 'NSD1.' };

  const fail = (msg) => { throw new Error(msg); };
  // caracteres de controle (inclusive os separadores de linha U+2028/U+2029)
  const CTRL = new RegExp('[\x00-\x1f\x7f-\x9f\u2028\u2029]', 'g');

  // ---------- bytes ↔ base64url ----------
  function toB64url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64url(s) {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function readAll(stream, max) {
    const reader = stream.getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > max) { try { await reader.cancel(); } catch {} fail('O código é grande demais.'); }
      chunks.push(value);
    }
    const out = new Uint8Array(total);
    let o = 0;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return out;
  }
  const canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

  async function pack(prefix, obj) {
    const json = new TextEncoder().encode(JSON.stringify(obj));
    if (canZip) {
      try {
        const cs = new CompressionStream('deflate-raw');
        const w = cs.writable.getWriter();
        w.write(json); w.close();
        return prefix + 'z' + toB64url(await readAll(cs.readable, MAX_JSON * 2));
      } catch { /* cai no JSON puro */ }
    }
    return prefix + 'j' + toB64url(json);
  }

  async function unpack(prefix, text) {
    if (typeof text !== 'string') fail('Código inválido.');
    if (text.length > MAX_CODE * 2) fail('O código é grande demais.');
    const re = new RegExp(prefix.replace('.', '\\.') + '([zj])([A-Za-z0-9_-]+)');
    const m = text.replace(/\s+/g, '').match(re);
    if (!m) fail(prefix === PREFIX.plan ? 'Esse não é um código do app do PC.' : 'Esse não é um código do celular (começa com NSD1.).');
    if (m[2].length > MAX_CODE) fail('O código é grande demais.');
    let bytes;
    try { bytes = fromB64url(m[2]); } catch { fail('O código está incompleto ou foi alterado.'); }
    if (m[1] === 'z') {
      if (!canZip) fail('Este navegador não consegue abrir códigos comprimidos.');
      try {
        const ds = new DecompressionStream('deflate-raw');
        const w = ds.writable.getWriter();
        w.write(bytes).catch(() => {}); w.close().catch(() => {});
        bytes = await readAll(ds.readable, MAX_JSON);
      } catch (e) { fail(e && /grande/.test(e.message) ? e.message : 'O código está incompleto ou foi alterado.'); }
    } else if (bytes.length > MAX_JSON) fail('O código é grande demais.');
    let obj;
    try { obj = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); } catch { fail('O código está incompleto ou foi alterado.'); }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) fail('Código inválido.');
    if (obj.v !== 1) fail('Esse código é de outra versão. Atualize o app e o Foco de bolso.');
    return obj;
  }

  // ---------- validadores ----------
  const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const id = (x, what) => (typeof x === 'string' && ID.test(x) ? x : fail(`Código inválido (${what}).`));
  const title = (x) => {
    if (typeof x !== 'string') fail('Código inválido (título).');
    // tira caracteres de controle e limita o tamanho; quem desenha ainda escapa o HTML
    const s = x.replace(CTRL, ' ').trim().slice(0, MAX_TITLE);
    return s || 'sem título';
  };
  const arr = (x, max, what) => (Array.isArray(x) && x.length <= max ? x : fail(`Código inválido (${what}).`));
  const nowSec = () => Math.floor(Date.now() / 1000);

  // ---------- PC → celular ----------
  // plan = { at, day, goal, today, streak, met, tasks: [{ id, title, project, next: [{ id, title }] }], ack: [ids] }
  function planToWire(p) {
    return {
      v: 1, at: p.at, d: p.day, g: p.goal, m: p.today, s: p.streak, k: p.met ? 1 : 0,
      t: p.tasks.slice(0, MAX_TASKS).map((t) => [t.id, t.title.slice(0, MAX_TITLE), (t.project || '').slice(0, MAX_TITLE), t.next.slice(0, MAX_NEXT).map((l) => [l.id, l.title.slice(0, MAX_TITLE)])]),
      a: (p.ack || []).slice(-MAX_ACK),
    };
  }
  function planFromWire(o) {
    const n = nowSec();
    if (!isInt(o.at, n - 400 * 86400, n + 86400)) fail('Código inválido (data).');
    if (typeof o.d !== 'string' || !DAY.test(o.d)) fail('Código inválido (dia).');
    if (!isInt(o.g, 1, 600) || !isInt(o.m, 0, 24 * 60) || !isInt(o.s, 0, 100000) || !(o.k === 0 || o.k === 1)) fail('Código inválido (meta).');
    const tasks = arr(o.t, MAX_TASKS, 'tarefas').map((t) => {
      arr(t, 4, 'tarefa');
      return {
        id: id(t[0], 'tarefa'), title: title(t[1]), project: typeof t[2] === 'string' ? title(t[2]) : '',
        next: arr(t[3], MAX_NEXT, 'aulas').map((l) => { arr(l, 2, 'aula'); return { id: id(l[0], 'aula'), title: title(l[1]) }; }),
      };
    });
    const ack = arr(o.a === undefined ? [] : o.a, MAX_ACK, 'confirmações').map((x) => id(x, 'confirmação'));
    return { at: o.at, day: o.d, goal: o.g, today: o.m, streak: o.s, met: o.k === 1, tasks, ack };
  }

  // ---------- celular → PC ----------
  // sessions = [{ id, taskId, lessonId?, start (seg), sec, lessonDone? }]
  function sessionsToWire(list) {
    return { v: 1, at: nowSec(), s: list.slice(0, MAX_SESSIONS).map((s) => [s.id, s.taskId, s.lessonId || '', s.start, s.sec, s.lessonDone ? 1 : 0]) };
  }
  function sessionsFromWire(o) {
    const n = nowSec();
    if (!isInt(o.at, n - 400 * 86400, n + 86400)) fail('Código inválido (data).');
    const seen = new Set();
    return arr(o.s, MAX_SESSIONS, 'sessões').map((s) => {
      arr(s, 6, 'sessão');
      const sid = id(s[0], 'sessão');
      if (seen.has(sid)) fail('Código inválido (sessão repetida).');
      seen.add(sid);
      if (!isInt(s[3], n - 400 * 86400, n + 3600)) fail('Código inválido (início da sessão).');
      if (!isInt(s[4], 1, MAX_SEC)) fail('Código inválido (duração da sessão).');
      if (s[3] + s[4] > n + 3600) fail('Código inválido (sessão no futuro).');
      if (!(s[5] === 0 || s[5] === 1)) fail('Código inválido (aula concluída).');
      return { id: sid, taskId: id(s[1], 'tarefa'), lessonId: s[2] === '' ? null : id(s[2], 'aula'), start: s[3], sec: s[4], lessonDone: s[5] === 1 };
    });
  }

  return {
    PREFIX, MAX_TASKS, MAX_NEXT, MAX_ACK, MAX_SESSIONS,
    encodePlan: (p) => pack(PREFIX.plan, planToWire(p)),
    decodePlan: async (text) => planFromWire(await unpack(PREFIX.plan, text)),
    encodeSessions: (list) => pack(PREFIX.sessions, sessionsToWire(list)),
    decodeSessions: async (text) => sessionsFromWire(await unpack(PREFIX.sessions, text)),
    // acha um código dentro de um texto colado ou de um link (…/bolso/#NSDB1.…)
    find: (text, kind) => {
      const m = String(text || '').replace(/\s+/g, '').match(kind === 'plan' ? /NSDB1\.[zj][A-Za-z0-9_-]+/ : /NSD1\.[zj][A-Za-z0-9_-]+/);
      return m ? m[0] : null;
    },
  };
})();
if (typeof module === 'object' && module.exports) module.exports = NSDCodec;
