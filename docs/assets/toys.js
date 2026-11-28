'use strict';
// Turma do Foquinho: toys 3D de massinha para a apresentação do app.
// Usa as peças de mascots.js (commonDefs, limb, hand, foot, eyes, cheeks, mouth, extras).
//  - Pastinha  (pasta âmbar)       → projetos
//  - Calendino (folha de calendário) → calendário e tarefas
//  - Galhinho  (nó de git, menta)  → worktree
//  - Graficão  (painel azul)       → desempenho
//  - Engrenito (engrenagem rosa)   → configurações
// O "papel" (folhas e telinhas) usa variáveis de tema: no escuro fica num tom apagado, sem ofuscar.

const TOY_PALETTES = {
  folder: { l: '#fff3c4', b: '#ffd45a', d: '#e8a514', dd: '#c98a08' },
  calendar: { l: '#ffe3de', b: '#ff8a7a', d: '#e0473a', dd: '#c2372b' },
  branch: { l: '#dcfff1', b: '#5fe3b5', d: '#17a678', dd: '#108a62' },
  chart: { l: '#e6f4ff', b: '#86c8ff', d: '#2f86e0', dd: '#246fc0' },
  gear: { l: '#ffe5f0', b: '#ff9cc6', d: '#e0558f', dd: '#c24277' },
};

function toy(kind, mood = 'wave', size = 120, extraClass = '') {
  if (kind === 'watch' || kind === 'lock') return mascot(kind, mood, size, extraClass);
  const id = 't' + ++_mid;
  const pal = TOY_PALETTES[kind];
  const body = { folder: folderBody, calendar: calendarBody, branch: branchBody, chart: chartBody, gear: gearBody }[kind](id, mood, pal);
  return `<svg class="mascot toy t-${kind} mood-${mood} ${extraClass}" width="${size}" height="${Math.round(size * 1.1)}" viewBox="0 0 200 220" aria-hidden="true">
    <defs>${commonDefs(id, 'watch', pal)}${paperDefs(id)}</defs>
    <ellipse class="m-shadow" cx="100" cy="210" rx="50" ry="7" fill="rgba(30,30,20,.22)" filter="url(#${id}-b4)"/>
    <g class="m-root">${body}</g>
  </svg>`;
}

const paperDefs = (id) => `
  <linearGradient id="${id}-paper" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" style="stop-color:var(--toy-paper-1,#ffffff)"/><stop offset=".75" style="stop-color:var(--toy-paper-2,#f6f4ec)"/><stop offset="1" style="stop-color:var(--toy-paper-3,#e2dfd2)"/>
  </linearGradient>
  <radialGradient id="${id}-nl" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#f4ffc9"/><stop offset=".5" stop-color="#c3ef55"/><stop offset="1" stop-color="#7fb51c"/></radialGradient>
  <radialGradient id="${id}-nv" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#f1ecff"/><stop offset=".5" stop-color="#b7a2ff"/><stop offset="1" stop-color="#6f55d6"/></radialGradient>
  <radialGradient id="${id}-na" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff6cf"/><stop offset=".5" stop-color="#ffcf3a"/><stop offset="1" stop-color="#d98f0c"/></radialGradient>`;

// braços genéricos a partir dos "ombros" L e R, conforme o humor
function toyArms(id, mood, [lx, ly], [rx, ry]) {
  const down = (x, y, s) => limb(id, `M${x} ${y} Q${x + 18 * s} ${y + 10} ${x + 18 * s} ${y + 28}`) + hand(id, x + 18 * s, y + 31);
  const up = (x, y, s) => limb(id, `M${x} ${y} Q${x + 18 * s} ${y - 18} ${x + 16 * s} ${y - 40}`) + hand(id, x + 16 * s, y - 43);
  switch (mood) {
    case 'happy':
      return up(lx, ly, -1) + up(rx, ry, 1);
    case 'wave':
      return down(lx, ly, -1)
        + `<g class="m-wave" style="transform-origin:${rx}px ${ry}px">${limb(id, `M${rx} ${ry} Q${rx + 22} ${ry - 12} ${rx + 26} ${ry - 36}`)}${hand(id, rx + 26, ry - 39)}</g>`;
    case 'grin':
      return down(lx, ly, -1) + limb(id, `M${rx} ${ry} Q${rx + 20} ${ry - 8} ${rx + 16} ${ry - 28}`) + hand(id, rx + 15, ry - 31);
    case 'focus':
      return limb(id, `M${lx} ${ly} Q${lx - 18} ${ly + 4} ${lx - 8} ${ly + 24}`) + hand(id, lx - 6, ly + 26)
        + limb(id, `M${rx} ${ry} Q${rx + 18} ${ry + 4} ${rx + 8} ${ry + 24}`) + hand(id, rx + 6, ry + 26);
    case 'guard':
      return limb(id, `M${lx} ${ly} Q${lx - 24} ${ly + 14} ${lx - 4} ${ly + 30}`) + hand(id, lx - 2, ly + 31)
        + limb(id, `M${rx} ${ry} Q${rx + 24} ${ry + 14} ${rx + 4} ${ry + 30}`) + hand(id, rx + 2, ry + 31);
    default:
      return down(lx, ly, -1) + down(rx, ry, 1);
  }
}
const toyLegs = (id, top) => limb(id, `M82 ${top} L80 196`, 14) + limb(id, `M118 ${top} L120 196`, 14) + foot(id, 76, 200) + foot(id, 124, 200);
const shine = (id, x, y, rx, ry, rot) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#fff" opacity=".55" filter="url(#${id}-b2)"/>`;
const face = (id, cx, eyeY, mouthY, mood, gap = 22, cheekGap = 40) => `${cheeks(id, cx, mouthY - 2, cheekGap)}${eyes(id, cx, eyeY, mood, gap)}${mouth(cx, mouthY, mood)}`;

// ---------- Pastinha: pasta de arquivos ----------
function folderBody(id, mood) {
  return `
    <g class="m-body">
      ${toyLegs(id, 178)}
      ${toyArms(id, mood, [34, 122], [166, 122])}
      <path d="M34 74 q0 -14 14 -14 h30 q9 0 13 8 l4 6 h59 q14 0 14 14 v84 q0 16 -16 16 H50 q-16 0 -16 -16 Z" fill="url(#${id}-limb)"/>
      <g class="toy-sheet"><rect x="52" y="58" width="92" height="56" rx="8" fill="url(#${id}-paper)" transform="rotate(-6 98 86)"/>
        <path d="M64 72 h44 M64 82 h58" stroke="rgba(0,0,0,.12)" stroke-width="4" stroke-linecap="round" transform="rotate(-6 98 86)"/></g>
      <rect x="28" y="90" width="144" height="98" rx="22" fill="url(#${id}-body)"/>
      <rect x="28" y="90" width="144" height="98" rx="22" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
      ${shine(id, 62, 104, 22, 7, -8)}
      ${face(id, 100, 130, 156, mood, 24, 46)}
    </g>
    ${extras(id, mood)}`;
}

// ---------- Calendino: folha de calendário ----------
function calendarBody(id, mood) {
  const grid = [0, 1, 2, 3, 4].map((i) => `<rect x="${56 + i * 19}" y="170" width="12" height="9" rx="3" fill="${i === 3 ? '#c5f25c' : 'rgba(0,0,0,.09)'}"${i === 3 ? ' class="toy-today"' : ''}/>`).join('');
  return `
    <g class="m-body">
      ${toyLegs(id, 180)}
      ${toyArms(id, mood, [36, 124], [164, 124])}
      <rect x="34" y="48" width="132" height="140" rx="26" fill="url(#${id}-paper)"/>
      <path d="M34 92 V74 a26 26 0 0 1 26 -26 h80 a26 26 0 0 1 26 26 V92 Z" fill="url(#${id}-body)"/>
      <rect x="34" y="88" width="132" height="5" fill="rgba(0,0,0,.08)"/>
      ${shine(id, 64, 60, 18, 6, -10)}
      <rect x="64" y="30" width="13" height="32" rx="6.5" fill="url(#${id}-metal)"/>
      <rect x="123" y="30" width="13" height="32" rx="6.5" fill="url(#${id}-metal)"/>
      <circle cx="70.5" cy="70" r="5" fill="rgba(0,0,0,.22)"/><circle cx="129.5" cy="70" r="5" fill="rgba(0,0,0,.22)"/>
      ${grid}
      ${face(id, 100, 120, 146, mood, 23, 44)}
    </g>
    ${extras(id, mood)}`;
}

// ---------- Galhinho: nó de git com dois branches na cabeça ----------
function branchBody(id, mood) {
  return `
    <g class="m-body">
      ${toyLegs(id, 172)}
      ${toyArms(id, mood, [42, 126], [158, 126])}
      <g class="toy-branches">
        <path d="M86 62 Q80 40 58 30" fill="none" stroke="url(#${id}-limbs)" stroke-width="9" stroke-linecap="round"/>
        <path d="M114 62 Q122 38 146 26" fill="none" stroke="url(#${id}-limbs)" stroke-width="9" stroke-linecap="round"/>
        <circle class="toy-node n1" cx="56" cy="29" r="13" fill="url(#${id}-nv)"/>
        <circle class="toy-node n2" cx="148" cy="25" r="13" fill="url(#${id}-nl)"/>
        <circle cx="52" cy="25" r="4" fill="rgba(255,255,255,.6)"/><circle cx="144" cy="21" r="4" fill="rgba(255,255,255,.6)"/>
      </g>
      <circle cx="100" cy="116" r="64" fill="url(#${id}-body)"/>
      <circle cx="100" cy="116" r="64" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="2"/>
      ${shine(id, 70, 76, 20, 8, -35)}
      ${face(id, 100, 110, 136, mood, 22, 40)}
    </g>
    ${extras(id, mood)}`;
}

// ---------- Graficão: painel com barras na barriga ----------
function chartBody(id, mood) {
  return `
    <g class="m-body">
      ${toyLegs(id, 178)}
      ${toyArms(id, mood, [38, 122], [162, 122])}
      <rect x="36" y="46" width="128" height="138" rx="34" fill="url(#${id}-body)"/>
      ${shine(id, 68, 62, 22, 8, -14)}
      ${face(id, 100, 88, 112, mood, 22, 42)}
      <rect x="56" y="126" width="88" height="44" rx="11" fill="url(#${id}-paper)"/>
      <g class="toy-bars">
        <rect class="tb1" x="66" y="148" width="16" height="16" rx="4" fill="#ff8a7a"/>
        <rect class="tb2" x="92" y="140" width="16" height="24" rx="4" fill="#ffcf3a"/>
        <rect class="tb3" x="118" y="132" width="16" height="32" rx="4" fill="#c3ef55"/>
      </g>
    </g>
    ${extras(id, mood)}`;
}

// ---------- Engrenito: engrenagem (os dentes giram devagar) ----------
function gearBody(id, mood) {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => `<rect x="87" y="36" width="26" height="26" rx="7" transform="rotate(${a} 100 114)" fill="url(#${id}-limb)"/>`).join('');
  return `
    <g class="m-body">
      ${toyLegs(id, 172)}
      ${toyArms(id, mood, [40, 128], [160, 128])}
      <g class="toy-teeth" style="transform-origin:100px 114px">${teeth}</g>
      <circle cx="100" cy="114" r="62" fill="url(#${id}-body)"/>
      <circle cx="100" cy="114" r="62" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="2"/>
      ${shine(id, 70, 78, 20, 8, -35)}
      ${face(id, 100, 108, 134, mood, 21, 38)}
    </g>
    ${extras(id, mood)}`;
}
