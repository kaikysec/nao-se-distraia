'use strict';
// Mascotes "3D de massinha" desenhados em SVG (gradientes radiais + brilho + sombra suave)
//  - Foquinho: cronômetro limão (o foco)
//  - Trava: cadeado lilás (o guardião dos bloqueios)
// Humores: focus, sleep, paused, happy, wave, grin, sad (Foquinho) | guard, scared, wave (Trava)
// Cores do Foquinho: lime (padrão), amber (médio), coral (ruim)

let _mid = 0;
const INK = '#1b1b1f';

const PALETTES = {
  lock: { l: '#efe9ff', b: '#b7a2ff', d: '#7a5fe0', dd: '#6249c7', tick: '#b7a2ff' },
  lime: { l: '#f4ffc9', b: '#c3ef55', d: '#86bd1f', dd: '#6f9f16', tick: '#b7d98a' },
  amber: { l: '#fff6cf', b: '#ffcf3a', d: '#e09a12', dd: '#c47f06', tick: '#f3cf7a' },
  coral: { l: '#ffe3de', b: '#ff8a7a', d: '#e0473a', dd: '#c2372b', tick: '#f5aaa0' },
};

function mascot(type, mood = 'wave', size = 120, extraClass = '', color = 'lime') {
  const id = 'm' + ++_mid;
  const pal = type === 'lock' ? PALETTES.lock : PALETTES[color] || PALETTES.lime;
  const body = type === 'lock' ? lockBody(id, mood) : watchBody(id, mood, pal);
  return `<svg class="mascot m-${type} mood-${mood} ${extraClass}" width="${size}" height="${Math.round(size * 1.1)}" viewBox="0 0 200 220" aria-hidden="true">
    <defs>${commonDefs(id, type, pal)}</defs>
    <ellipse class="m-shadow" cx="100" cy="210" rx="50" ry="7" fill="rgba(30,30,20,.22)" filter="url(#${id}-b4)"/>
    <g class="m-root">${body}</g>
  </svg>`;
}

function commonDefs(id, type, pal) {
  pal = pal || (type === 'lock' ? PALETTES.lock : PALETTES.lime);
  return `
    <radialGradient id="${id}-body" cx="34%" cy="28%" r="80%">
      <stop offset="0" stop-color="${pal.l}"/><stop offset=".45" stop-color="${pal.b}"/><stop offset="1" stop-color="${pal.d}"/>
    </radialGradient>
    <radialGradient id="${id}-limb" cx="35%" cy="30%" r="80%">
      <stop offset="0" stop-color="${pal.b}"/><stop offset="1" stop-color="${pal.dd}"/>
    </radialGradient>
    <linearGradient id="${id}-limbs" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${pal.b}"/><stop offset="1" stop-color="${pal.d}"/>
    </linearGradient>
    <radialGradient id="${id}-dial" cx="40%" cy="32%" r="75%">
      <stop offset="0" style="stop-color:var(--toy-paper-1,#ffffff)"/><stop offset=".7" style="stop-color:var(--toy-dial-2,#fbfaf1)"/><stop offset="1" style="stop-color:var(--toy-paper-3,#e6e3d2)"/>
    </radialGradient>
    <radialGradient id="${id}-eye" cx="40%" cy="35%" r="70%">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4e4ee"/>
    </radialGradient>
    <linearGradient id="${id}-metal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9c9cad"/><stop offset=".35" stop-color="#f6f6fa"/><stop offset=".7" stop-color="#c9c9d6"/><stop offset="1" stop-color="#8d8d9e"/>
    </linearGradient>
    <linearGradient id="${id}-drop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#3fa3f5"/>
    </linearGradient>
    <filter id="${id}-b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
    <filter id="${id}-b4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>`;
}

// ---------- partes reutilizáveis ----------
function limb(id, d, w = 13) {
  return `<path d="${d}" fill="none" stroke="url(#${id}-limbs)" stroke-width="${w}" stroke-linecap="round"/>
          <path d="${d}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="${w * 0.28}" stroke-linecap="round" transform="translate(-1.5,-2)"/>`;
}
const hand = (id, x, y, r = 9.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}-limb)"/><circle cx="${x - 3}" cy="${y - 3}" r="${r * 0.35}" fill="rgba(255,255,255,.45)"/>`;
const foot = (id, x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="9" fill="url(#${id}-limb)"/><ellipse cx="${x - 4}" cy="${y - 3}" rx="6" ry="2.5" fill="rgba(255,255,255,.4)"/>`;

function eyes(id, cx, cy, mood, gap = 22) {
  const L = cx - gap, R = cx + gap;
  if (mood === 'sleep') {
    return `<path d="M${L - 10} ${cy} Q${L} ${cy + 8} ${L + 10} ${cy}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
            <path d="M${R - 10} ${cy} Q${R} ${cy + 8} ${R + 10} ${cy}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }
  if (mood === 'happy') {
    return `<path d="M${L - 10} ${cy + 3} Q${L} ${cy - 9} ${L + 10} ${cy + 3}" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>
            <path d="M${R - 10} ${cy + 3} Q${R} ${cy - 9} ${R + 10} ${cy + 3}" stroke="${INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  }
  const big = mood === 'scared';
  const rx = big ? 17 : 15, ry = big ? 19.5 : 17.5;
  const top = cy - ry;
  const look = { focus: [2, 1], paused: [0, -4], scared: [0, 1], guard: [1, 0], wave: [0, 0], grin: [-1, 0], sad: [0, 4] }[mood] || [0, 0];
  const pr = big ? 7.5 : 8.8;
  const one = (x) => `
    <ellipse cx="${x}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id}-eye)"/>
    <ellipse cx="${x + look[0]}" cy="${cy + look[1] + 1}" rx="${pr}" ry="${pr * 1.18}" fill="${INK}"/>
    <circle cx="${x + look[0] - 2.6}" cy="${cy + look[1] - 3}" r="${pr * 0.42}" fill="#fff"/>
    <circle cx="${x + look[0] + 2.4}" cy="${cy + look[1] + 3.2}" r="${pr * 0.2}" fill="#fff" opacity=".85"/>`;
  let brows = '';
  if (mood === 'grin') {
    brows = `<path d="M${L - 10} ${top - 4} Q${L} ${top - 9} ${L + 9} ${top - 5}" stroke="${INK}" stroke-width="3.8" fill="none" stroke-linecap="round"/>
             <path d="M${R + 10} ${top - 7} Q${R} ${top - 10} ${R - 9} ${top - 5}" stroke="${INK}" stroke-width="3.8" fill="none" stroke-linecap="round"/>`;
  } else if (mood === 'focus' || mood === 'guard') {
    brows = `<path d="M${L - 12} ${top - 7} L${L + 9} ${top - 1}" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>
             <path d="M${R + 12} ${top - 7} L${R - 9} ${top - 1}" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>`;
  } else if (mood === 'paused' || mood === 'scared' || mood === 'sad') {
    brows = `<path d="M${L - 11} ${top - 1} Q${L} ${top - 8} ${L + 9} ${top - 11}" stroke="${INK}" stroke-width="3.8" fill="none" stroke-linecap="round"/>
             <path d="M${R + 11} ${top - 1} Q${R} ${top - 8} ${R - 9} ${top - 11}" stroke="${INK}" stroke-width="3.8" fill="none" stroke-linecap="round"/>`;
  }
  const tears = mood === 'sad'
    ? `<path d="M${R + 9} ${cy + 15} q-3 7 0 10 q3 -3 0 -10z" fill="url(#${id}-drop)" class="m-tear"/>`
    : mood === 'scared'
    ? `<path d="M${L - 9} ${cy + 15} q-3 7 0 10 q3 -3 0 -10z" fill="url(#${id}-drop)" class="m-tear"/>
       <path d="M${R + 9} ${cy + 15} q-3 7 0 10 q3 -3 0 -10z" fill="url(#${id}-drop)" class="m-tear m-tear2"/>`
    : '';
  return `${brows}<g class="m-eyes">${one(L)}${one(R)}</g>${tears}`;
}

const cheeks = (id, cx, cy, gap = 34) =>
  `<ellipse cx="${cx - gap}" cy="${cy}" rx="9" ry="5.5" fill="#ff8aa1" opacity=".6" filter="url(#${id}-b2)"/>
   <ellipse cx="${cx + gap}" cy="${cy}" rx="9" ry="5.5" fill="#ff8aa1" opacity=".6" filter="url(#${id}-b2)"/>`;

function mouth(cx, cy, mood) {
  switch (mood) {
    case 'happy':
    case 'wave':
      return `<path d="M${cx - 13} ${cy - 2} Q${cx} ${cy + 18} ${cx + 13} ${cy - 2} Z" fill="#5a1f24"/>
              <path d="M${cx - 6} ${cy + 7} Q${cx} ${cy + 3} ${cx + 6} ${cy + 7} Q${cx} ${cy + 12} ${cx - 6} ${cy + 7}Z" fill="#ff7d8f"/>`;
    case 'focus':
      return `<path d="M${cx - 8} ${cy} Q${cx} ${cy + 6} ${cx + 8} ${cy}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'guard':
      return `<path d="M${cx - 9} ${cy + 2} Q${cx + 2} ${cy + 7} ${cx + 10} ${cy - 2}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'grin':
      return `<rect x="${cx - 16}" y="${cy - 5}" width="32" height="14" rx="7" fill="#5a1f24" transform="rotate(-4 ${cx} ${cy})"/>
              <rect x="${cx - 13}" y="${cy - 3}" width="26" height="6.5" rx="3" fill="#fff" transform="rotate(-4 ${cx} ${cy})"/>
              <path d="M${cx - 4} ${cy - 3} v6 M${cx + 4} ${cy - 3.5} v6" stroke="#d9d4cf" stroke-width="1.4" transform="rotate(-4 ${cx} ${cy})"/>`;
    case 'sad':
      return `<path d="M${cx - 11} ${cy + 7} Q${cx} ${cy - 4} ${cx + 11} ${cy + 7}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    case 'paused':
      return `<ellipse cx="${cx}" cy="${cy + 2}" rx="5" ry="6" fill="#5a1f24"/>`;
    case 'scared':
      return `<path d="M${cx - 15} ${cy + 10} Q${cx - 8} ${cy - 6} ${cx} ${cy - 2} Q${cx + 8} ${cy - 6} ${cx + 15} ${cy + 10} Q${cx} ${cy + 20} ${cx - 15} ${cy + 10}Z" fill="#5a1f24"/>
              <path d="M${cx - 9} ${cy + 1} Q${cx} ${cy - 2} ${cx + 9} ${cy + 1} L${cx + 8} ${cy + 4} Q${cx} ${cy + 2} ${cx - 8} ${cy + 4}Z" fill="#fff"/>
              <path d="M${cx - 7} ${cy + 13} Q${cx} ${cy + 8} ${cx + 7} ${cy + 13} Q${cx} ${cy + 17} ${cx - 7} ${cy + 13}Z" fill="#ff7d8f"/>`;
    case 'sleep':
    default:
      return `<path d="M${cx - 5} ${cy + 1} Q${cx} ${cy + 4} ${cx + 5} ${cy + 1}" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  }
}

function extras(id, mood) {
  if (mood === 'sleep') {
    return `<g class="m-zzz" font-family="Bricolage Grotesque, sans-serif" font-weight="800" fill="${INK}">
      <text x="150" y="40" font-size="20">z</text><text x="166" y="22" font-size="15">z</text><text x="178" y="8" font-size="11">z</text></g>`;
  }
  if (mood === 'happy') {
    const star = (x, y, s, c, cls) => `<path class="m-spark ${cls}" d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s}Z" fill="${c}"/>`;
    return star(26, 40, 10, '#ffcf3a', '') + star(176, 54, 8, '#9b85ff', 's2') + star(166, 16, 6, '#ff8aa1', 's3') + star(40, 12, 5, '#3fa3f5', 's2');
  }
  if (mood === 'scared') {
    return `<path class="m-sweat" d="M160 52 q-8 13 0 18 q8 -5 0 -18z" fill="url(#${id}-drop)"/>
            <path class="m-sweat s2" d="M174 70 q-5 8 0 11 q5 -3 0 -11z" fill="url(#${id}-drop)"/>`;
  }
  if (mood === 'paused') {
    return `<g class="m-dots" fill="${INK}"><circle cx="150" cy="30" r="4"/><circle cx="164" cy="30" r="4"/><circle cx="178" cy="30" r="4"/></g>`;
  }
  return '';
}

// ---------- Logo: Foquinho dentro de um selo escuro (também vira o ícone do app) ----------
function logoMark(size = 44, opts = {}) {
  const id = 'lg' + ++_mid;
  const anim = opts.animated ? 'logo-anim' : '';
  return `<svg class="logo-mark ${anim}" width="${size}" height="${size}" viewBox="0 0 200 200" aria-label="Não Se Distraia">
    <defs>
      ${commonDefs(id, 'watch')}
      <radialGradient id="${id}-bg" cx="30%" cy="22%" r="95%">
        <stop offset="0" stop-color="#2f2f2c"/><stop offset=".6" stop-color="#151514"/><stop offset="1" stop-color="#0a0a0a"/>
      </radialGradient>
      <radialGradient id="${id}-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#c5f25c" stop-opacity=".55"/><stop offset="1" stop-color="#c5f25c" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="${id}-clip"><rect width="200" height="200" rx="48"/></clipPath>
    </defs>
    <g clip-path="url(#${id}-clip)">
      <rect width="200" height="200" fill="url(#${id}-bg)"/>
      <ellipse cx="100" cy="188" rx="96" ry="46" fill="url(#${id}-glow)"/>
      <g class="logo-dots" fill="rgba(255,255,255,.07)">
        ${[30, 58, 142, 170].flatMap((x) => [30, 58].map((y) => `<circle cx="${x}" cy="${y}" r="2.2"/>`)).join('')}
      </g>
      <g class="logo-watch" transform="translate(0 12)">
        <ellipse cx="100" cy="178" rx="50" ry="7" fill="rgba(0,0,0,.55)" filter="url(#${id}-b4)"/>
        <rect x="93" y="26" width="14" height="14" rx="3" fill="url(#${id}-limb)"/>
        <rect x="83" y="13" width="34" height="17" rx="8.5" fill="url(#${id}-body)"/>
        <rect x="89" y="16.5" width="13" height="4" rx="2" fill="rgba(255,255,255,.65)"/>
        <rect x="140" y="34" width="22" height="12" rx="6" transform="rotate(42 151 40)" fill="url(#${id}-limb)"/>
        <circle cx="100" cy="104" r="68" fill="url(#${id}-body)"/>
        <circle cx="100" cy="106" r="53" fill="url(#${id}-dial)"/>
        <circle cx="100" cy="106" r="53" fill="none" stroke="rgba(80,90,20,.12)" stroke-width="3"/>
        <circle cx="100" cy="59" r="3.2" fill="#b7d98a"/>
        <ellipse cx="66" cy="60" rx="20" ry="9" transform="rotate(-35 66 60)" fill="#fff" opacity=".6" filter="url(#${id}-b2)"/>
        ${cheeks(id, 100, 124, 40)}
        ${eyes(id, 100, 98, 'wave', 21)}
        ${mouth(100, 124, 'wave')}
      </g>
      <path class="logo-spark" d="M166 26 Q166 40 180 40 Q166 40 166 54 Q166 40 152 40 Q166 40 166 26Z" fill="#c5f25c"/>
    </g>
  </svg>`;
}

// ---------- Foquinho (cronômetro) ----------
function watchBody(id, mood, pal = PALETTES.lime) {
  // braços
  let arms;
  if (mood === 'happy') {
    arms = limb(id, 'M42 96 Q24 78 26 56') + hand(id, 26, 54) + limb(id, 'M158 96 Q176 78 174 56') + hand(id, 174, 54);
  } else if (mood === 'wave') {
    arms = limb(id, 'M38 118 Q20 128 20 146') + hand(id, 20, 149)
      + `<g class="m-wave" style="transform-origin:158px 104px">${limb(id, 'M158 104 Q180 92 184 68')}${hand(id, 184, 65)}</g>`;
  } else if (mood === 'paused') {
    arms = limb(id, 'M38 118 Q20 128 20 146') + hand(id, 20, 149)
      + `<g class="m-tap" style="transform-origin:160px 116px">${limb(id, 'M160 116 Q178 126 172 142')}${hand(id, 170, 145)}</g>`;
  } else if (mood === 'sad') {
    arms = limb(id, 'M40 122 Q30 140 36 160') + hand(id, 37, 163) + limb(id, 'M160 122 Q170 140 164 160') + hand(id, 163, 163);
  } else if (mood === 'grin') {
    arms = limb(id, 'M38 118 Q20 128 20 146') + hand(id, 20, 149)
      + limb(id, 'M160 112 Q180 104 176 84') + hand(id, 175, 81);
  } else if (mood === 'focus') {
    arms = limb(id, 'M40 116 Q22 120 30 140') + hand(id, 32, 142) + limb(id, 'M160 116 Q178 120 170 140') + hand(id, 168, 142);
  } else {
    arms = limb(id, 'M38 118 Q20 128 20 146') + hand(id, 20, 149) + limb(id, 'M162 118 Q180 128 180 146') + hand(id, 180, 149);
  }
  const legs = limb(id, 'M82 168 L80 196', 14) + limb(id, 'M118 168 L120 196', 14) + foot(id, 76, 200) + foot(id, 124, 200);
  const ticks = [[100, 60], [148, 108], [100, 156], [52, 108]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${pal.tick}"/>`).join('');
  return `
    <g class="m-body">
      ${legs}
      ${arms}
      <rect x="93" y="30" width="14" height="14" rx="3" fill="url(#${id}-limb)"/>
      <rect x="84" y="18" width="32" height="16" rx="8" fill="url(#${id}-body)"/>
      <rect x="90" y="21" width="12" height="4" rx="2" fill="rgba(255,255,255,.6)"/>
      <rect x="140" y="38" width="22" height="12" rx="6" transform="rotate(42 151 44)" fill="url(#${id}-limb)"/>
      <circle cx="100" cy="106" r="70" fill="url(#${id}-body)"/>
      <circle cx="100" cy="108" r="55" fill="url(#${id}-dial)"/>
      <circle cx="100" cy="108" r="55" fill="none" stroke="rgba(80,90,20,.12)" stroke-width="3"/>
      ${ticks}
      <ellipse cx="66" cy="62" rx="20" ry="9" transform="rotate(-35 66 62)" fill="#fff" opacity=".55" filter="url(#${id}-b2)"/>
      ${cheeks(id, 100, 125, 41)}
      ${eyes(id, 100, 99, mood)}
      ${mouth(100, 127, mood)}
    </g>
    ${extras(id, mood)}`;
}

// ---------- Trava (cadeado) ----------
function lockBody(id, mood) {
  let arms;
  if (mood === 'scared') {
    arms = limb(id, 'M38 172 Q28 160 44 152') + hand(id, 46, 150, 10) + limb(id, 'M162 172 Q172 160 156 152') + hand(id, 154, 150, 10);
  } else if (mood === 'wave') {
    arms = limb(id, 'M38 140 Q22 150 22 166') + hand(id, 22, 169)
      + `<g class="m-wave" style="transform-origin:162px 128px">${limb(id, 'M162 128 Q184 116 186 92')}${hand(id, 186, 89)}</g>`;
  } else {
    // guard: mãos na cintura
    arms = limb(id, 'M38 132 Q14 146 34 162') + hand(id, 36, 163) + limb(id, 'M162 132 Q186 146 166 162') + hand(id, 164, 163);
  }
  const legs = limb(id, 'M80 184 L78 198', 14) + limb(id, 'M120 184 L122 198', 14) + foot(id, 74, 202) + foot(id, 126, 202);
  const armsInFront = mood === 'scared';
  return `
    <g class="m-body">
      ${legs}
      ${armsInFront ? '' : arms}
      <path d="M62 96 V68 a38 38 0 0 1 76 0 V96" fill="none" stroke="url(#${id}-metal)" stroke-width="17" stroke-linecap="round"/>
      <path d="M66 90 V68 a34 34 0 0 1 30 -33" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="3" stroke-linecap="round"/>
      <rect x="32" y="84" width="136" height="104" rx="34" fill="url(#${id}-body)"/>
      <ellipse cx="66" cy="100" rx="22" ry="8" transform="rotate(-12 66 100)" fill="#fff" opacity=".6" filter="url(#${id}-b2)"/>
      <g opacity=".55"><circle cx="100" cy="170" r="5.5" fill="#5a43b5"/><rect x="97.5" y="171" width="5" height="10" rx="2.5" fill="#5a43b5"/></g>
      ${cheeks(id, 100, 152, 46)}
      ${eyes(id, 100, 126, mood, 24)}
      ${mouth(100, 154, mood)}
      ${armsInFront ? arms : ''}
    </g>
    ${extras(id, mood)}`;
}
