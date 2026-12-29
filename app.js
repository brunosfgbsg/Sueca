/* Ecrã da Sueca: desenha a mesa, trata dos toques e gere a partida. As regras estão em motor.js. */
{
const VERSAO = 'v0.03', ALVO = 4;
const $ = id => document.getElementById(id);
const NOMES = ['Tu', 'Zé', 'Amélia', 'Toino'];
const NAIPES = ['espadas', 'copas', 'paus', 'ouros'];
const DESENHO = [
  'M12 2C17 8 21.5 11 21.5 15A4.7 4.7 0 0 1 13.2 17.6Q13.5 20.5 15.5 22.5H8.5Q10.5 20.5 10.8 17.6A4.7 4.7 0 0 1 2.5 15C2.5 11 7 8 12 2Z',
  'M12 21.5C5 15.5 2 12 2 8A5.2 5.2 0 0 1 12 6A5.2 5.2 0 0 1 22 8C22 12 19 15.5 12 21.5Z',
  'M12 1.8a4.9 4.9 0 0 1 4.2 7.4a4.9 4.9 0 1 1-3 8.2q.2 3.2 2.3 5.1h-7q2.1-1.9 2.3-5.1a4.9 4.9 0 1 1-3-8.2A4.9 4.9 0 0 1 12 1.8Z',
  'M12 1.5L20.5 12L12 22.5L3.5 12Z'];
const COR = ['#241014', '#c3182f', '#241014', '#c3182f'];

/* ---------- Definições e memória ---------- */
const ler = (k, d) => { try { return JSON.parse(localStorage.getItem('sueca.' + k)) ?? d; } catch { return d; } };
const gravar = (k, v) => { try { localStorage.setItem('sueca.' + k, JSON.stringify(v)); } catch {} };
const def = { nivel: 'normal', ritmo: 'normal', letras: 'pt', pontos: 'sim', sombra: 'sim', trunfos: 'nao', som: 'sim', ...ler('def', {}) };
const est = { partidas: 0, vitorias: 0, maos: 0, ganhas: 0, capotes: 0, bandeiras: 0, ...ler('est', {}) };
const OPCOES = [
  ['nivel', 'Dificuldade', [['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil']]],
  ['ritmo', 'Ritmo', [['lento', 'Lento'], ['normal', 'Normal'], ['rapido', 'Rápido']]],
  ['letras', 'Figuras', [['pt', 'R V D'], ['int', 'K J Q']]],
  ['pontos', 'Mostrar pontos', [['sim', 'Sim'], ['nao', 'Não']]],
  ['sombra', 'Sombrear cartas proibidas', [['sim', 'Sim'], ['nao', 'Não']]],
  ['trunfos', 'Contar trunfos jogados', [['sim', 'Sim'], ['nao', 'Não']]],
  ['som', 'Som', [['sim', 'Sim'], ['nao', 'Não']]]];
let S = { fase: 'menu', jogos: [0, 0] }, corrida = 0, dica = -1;
const ms = n => n * ({ lento: 1.6, normal: 1, rapido: .5 }[def.ritmo]);
const espera = n => new Promise(r => setTimeout(r, n));

/* ---------- Cartas ---------- */
const letra = c => { const l = ['2', '3', '4', '5', '6', 'D', 'V', 'R', '7', 'A'][c % 10]; return def.letras === 'int' ? ({ D: 'Q', V: 'J', R: 'K' }[l] || l) : l; };
const extenso = c => ['2', '3', '4', '5', '6', 'dama', 'valete', 'rei', '7', 'ás'][c % 10] + ' de ' + NAIPES[Motor.naipe(c)];
const simb = (s, x, y, t, vira) => `<path d="${DESENHO[s]}" fill="${COR[s]}" transform="translate(${x} ${y})${vira ? ' rotate(180)' : ''} scale(${t / 24}) translate(-12 -12)"/>`;
const PINTAS = { 2: [[50, 34], [50, 106]], 3: [[50, 30], [50, 70], [50, 110]], 4: [[38, 38], [66, 38], [38, 102], [66, 102]], 5: [[38, 34], [66, 34], [52, 70], [38, 106], [66, 106]], 6: [[38, 34], [66, 34], [38, 70], [66, 70], [38, 106], [66, 106]], 7: [[38, 32], [66, 32], [52, 51], [38, 70], [66, 70], [38, 108], [66, 108]] };
function busto(r, s) {
  const m = s % 2 ? '#c3182f' : '#1f4e9c', o = '#ffc93c', t = '#241014', p = '#f0c39b';
  const roupa = `<path d="M26 70Q28 50 44 47H56Q72 50 74 70Z" fill="${m}"/><path d="M43 47L50 70L57 47Z" fill="${o}"/><circle cx="34" cy="62" r="2.6" fill="${o}"/><circle cx="66" cy="62" r="2.6" fill="${o}"/>`;
  const cara = `<path d="M46 40h8v9l-4 4l-4-4z" fill="${p}"/><ellipse cx="50" cy="35" rx="8.5" ry="10" fill="${p}"/><g fill="${t}"><circle cx="46.8" cy="34" r="1.1"/><circle cx="53.2" cy="34" r="1.1"/></g>`;
  const boca = `<path d="M47.5 40q2.5 1.8 5 0" fill="none" stroke="#a3242f" stroke-width="1.3" stroke-linecap="round"/>`;
  if (r === 5) return `<path d="M38 52Q36 22 50 22Q64 22 62 52Z" fill="#6b3a1c"/>${roupa}${cara}${boca}<path d="M41.500 31Q43 25 50 25Q57 25 58.500 31Q54 27.500 50 27.500Q46 27.500 41.500 31Z" fill="#6b3a1c"/><path d="M41 25L43 17L47 21L50 14L53 21L57 17L59 25Q50 21.500 41 25Z" fill="${o}"/>`;
  if (r === 6) return `<path d="M40 42Q39 25 50 25Q61 25 60 42Z" fill="#8a5a22"/>${roupa}${cara}${boca}<path d="M37 28Q38 17 51 18Q62 18 63 28Q50 23.500 37 28Z" fill="${m}"/><path d="M37 28.500Q50 24 63 28.500" fill="none" stroke="${o}" stroke-width="2.400"/><path d="M59 24Q70 21 72 30Q65 24.500 59 26Z" fill="${o}"/>`;
  return `<path d="M40 44Q39 27 50 27Q61 27 60 44Z" fill="#5b5148"/>${roupa}${cara}<path d="M41.500 36Q42 53 50 54Q58 53 58.500 36Q56 41 50 39.500Q44 41 41.500 36Z" fill="#5b5148"/><path d="M39 27L37 14L44.500 20L50 11L55.500 20L63 14L61 27Z" fill="${o}"/><circle cx="50" cy="21.500" r="2" fill="${m}"/>`;
}
function face(c) {
  const s = Motor.naipe(c), f = c % 10, l = letra(c);
  const canto = `<text x="14" y="28" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-weight="800" font-size="29" fill="${COR[s]}">${l}</text>${simb(s, 14, 42, 19)}`;
  let meio;
  if (f === 9) meio = simb(s, 52, 72, 52);
  else if (f >= 5 && f <= 7) meio = `<rect x="26" y="9" width="48" height="122" rx="4" fill="${s % 2 ? '#fdeccb' : '#dfe8f6'}" stroke="${COR[s]}" stroke-width="1"/><g>${busto(f, s)}</g><g transform="rotate(180 50 70)">${busto(f, s)}</g><path d="M26 70H74" stroke="#ffc93c" stroke-width="2.500"/>`;
  else meio = PINTAS[l].map(([x, y]) => simb(s, x, y, 22, y > 70)).join('');
  return `<svg viewBox="0 0 100 140" aria-hidden="true">${meio}${canto}<g transform="rotate(180 50 70)">${canto}</g></svg>`;
}
const EL = [];
for (let c = 0; c < 40; c++) {
  const d = document.createElement('div');
  d.className = 'carta'; d.dataset.c = c;
  d.onclick = () => tocar(c);
  d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar(c); } };
  $('cartas').append(d); EL.push(d);
}
const pintar = () => EL.forEach((d, c) => d.innerHTML = face(c) + '<div class="verso"></div>');

/* ---------- Disposição da mesa ---------- */
const ordenar = m => m.slice().sort((a, b) => Motor.naipe(a) - Motor.naipe(b) || b - a);
function por(c, x, y, { rot = 0, esc = 1, z = 1, cima = false, op = 1, cls = '' } = {}) {
  const d = EL[c];
  d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot}deg) scale(${esc})`;
  d.style.zIndex = z; d.style.opacity = op;
  d.className = 'carta' + (cima ? ' cima' : '') + cls;
  const minha = cls.includes('minha');
  d.tabIndex = minha ? 0 : -1;
  if (minha) { d.setAttribute('role', 'button'); d.setAttribute('aria-label', extenso(c)); d.removeAttribute('aria-hidden'); }
  else { d.removeAttribute('role'); d.removeAttribute('aria-label'); d.setAttribute('aria-hidden', !cima); }
}
function desenhar() {
  const W = $('mesa').clientWidth, H = $('mesa').clientHeight, est2 = W < 600 && H > W, baixo = H < 420;
  const seg = parseFloat(getComputedStyle($('topo')).paddingTop) >= 0 ? fundoSeguro() : 0;
  const cw = est2 ? Math.min((W - 44) / 5, H * .125) : Math.min(132, H * (baixo ? .22 : .16), W / 6.6), ch = cw * 1.4;
  document.documentElement.style.setProperty('--cw', cw + 'px');
  document.body.classList.toggle('menu', S.fase === 'menu');
  if (S.fase === 'menu') {
    const e = Math.min(1.5, H * .30 / ch);
    EL.forEach((_, c) => por(c, W / 2, -ch * 2));
    [39, 29, 19, 9].forEach((c, i) => por(c, W / 2 + (i - 1.5) * cw * e * .56, H * .24 + Math.abs(i - 1.5) ** 2 * cw * .07, { rot: (i - 1.5) * 13, esc: e, z: i + 1, cima: true }));
    return;
  }
  const topoMao = H - seg - 10 - ch - (est2 ? ch * .64 : 0);
  const yb = topoMao - 28, cy = baixo ? topoMao * .52 : (ch * .4 + 34 + yb - 20) / 2, vez = S.fase === 'mao' && S.vaza.length < 4 ? S.vez : -1;
  const pode = vez === 0 ? Motor.legais(S.maos[0], S.vaza) : null;
  // A minha mão
  const m = ordenar(S.maos[0]), filas = est2 && m.length > 5 ? [m.slice(0, Math.ceil(m.length / 2)), m.slice(Math.ceil(m.length / 2))] : [m];
  filas.forEach((f, k) => {
    const passo = est2 ? cw + 6 : Math.min(cw * .9, (W - 40 - cw) / Math.max(1, f.length - 1));
    const y = H - seg - 10 - ch / 2 - (filas.length - 1 - k) * ch * .64;
    f.forEach((c, i) => por(c, W / 2 + (i - (f.length - 1) / 2) * passo, y - (c === dica ? 12 : 0), { z: 30 + k * 10 + i, cima: true, cls: ' minha' + (def.sombra === 'sim' && pode && !pode.includes(c) ? ' nao' : '') + (c === dica ? ' dica' : '') }));
  });
  // Os outros
  const oe = est2 || baixo ? .62 : .72;
  [1, 2, 3].forEach(p => {
    const mao = S.maos[p], n = mao.length, mostra = S.vazas.length === 0 && S.dador === p;
    const ord = mostra ? mao.filter(c => c !== S.cartaTrunfo).concat(mao.includes(S.cartaTrunfo) ? [S.cartaTrunfo] : []) : mao;
    ord.forEach((c, i) => {
      const k = i - (n - 1) / 2, cima = mostra && c === S.cartaTrunfo, puxa = cima ? cw * .38 : 0;
      if (p === 2) por(c, W / 2 + k * cw * .2, ch * .08 + puxa, { rot: 180 - k * 2, esc: oe, z: i + 1, cima });
      else { const s = p === 1 ? 1 : -1; por(c, (p === 1 ? W : 0) + s * cw * .1 - s * puxa, cy - k * cw * (baixo ? .1 : .17) * s, { rot: p === 1 ? -90 : 90, esc: oe, z: i + 1, cima }); }
    });
  });
  // A vaza
  const te = baixo ? .9 : est2 ? 1.05 : 1.1, dx = cw * te * .72, dy = ch * te * .3, w = S.vaza.length ? Motor.vencedor(S.vaza, S.trunfo).c : -1;
  S.vaza.forEach((j, i) => { const [x, y, r] = [[0, 1, 1], [1, 0, 4], [0, -1, -2], [-1, 0, -4]][j.p]; por(j.c, W / 2 + x * dx, cy + y * dy, { rot: r, esc: te, z: 50 + i, cima: true, cls: j.c === w && S.vaza.length > 1 ? ' ganha' : '' }); });
  // Vazas ganhas saem para o lado de quem as ganhou
  S.vazas.forEach(v => { const g = Motor.vencedor(v, S.trunfo).p; v.forEach(j => por(j.c, [W / 2, W + cw, W / 2, -cw][g], [H + ch, cy, -ch, cy][g], { esc: .5, op: 0, cima: true })); });
  // Nomes
  const lado = cw * (baixo ? .5 : .85) + 26, pos = [[0, 0], [W - 38, cy - lado], baixo ? [W / 2 - cw * 2, 20] : [W / 2, ch * .4 + 17], [40, cy - lado]];
  [1, 2, 3].forEach(p => { const n = $('n' + p); n.style.left = pos[p][0] + 'px'; n.style.top = pos[p][1] + 'px'; n.textContent = NOMES[p]; n.classList.toggle('vez', vez === p); if (S.dador === p) n.insertAdjacentHTML('beforeend', ' <small>dá</small>'); });
  $('n0').style.display = 'none';
  $('barra').style.top = yb + 'px';
  $('bUltima').disabled = !S.vazas.length;
  $('bDica').disabled = vez !== 0;
  const ag = $('agua'); ag.style.cssText = `left:${W / 2}px;top:${cy}px;width:${ch * 1.9}px`; ag.innerHTML = `<path d="${DESENHO[S.trunfo]}"/>`;
  // Marcador
  for (const t of [0, 1]) {
    $('pts' + t).textContent = def.pontos === 'sim' ? S.pontos[t] : '';
    $('pin' + t).innerHTML = Array.from({ length: ALVO }, (_, i) => `<i class="${i < S.jogos[t] ? 'on' : ''}"></i>`).join('');
    $('pin' + t).setAttribute('aria-label', S.jogos[t] + ' jogos');
  }
  $('trunfo').innerHTML = `<small>Trunfo</small><span style="color:${COR[S.trunfo]}">${letra(S.cartaTrunfo)}</span><svg viewBox="0 0 24 24"><path d="${DESENHO[S.trunfo]}" fill="${COR[S.trunfo]}"/></svg>`;
  // Trunfos já jogados nesta mão, contando com a vaza que está na mesa
  const conta = def.trunfos === 'sim', saidos = [...S.vazas, S.vaza].flat().filter(j => Motor.naipe(j.c) === S.trunfo).length;
  if (conta) $('trunfo').insertAdjacentHTML('beforeend', `<span id="conta">${saidos}/10</span>`);
  $('trunfo').setAttribute('aria-label', 'Trunfo: ' + extenso(S.cartaTrunfo) + (conta ? `. Trunfos jogados: ${saidos} de 10` : ''));
}
const sonda = document.createElement('div'); sonda.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-bottom)'; document.body.append(sonda);
const fundoSeguro = () => sonda.offsetHeight;
let tAviso;
function avisar(t, dura) { clearTimeout(tAviso); $('aviso').textContent = t; if (dura) tAviso = setTimeout(avisoBase, dura); }
function avisoBase() {
  if (S.fase !== 'mao') return avisar('');
  avisar(S.vaza.length === 4 ? '' : S.vez === 0 ? 'É a tua vez' : S.dador === 0 && !S.vazas.length && !S.vaza.length ? 'Deste tu as cartas' : '');
}

/* ---------- Som ---------- */
let ac;
function som(f = 1) {
  if (def.som !== 'sim') return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const n = ac.sampleRate * .06 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 5;
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; q.type = 'lowpass'; q.frequency.value = 1500 * f; g.gain.value = .5; s.connect(q).connect(g).connect(ac.destination); s.start();
  } catch {}
}

/* ---------- Partida ---------- */
const guardar = () => gravar('jogo', S.fase === 'menu' ? null : S);
function novaPartida() { S = { jogos: [0, 0], dador: (Math.random() * 4) | 0 }; novaMao(); }
async function novaMao() {
  const eu = ++corrida; dica = -1;
  const jogos = S.jogos, W = $('mesa').clientWidth, H = $('mesa').clientHeight;
  S = { fase: 'mao', jogos, ...Motor.novaMao(S.dador) };
  guardar(); avisar('');
  // As cartas partem do meio e são distribuídas
  EL.forEach((d, c) => { d.style.transition = 'none'; por(c, W / 2, H * .4); });
  void $('mesa').offsetWidth;
  EL.forEach(d => { d.style.transition = ''; });
  S.maos.forEach((m, p) => m.forEach((c, i) => { EL[c].style.transitionDelay = (((p - S.dador + 3) % 4) * 110 + i * 14) + 'ms'; }));
  desenhar(); som(.7); setTimeout(som, 220);
  await espera(850);
  EL.forEach(d => { d.style.transitionDelay = ''; });
  if (eu === corrida) correr();
}
async function correr() {
  const eu = ++corrida;
  while (S.fase === 'mao') {
    desenhar(); avisoBase();
    if (S.vaza.length === 4) {
      await espera(ms(1150)); if (eu !== corrida) return;
      Motor.fecharVaza(S);
      if (!S.maos.some(m => m.length)) { desenhar(); return acabarMao(); }
      guardar(); desenhar(); await espera(ms(260)); if (eu !== corrida) return;
      continue;
    }
    if (S.vez === 0) return;
    await espera(ms(520)); if (eu !== corrida) return;
    Motor.jogar(S, Motor.escolher(S, S.vez, def.nivel)); som(); guardar();
  }
}
function tocar(c) {
  if (S.fase !== 'mao' || S.vaza.length === 4 || !S.maos[0].includes(c)) return;
  if (S.vez !== 0) return;
  if (!Motor.legais(S.maos[0], S.vaza).includes(c)) return avisar('Tens de assistir a ' + NAIPES[Motor.naipe(S.vaza[0].c)], 1800);
  dica = -1; clearTimeout(tAviso); Motor.jogar(S, c); som(1.3); guardar(); correr();
}
function acabarMao() {
  const r = Motor.resultado(S.pontos, S.nVazas);
  if (r.equipa >= 0) S.jogos[r.equipa] = Math.min(ALVO, S.jogos[r.equipa] + r.jogos);
  S.fase = 'fim'; S.res = r; S.acabou = S.jogos.some(j => j >= ALVO);
  est.maos++;
  if (r.equipa === 0) { est.ganhas++; if (r.nome === 'Capote') est.capotes++; if (r.nome === 'Bandeira') est.bandeiras++; }
  if (S.acabou) { est.partidas++; if (S.jogos[0] >= ALVO) est.vitorias++; }
  gravar('est', est); guardar(); mostrarFim();
}
function mostrarFim() {
  desenhar(); avisar('');
  const r = S.res, n = S.jogos[0] >= ALVO;
  $('fTit').textContent = S.acabou ? (n ? 'Ganhámos a partida!' : 'Perdemos a partida') : r.equipa < 0 ? 'Empate' : r.nome === 'Vitória' ? (r.equipa ? 'Mão para eles' : 'Mão para nós') : r.nome + (r.equipa ? ' deles' : ' nosso!').replace('nosso', r.nome === 'Bandeira' ? 'nossa' : 'nosso');
  $('fTxt').textContent = r.equipa < 0 ? 'Ninguém marca nesta mão.' : (r.equipa ? 'Eles marcam ' : 'Marcamos ') + (r.jogos === 1 ? '1 jogo.' : r.jogos + ' jogos.') + (r.nome === 'Bandeira' ? ' Todas as vazas para o mesmo lado.' : r.nome === 'Capote' ? ' Foram mais de 90 pontos.' : '');
  $('fPl').innerHTML = ['Nós', 'Eles'].map((x, t) => `<div class="${r.equipa === t ? 'v' : ''}">${x}<b>${S.pontos[t]}</b>${S.nVazas[t]} ${S.nVazas[t] === 1 ? 'vaza' : 'vazas'}</div>`).join('');
  $('fJogos').textContent = `Partida: nós ${S.jogos[0]}, eles ${S.jogos[1]}. Ganha quem chegar aos ${ALVO}.`;
  $('bSeg').textContent = S.acabou ? 'Nova partida' : 'Próxima mão';
  if (!$('dFim').open) $('dFim').showModal();
}

/* ---------- Botões ---------- */
$('bJogar').onclick = novaPartida;
$('bSeg').onclick = () => { $('dFim').close(); if (S.acabou) return novaPartida(); S.dador = (S.dador + 1) % 4; novaMao(); };
$('dFim').addEventListener('cancel', e => e.preventDefault());
$('bDica').onclick = () => {
  if (S.fase !== 'mao' || S.vez !== 0 || S.vaza.length === 4) return;
  const r = Motor.monteCarlo(S, 0, 800, 350);
  dica = r.carta; desenhar(); const x = extenso(dica); avisar(`${x[0].toUpperCase() + x.slice(1)} (${Math.round(r.vitoria * 100)}% de vitórias)`);
};
$('bUltima').onclick = () => {
  const v = S.vazas?.at(-1); if (!v) return;
  const g = Motor.vencedor(v, S.trunfo).p;
  $('uv').innerHTML = v.map(j => `<div class="${j.p === g ? 'g' : ''}">${face(j.c)}${NOMES[j.p]}</div>`).join('');
  $('dUltima').showModal();
};
function menu() {
  $('ops').innerHTML = OPCOES.map(([k, t, vs]) => `<div class="op"><span>${t}</span><div class="seg" role="group" aria-label="${t}">${vs.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${def[k] === v}">${n}</button>`).join('')}</div></div>`).join('');
  $('stats').innerHTML = [[est.partidas, 'partidas'], [est.vitorias, 'ganhas'], [est.maos, 'mãos'], [est.ganhas, 'mãos ganhas'], [est.capotes, 'capotes'], [est.bandeiras, 'bandeiras']].map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join('');
}
$('ops').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  def[b.dataset.k] = b.dataset.v; gravar('def', def);
  $('ops').querySelectorAll(`[data-k=${b.dataset.k}]`).forEach(x => x.setAttribute('aria-pressed', x === b));
  if (b.dataset.k === 'letras') pintar();
  desenhar();
};
$('bMenu').onclick = () => { menu(); $('dMenu').showModal(); };
$('bRegras').onclick = $('bRegras0').onclick = () => $('dRegras').showModal();
$('bNovo').onclick = () => { $('dMenu').close(); novaPartida(); };
document.querySelectorAll('[data-fecha]').forEach(b => b.onclick = () => b.closest('dialog').close());
document.querySelectorAll('dialog:not(#dFim)').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || S.fase !== 'mao' || e.metaKey || e.ctrlKey || e.altKey) return;
  const m = ordenar(S.maos[0]);
  if (/^\d$/.test(e.key)) { const c = m[(+e.key + 9) % 10]; if (c !== undefined) tocar(c); }
  else if (e.key === 's') $('bDica').click();
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const i = m.indexOf(+document.activeElement?.dataset?.c), d = e.key === 'ArrowRight' ? 1 : -1; EL[m[i < 0 ? 0 : (i + d + m.length) % m.length]]?.focus(); }
});
$('versao').textContent = VERSAO;
new ResizeObserver(() => desenhar()).observe($('mesa'));

/* ---------- Arranque: retoma a partida guardada ---------- */
function arrancar(d) {
  const g = d?.jogo || ler('jogo', null);
  pintar();
  if (g?.maos && g.jogos) S = g;
  desenhar();
  if (S.fase === 'fim') mostrarFim(); else if (S.fase === 'mao') correr();
}
const quente = window.claude?.hot;
quente?.snapshot?.(() => ({ jogo: S.fase === 'menu' ? null : S }));
if (quente?.ready) quente.ready(arrancar); else arrancar(quente?.data);

/* ---------- Atualizações ---------- */
const podeSW = 'serviceWorker' in navigator && location.protocol.startsWith('http');
const registo = podeSW ? navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => null) : Promise.resolve(null);
let nova = '', ocupado = false;
const estado = (t, b) => { $('atTxt').textContent = t; $('bAtual').textContent = b; };
async function publicada() {
  const r = await fetch('versao.json?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw 0;
  return String((await r.json()).versao);
}
function novidade(v) {
  nova = v !== VERSAO ? v : '';
  $('bMenu').classList.toggle('novo', !!nova);
  $('bMenu').setAttribute('aria-label', 'Menu e definições' + (nova ? ', há uma versão nova' : ''));
  if (nova) estado(`Há uma versão nova: ${nova}`, 'Instalar');
}
// Espera que o aparelho acabe de guardar os ficheiros da versão nova
function pronta(reg) {
  if (reg.waiting) return reg.waiting;
  const sw = reg.installing; if (!sw) return null;
  return new Promise((ok, erro) => {
    const t = setTimeout(erro, 45000);
    const ver = () => { if (sw.state === 'installed' || sw.state === 'activated') { clearTimeout(t); ok(sw); } else if (sw.state === 'redundant') { clearTimeout(t); erro(); } };
    sw.addEventListener('statechange', ver); ver();
  });
}
async function atualizar() {
  if (ocupado) return;
  ocupado = true; $('bAtual').disabled = true;
  try {
    const reg = await registo;
    if (!reg) { estado('Disponível só na app instalada', 'Procurar'); return; }
    if (!nova) {
      estado('A procurar…', 'Procurar');
      novidade(await publicada());
      if (!nova) estado('Já tens a versão mais recente', 'Procurar');
      return;
    }
    estado(`A instalar a ${nova}…`, 'Instalar');
    await reg.update();
    const sw = await pronta(reg);
    if (!sw) { estado('Ainda está a ser publicada. Tenta daqui a uns minutos', 'Instalar'); return; }
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    if (sw.state === 'activated') location.reload(); else sw.postMessage('instalar');
  } catch {
    estado(navigator.onLine ? 'Não consegui atualizar. Tenta outra vez' : 'Sem ligação à internet', nova ? 'Instalar' : 'Procurar');
  } finally { ocupado = false; $('bAtual').disabled = false; }
}
$('bAtual').onclick = atualizar;
// Ao abrir, procura em silêncio; se houver versão nova, aparece um ponto amarelo no menu
registo.then(reg => reg && publicada().then(novidade)).catch(() => {});
}
