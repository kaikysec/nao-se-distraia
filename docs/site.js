'use strict';
// Site do Não Se Distraia: desenha os mascotes e liga os botões de download à última release do GitHub.

// repositório onde as versões são publicadas (o mesmo de package.json → build.publish)
const REPO = 'kaikysec/nao-se-distraia';
const RELEASES = `https://github.com/${REPO}/releases`;
const LATEST = `${RELEASES}/latest`;

// contador de visitas sem cookies (GoatCounter). Vazio = desligado. O código é o nome da conta: https://CODIGO.goatcounter.com
const GOATCOUNTER = '';
// formulário de opinião (Tally ou Google Forms). Vazio = os links "Dar opinião" ficam escondidos.
// É o mesmo link do app (FEEDBACK_URL em main.js).
const FEEDBACK = '';

// ---------- contador ----------
// o aviso "Este site só conta visitas, sem cookies" do rodapé só aparece com o contador ligado
if (GOATCOUNTER) document.querySelectorAll('[data-gc-note]').forEach((el) => { el.hidden = false; });
if (GOATCOUNTER && !/^(localhost|127\.|\[::1\])/.test(location.hostname) && location.protocol === 'https:') {
  const gc = document.createElement('script');
  gc.async = true;
  gc.src = 'https://gc.zgo.at/count.js';
  gc.dataset.goatcounter = `https://${GOATCOUNTER}.goatcounter.com/count`;
  document.head.appendChild(gc);
}
// evento: conta o clique (ex.: "baixar-hero", "opiniao-rodape"); sem contador carregado, não faz nada
function track(name, title) {
  if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title, event: true });
}

// ---------- mascotes ----------
document.querySelectorAll('[data-logo]').forEach((el) => { el.innerHTML = logoMark(+el.dataset.logo); });
document.querySelectorAll('[data-toy]').forEach((el) => {
  const [kind, mood, size] = el.dataset.toy.split(':');
  el.innerHTML = toy(kind, mood, +size);
});
const LINEUPS = {
  hello: [['lock', 'wave'], ['folder', 'grin'], ['calendar', 'wave'], ['watch', 'wave'], ['branch', 'happy'], ['chart', 'grin'], ['gear', 'wave']],
  done: [['lock', 'happy'], ['folder', 'happy'], ['calendar', 'happy'], ['watch', 'happy'], ['branch', 'happy'], ['chart', 'happy'], ['gear', 'happy']],
};
document.querySelectorAll('[data-lineup]').forEach((el) => {
  const small = el.classList.contains('sm');
  el.innerHTML = LINEUPS[el.dataset.lineup].map(([k, m], i) =>
    `<div class="pal ${k === 'watch' ? 'star' : ''}" style="--d:${i * 80}ms">${toy(k, m, k === 'watch' ? (small ? 130 : 170) : (small ? 76 : 100))}</div>`).join('');
});

// ---------- links fixos ----------
document.querySelectorAll('[data-releases]').forEach((a) => { a.href = RELEASES; });
if (/^https:\/\/(tally\.so\/r\/|forms\.gle\/|docs\.google\.com\/forms\/)/.test(FEEDBACK)) {
  document.querySelectorAll('[data-feedback]').forEach((a) => {
    a.href = FEEDBACK;
    a.hidden = false;
    a.addEventListener('click', () => track(`opiniao-${a.dataset.feedback}`, 'Dar opinião'));
  });
  document.querySelectorAll('[data-feedback-box]').forEach((el) => { el.hidden = false; });
}

// ---------- download: aponta direto para o .exe da última versão ----------
const dl = document.querySelectorAll('[data-download]');
dl.forEach((a) => {
  a.href = LATEST;
  a.addEventListener('click', () => track(`baixar-${a.dataset.download || 'botao'}`, 'Baixar'));
});
const fmtSize = (b) => (b > 1e6 ? `${(b / 1048576).toFixed(0)} MB` : `${Math.round(b / 1024)} KB`);

fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((rel) => {
    const assets = rel.assets || [];
    const exe = assets.find((a) => /portable\.exe$/i.test(a.name)) || assets.find((a) => /\.exe$/i.test(a.name));
    if (!exe) return;
    dl.forEach((a) => { a.href = exe.browser_download_url; a.setAttribute('download', ''); });
    const v = String(rel.tag_name || '').replace(/^v/i, '');
    document.querySelectorAll('[data-version]').forEach((el) => { el.textContent = `versão ${v}`; });
    document.querySelectorAll('[data-size]').forEach((el) => { el.textContent = `${fmtSize(exe.size)} · Windows 10 e 11`; });
  })
  .catch(() => {
    // ainda sem release publicada (ou sem internet): os botões levam para a página de versões
    document.querySelectorAll('[data-version]').forEach((el) => { el.textContent = 'Windows 10 e 11'; });
  });

// fora do Windows: avisa sem esconder o botão
if (!/Windows/i.test(navigator.userAgent)) {
  document.querySelectorAll('.hint').forEach((el) => { el.innerHTML = 'O app é para <b>Windows</b>. Abra este site no seu PC para baixar.'; });
}

// ---------- entradas suaves ao rolar ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in', 'ready'); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll('.feat, .step-grid .card, .final-card, .lineup').forEach((el) => io.observe(el));

// marca-texto: acende cada destaque quando ele aparece (os do topo, logo ao abrir)
const hlIo = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('lit'); hlIo.unobserve(e.target); } });
}, { threshold: 0.6 });
document.querySelectorAll('main .hl').forEach((el) => hlIo.observe(el));

// barra de progresso, sombra do menu e profundidade leve (parallax) ao rolar
const progress = document.querySelector('.progress');
const nav = document.querySelector('.nav');
const para = [...document.querySelectorAll('[data-parallax]')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let ticking = false;
function onScroll() {
  ticking = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
  nav.classList.toggle('scrolled', scrollY > 8);
  if (calm.matches) return;
  for (const el of para) {
    const r = el.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    const d = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; // -1 (acima) … 1 (abaixo)
    el.style.setProperty('--py', `${(d * +el.dataset.parallax).toFixed(1)}px`);
  }
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// clicar num toy faz ele pular
document.addEventListener('click', (e) => {
  const svg = e.target.closest('.pal svg, .feat-toy svg, .hero-toy svg');
  if (!svg) return;
  svg.classList.remove('hop'); void svg.getBoundingClientRect(); svg.classList.add('hop');
  svg.addEventListener('animationend', () => svg.classList.remove('hop'), { once: true });
});
