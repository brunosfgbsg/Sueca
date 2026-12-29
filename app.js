/* Ecrã da Sueca: desenha a mesa, trata dos toques e gere a partida. As regras estão em motor.js. */
{
const VERSAO = 'v0.10', ALVO = 4;
const $ = id => document.getElementById(id);
const IAS = ['Zé', 'Amélia', 'Toino', 'Celeste'];
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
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
const def = { nivel: 'normal', ritmo: 'normal', letras: 'pt', pontos: 'sim', sombra: 'sim', trunfos: 'nao', som: 'sim', nome: '', espaco: null, ...ler('def', {}) };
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
/* modo: 'offline'; 'host' (criou a mesa, manda no jogo); 'cliente' (entrou na mesa de outro, só recebe o que pode ver).
   lug: quem está em cada lugar da mesa. tipo 'eu', 'ia' ou 'rede'; fora = caiu a ligação e joga a ia por ele. */
let modo = 'offline', lug = [];
const aDistancia = p => modo === 'host' && lug[p].tipo === 'rede' && !lug[p].fora;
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
function medidas() {
  const W = $('mesa').clientWidth, H = $('mesa').clientHeight, est2 = W < 600 && H > W, baixo = H < 420;
  const cw = est2 ? Math.min((W - 16) / 4.6, H * .125) : Math.min(132, H * (baixo ? .22 : .16), W / 6.6);
  // Largura livre para a mão. Só num telemóvel comprido e deitado é que o entalhe chega à altura das cartas; nos outros ecrãs, a margem lateral que o aparelho pede é para a zona de cima
  const util = W - (est2 ? 16 : 40) - (innerWidth > innerHeight * 1.7 ? 2 * ladoSeguro() : 0);
  return { W, H, est2, baixo, cw, util };
}
/* Distância entre cartas seguidas numa mão de n. O espaçamento vai de 0 (só o canto à vista) a 100 (a largura toda do ecrã).
   Sem escolha feita, as cartas abrem até ficarem inteiras lado a lado, se couberem. */
function limites(n, { cw, util }) {
  const cabe = (util - cw) / Math.max(1, n - 1), inteira = Math.min(cw * 1.06, cabe), min = Math.min(cw * .3, cabe);
  return { min, inteira, max: Math.max(inteira, (util - cw) / 9) };
}
function passoMao(n, md) {
  const { min, inteira, max } = limites(n, md);
  return def.espaco === null ? inteira : min + (max - min) * def.espaco / 100;
}
function desenhar() {
  const md = medidas(), { W, H, est2, baixo, cw } = md, ch = cw * 1.4;
  const seg = parseFloat(getComputedStyle($('topo')).paddingTop) >= 0 ? fundoSeguro() : 0;
  document.documentElement.style.setProperty('--cw', cw + 'px');
  document.body.classList.toggle('menu', S.fase === 'menu');
  if (S.fase === 'menu') {
    // O leque cabe no espaço livre por cima do título
    const livre = document.querySelector('#inicio h1').offsetTop, e = Math.min(1.5, Math.max(.4, (livre - 14) / (ch * 1.25)));
    EL.forEach((_, c) => por(c, W / 2, -ch * 2));
    [39, 29, 19, 9].forEach((c, i) => por(c, W / 2 + (i - 1.5) * cw * e * .56, livre / 2 - ch * e * .03 + Math.abs(i - 1.5) ** 2 * cw * e * .05, { rot: (i - 1.5) * 13, esc: e, z: i + 1, cima: true }));
    return;
  }
  const topoMao = H - seg - 10 - ch;
  const yb = topoMao - 28, cy = baixo ? topoMao * .52 : (ch * .4 + 34 + yb - 20) / 2, vez = S.fase === 'mao' && S.vaza.length < 4 ? S.vez : -1;
  const pode = vez === 0 ? Motor.legais(S.maos[0], S.vaza) : null;
  // A minha mão, sempre numa só fila: o canto com o valor e o naipe fica sempre à vista
  const m = ordenar(S.maos[0]), passo = passoMao(m.length, md);
  m.forEach((c, i) => por(c, W / 2 + (i - (m.length - 1) / 2) * passo, H - seg - 10 - ch / 2, { z: 30 + i, cima: true, cls: ' minha' + (def.sombra === 'sim' && pode && !pode.includes(c) ? ' nao' : '') + (c === dica ? ' dica' : '') }));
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
  [1, 2, 3].forEach(p => { const n = $('n' + p); n.style.left = pos[p][0] + 'px'; n.style.top = pos[p][1] + 'px'; n.textContent = S.nomes[p]; n.classList.toggle('vez', vez === p); if (S.dador === p) n.insertAdjacentHTML('beforeend', ' <small>dá</small>'); });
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
const sonda = document.createElement('div'); sonda.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-bottom);width:max(env(safe-area-inset-left),env(safe-area-inset-right))'; document.body.append(sonda);
const fundoSeguro = () => sonda.offsetHeight, ladoSeguro = () => sonda.offsetWidth;
let tAviso;
function avisar(t, dura) { clearTimeout(tAviso); $('aviso').textContent = t; if (dura) tAviso = setTimeout(avisoBase, dura); }
function avisoBase() {
  if (S.fase !== 'mao') return avisar(!S.fechada ? '' : modo === 'cliente' ? `Partida terminada. À espera de ${S.dono}` : 'Partida terminada. Começa outra no menu');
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
const guardar = () => { if (modo === 'offline') { if (S.fase !== 'menu') gravar('jogo', S); } else if (modo === 'host') difundir(); };
const nomeDe = j => j.tipo === 'eu' && modo === 'offline' ? 'Tu' : j.nome + (j.fora ? ' (ia)' : '');
function novaPartida() { S = { jogos: [0, 0], dador: (Math.random() * 4) | 0 }; novaMao(); }
function novaMao() {
  S = { fase: 'mao', id: Math.random(), jogos: S.jogos, nomes: ['Tu', ...lug.slice(1).map(nomeDe)], ...Motor.novaMao(S.dador) };
  guardar(); distribuir();
}
async function distribuir() {
  const eu = ++corrida, W = $('mesa').clientWidth, H = $('mesa').clientHeight; dica = -1;
  avisar('');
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
  if (modo === 'cliente') { desenhar(); return avisoBase(); }
  while (S.fase === 'mao') {
    desenhar(); avisoBase();
    if (S.vaza.length === 4) {
      await espera(ms(1150)); if (eu !== corrida) return;
      Motor.fecharVaza(S);
      if (!S.maos.some(m => m.length)) { desenhar(); return acabarMao(); }
      guardar(); desenhar(); await espera(ms(260)); if (eu !== corrida) return;
      continue;
    }
    if (S.vez === 0 || aDistancia(S.vez)) return;
    await espera(ms(520)); if (eu !== corrida) return;
    Motor.jogar(S, Motor.escolher(S, S.vez, def.nivel)); som(); guardar();
  }
}
function tocar(c) {
  if (S.fase !== 'mao' || S.vaza.length === 4 || !S.maos[0].includes(c)) return;
  if (S.vez !== 0) return;
  if (!Motor.legais(S.maos[0], S.vaza).includes(c)) return avisar('Tens de assistir a ' + NAIPES[Motor.naipe(S.vaza[0].c)], 1800);
  dica = -1; clearTimeout(tAviso);
  if (modo === 'cliente') anfitriao?.enviar({ t: 'joga', c, n: S.vazas.length });
  Motor.jogar(S, c); som(1.3); guardar(); correr();
}
function acabarMao() {
  const r = Motor.resultado(S.pontos, S.nVazas);
  if (r.equipa >= 0) S.jogos[r.equipa] = Math.min(ALVO, S.jogos[r.equipa] + r.jogos);
  S.fase = 'fim'; S.res = r; S.acabou = S.jogos.some(j => j >= ALVO);
  contar(); guardar(); mostrarFim();
}
function contar() {
  const r = S.res;
  est.maos++;
  if (r.equipa === 0) { est.ganhas++; if (r.nome === 'Capote') est.capotes++; if (r.nome === 'Bandeira') est.bandeiras++; }
  if (S.acabou) { est.partidas++; if (S.jogos[0] >= ALVO) est.vitorias++; }
  gravar('est', est);
}
function mostrarFim() {
  desenhar(); avisar('');
  const r = S.res, n = S.jogos[0] >= ALVO;
  $('fTit').textContent = S.acabou ? (n ? 'Ganhámos a partida!' : 'Perdemos a partida') : r.equipa < 0 ? 'Empate' : r.nome === 'Vitória' ? (r.equipa ? 'Mão para eles' : 'Mão para nós') : r.nome + (r.equipa ? ' deles' : ' nosso!').replace('nosso', r.nome === 'Bandeira' ? 'nossa' : 'nosso');
  $('fTxt').textContent = r.equipa < 0 ? 'Ninguém marca nesta mão.' : (r.equipa ? 'Eles marcam ' : 'Marcamos ') + (r.jogos === 1 ? '1 jogo.' : r.jogos + ' jogos.') + (r.nome === 'Bandeira' ? ' Todas as vazas para o mesmo lado.' : r.nome === 'Capote' ? ' Foram mais de 90 pontos.' : '');
  $('fPl').innerHTML = ['Nós', 'Eles'].map((x, t) => `<div class="${r.equipa === t ? 'v' : ''}">${x}<b>${S.pontos[t]}</b>${S.nVazas[t]} ${S.nVazas[t] === 1 ? 'vaza' : 'vazas'}</div>`).join('');
  $('fJogos').textContent = `Partida: nós ${S.jogos[0]}, eles ${S.jogos[1]}. Ganha quem chegar aos ${ALVO}.`;
  $('bSeg').textContent = S.acabou ? 'Nova partida, mesmas equipas' : 'Próxima mão';
  $('bSeg').hidden = modo === 'cliente'; $('bEq').hidden = modo === 'cliente' || !S.acabou;
  $('bFechaFim').hidden = !podeFecharFim();
  $('fEsp').textContent = modo !== 'cliente' ? '' : S.acabou ? `${S.dono} decide se trocam de equipas.` : `À espera de que ${S.dono} continue.`;
  if (!$('dFim').open) $('dFim').showModal();
}

/* ---------- Botões ---------- */
$('bSeg').onclick = () => { $('dFim').close(); if (S.acabou) return novaPartida(); S.dador = (S.dador + 1) % 4; novaMao(); };
// No fim de uma partida, a janela pode fechar-se sem começar outra. A mesa fica à espera e a nova partida começa no menu
// (nas mesas por Wi-Fi, só no de quem criou a mesa). Cada aparelho fecha apenas a sua janela.
const podeFecharFim = () => S.fase === 'fim' && S.acabou;
function fecharFim() { if (!podeFecharFim()) return; S.fechada = true; if (modo === 'offline') guardar(); $('dFim').close(); avisoBase(); }
$('bFechaFim').onclick = fecharFim;
$('dFim').addEventListener('click', e => { if (e.target === $('dFim')) fecharFim(); });
$('dFim').addEventListener('cancel', e => { e.preventDefault(); fecharFim(); });
$('bDica').onclick = () => {
  if (S.fase !== 'mao' || S.vez !== 0 || S.vaza.length === 4) return;
  const r = Motor.monteCarlo(S, 0, 4000, 350);
  dica = r.carta; desenhar(); const x = extenso(dica); avisar(`${x[0].toUpperCase() + x.slice(1)} (${Math.round(r.vitoria * 100)}% de vitórias)`);
};
$('bUltima').onclick = () => {
  const v = S.vazas?.at(-1); if (!v) return;
  const g = Motor.vencedor(v, S.trunfo).p;
  $('uv').innerHTML = v.map(j => `<div class="${j.p === g ? 'g' : ''}">${face(j.c)}${esc(S.nomes[j.p])}</div>`).join('');
  $('dUltima').showModal();
};
// Mão em miniatura, à escala do ecrã, para se ver o efeito do controlo sem sair das definições
function amostra() {
  const md = medidas(), p = passoMao(10, md) / md.W * 100, w = md.cw / md.W * 100;
  const m = S.fase === 'mao' && S.maos[0].length === 10 ? ordenar(S.maos[0]) : [9, 7, 3, 18, 14, 11, 28, 25, 39, 32];
  const a = $('amostra'); a.style.aspectRatio = `${md.W} / ${md.cw * 1.4 + 16}`;
  a.innerHTML = m.map((c, i) => `<div style="width:${w}%;left:${50 + (i - 4.5) * p - w / 2}%">${face(c)}</div>`).join('');
}
function menu() {
  $('ops').innerHTML = OPCOES.map(([k, t, vs]) => `<div class="op"><span>${t}</span><div class="seg" role="group" aria-label="${t}">${vs.map(([v, n]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${def[k] === v}">${n}</button>`).join('')}</div></div>`).join('');
  const l = limites(10, medidas());
  $('espaco').value = def.espaco ?? Math.round((l.inteira - l.min) / Math.max(1, l.max - l.min) * 100);
  $('stats').innerHTML = [[est.partidas, 'partidas'], [est.vitorias, 'ganhas'], [est.maos, 'mãos'], [est.ganhas, 'mãos ganhas'], [est.capotes, 'capotes'], [est.bandeiras, 'bandeiras']].map(([n, t]) => `<div><b>${n}</b>${t}</div>`).join('');
}
$('espaco').oninput = e => { def.espaco = +e.target.value; gravar('def', def); amostra(); desenhar(); };
$('ops').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  def[b.dataset.k] = b.dataset.v; gravar('def', def);
  $('ops').querySelectorAll(`[data-k=${b.dataset.k}]`).forEach(x => x.setAttribute('aria-pressed', x === b));
  if (b.dataset.k === 'letras') { pintar(); amostra(); }
  desenhar();
};
$('bMenu').onclick = () => {
  const j = S.fase !== 'menu';
  menu(); $('bNovo').hidden = !j || modo === 'cliente'; $('bConv').hidden = !j || modo !== 'host' || !lug.some(vaga);
  $('bSair').hidden = !j; $('bSair').textContent = modo === 'offline' ? 'Voltar ao ecrã inicial' : 'Sair da mesa'; $('dMenu').showModal(); amostra();
};
$('bRegras').onclick = $('bRegras0').onclick = () => $('dRegras').showModal();
$('bNovo').onclick = () => { $('dMenu').close(); trocarEquipas(true); };
$('bEq').onclick = () => { $('dFim').close(); trocarEquipas(false); };
$('bConv').onclick = () => { $('dMenu').close(); abrirMesa(); };
$('bSair').onclick = () => {
  if (modo !== 'offline' && !$('bSair').dataset.certo) { $('bSair').dataset.certo = 1; $('bSair').textContent = 'Toca outra vez para sair da mesa'; return; }
  $('dMenu').close(); inicio();
};
$('dMenu').addEventListener('close', () => delete $('bSair').dataset.certo);
document.querySelectorAll('[data-fecha]').forEach(b => b.onclick = () => b.closest('dialog').close());
document.querySelectorAll('dialog:not(#dFim):not(#dRede)').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || S.fase !== 'mao' || e.metaKey || e.ctrlKey || e.altKey) return;
  const m = ordenar(S.maos[0]);
  if (/^\d$/.test(e.key)) { const c = m[(+e.key + 9) % 10]; if (c !== undefined) tocar(c); }
  else if (e.key === 's') $('bDica').click();
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const i = m.indexOf(+document.activeElement?.dataset?.c), d = e.key === 'ArrowRight' ? 1 : -1; EL[m[i < 0 ? 0 : (i + d + m.length) % m.length]]?.focus(); }
});
$('versao').textContent = VERSAO;
new ResizeObserver(() => { desenhar(); if ($('dMenu').open) amostra(); }).observe($('mesa'));

/* ---------- Janela das mesas: equipas, convites e ligações ---------- */
let jogadores = [], par = 2, ecra = '', convite = null, resposta = null, anfitriao = null, desligaCam = null, msgRede = '', lado = 'environment', contada = 0, cancela = null, vigia = null;
let sv = null, svPapel = '', svEstado = '', codigoMesa = '', mesas = [], camaraPedida = false;
const pedidos = new Map(), NA_MESA = ['mesa', 'qr', 'camara', 'colar'];
const LUGAR = () => `${location.origin}${location.pathname}#m=`;
const meuId = ler('id', null) || (() => { const i = Math.random().toString(36).slice(2, 12); gravar('id', i); return i; })();
const meuNome = d => def.nome || d;
const vaga = j => j.tipo === 'ia' || j.fora;
const jaJogo = () => S.fase !== 'menu';
const ias = usados => IAS.filter(n => !usados.includes(n)).map(nome => ({ tipo: 'ia', nome }));
const ERROS = { codigo: 'Esse código não é da Sueca.', trocado: 'Esse código é do outro passo. Confirma qual deves ler.', versao: 'Os aparelhos têm versões diferentes da Sueca. Atualizem os dois.', usado: 'Essa resposta é de um convite antigo. O teu amigo tem de ler o código que está agora aqui.' };
const erroDe = e => ERROS[e?.message] || (e?.name === 'NotAllowedError' ? 'Sem acesso à câmara. Autoriza-a nas definições do aparelho ou cola o código.' : e?.name === 'NotFoundError' ? 'Este aparelho não tem câmara. Cola o código.' : 'Não consegui. Tenta outra vez.');

const BT = (a, t, cls = 'pri') => `<button class="${cls}" data-a="${a}">${t}</button>`;
const lista = ns => `<ul class="lugs">${[0, 1, 2, 3].map(i => ns[i] ? `<li>${esc(ns[i])}</li>` : '<li class="vazio">Livre</li>').join('')}</ul>`;
const equipas = (a, b, ta, tb) => `<div class="eqs"><div><small>${ta}</small>${a.map(n => `<span>${esc(n)}</span>`).join('')}</div><div><small>${tb}</small>${b.map(n => `<span>${esc(n)}</span>`).join('')}</div></div>`;
const comIA = j => (j.tipo === 'eu' ? 'Tu' : j.nome) + (vaga(j) ? ' (ia)' : '');
const campoNome = () => `<label class="campo">O teu nome<input id="iNome" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="done" value="${esc(def.nome)}"></label>`;
const MSG = () => `<p class="msg" role="status">${esc(msgRede)}</p>`;
const lotacao = () => { const ns = (jaJogo() ? lug : jogadores).filter(j => jaJogo() || !vaga(j)); return { ns, cheia: jaJogo() ? !lug.some(vaga) : ns.length > 3 }; };
const mesasLivres = () => mesas.length ? mesas.map(m => `<button class="livre" data-mesa="${esc(m.id)}"><span>Mesa de ${esc(m.nome)}<small>${m.livres === 1 ? '1 lugar livre' : `${m.livres} lugares livres`}</small></span><b>Entrar</b></button>`).join('')
  : svEstado === 'sem' ? '<p>Sem acesso à lista de mesas. Podes entrar por código QR, que funciona sem internet.</p>'
    : `<p>${svEstado === 'ligado' ? 'Ainda não há mesas abertas na tua rede. Aparecem aqui assim que alguém criar uma.' : 'À procura de mesas…'}</p>`;
const ECRAS = {
  entrada: () => `<h2>Jogar por Wi-Fi</h2><p>Liguem todos os aparelhos à mesma rede Wi-Fi.</p><p><b>Não há rede?</b> Um de vocês liga o hotspot do telemóvel (no iPhone: Definições &gt; Hotspot Pessoal) e os outros entram nessa rede.</p>${campoNome()}${MSG()}${BT('criar', 'Criar mesa')}${BT('entrar', 'Entrar numa mesa', 'seg2')}${BT('inicio', 'Voltar', 'lig')}`,
  mesa: () => {
    const { ns, cheia } = lotacao(), meio = cheia ? '<p>Estão todos. Podem começar.</p>' : svEstado !== 'ligado' || !codigoMesa ? '<p role="status">A abrir a mesa…</p>'
      : `<p>Os teus amigos tocam em <b>Jogar por Wi-Fi</b>, <b>Entrar numa mesa</b> e escolhem a tua.</p><div class="codm"><span>Se não a virem na lista, entram com este código</span><b>${esc(codigoMesa)}</b></div>`;
    return `<h2>${jaJogo() ? 'Convidar jogador' : 'A tua mesa'}</h2>${lista(ns.map(comIA))}${MSG()}${meio}${BT('avancar', jaJogo() ? 'Voltar ao jogo' : cheia ? 'Escolher equipas' : 'Avançar para o jogo')}${!jaJogo() && !cheia ? '<p class="cred">Os lugares livres ficam para a ia.</p>' : ''}${cheia ? '' : BT('porQR', 'Convidar por código QR', 'lig')}${jaJogo() ? '' : BT('inicio', 'Fechar a mesa', 'lig')}`;
  },
  // Sem internet, ou se a pessoa preferir: convite e resposta por QR
  qr: () => {
    const { ns, cheia } = lotacao();
    const meio = cheia ? '<p>Estão todos. Podem começar.</p>' : !convite ? '<p>A preparar o convite…</p>' : convite.aceite ? '<p role="status">A ligar…</p>'
      : `<p><b>1.</b> O teu amigo aponta a câmara do telemóvel a este código.</p><div class="qr">${Rede.qr(LUGAR() + convite.codigo)}</div><p><b>2.</b> Depois lê aqui o código que aparecer no aparelho dele.</p>`;
    const le = convite && !convite.aceite && !cheia;
    return `<h2>${jaJogo() ? 'Convidar jogador' : 'A tua mesa'}</h2>${lista(ns.map(comIA))}${svEstado === 'sem' && !cheia ? '<p>Sem acesso à lista de mesas. Convida por código QR, que funciona sem internet.</p>' : ''}${MSG()}${meio}<div class="${le ? 'par2 fixo' : ''}">${le ? BT('lerR', 'Ler a resposta') : ''}${BT('avancar', jaJogo() ? 'Voltar ao jogo' : cheia ? 'Escolher equipas' : 'Avançar para o jogo', le ? 'seg2' : 'pri')}</div>${!jaJogo() && !cheia ? '<p class="cred">Os lugares livres ficam para a ia.</p>' : ''}${le ? `<div class="par2">${BT('enviar', 'Enviar convite', 'lig')}${BT('colar', 'Colar resposta', 'lig')}</div>` : ''}${svEstado === 'ligado' && !cheia ? BT('semQR', 'Voltar à mesa', 'lig') : ''}${jaJogo() ? '' : BT('inicio', 'Fechar a mesa', 'lig')}`;
  },
  mesas: () => `<h2>Entrar numa mesa</h2><div id="livres" role="status">${mesasLivres()}</div>${MSG()}<form class="porCod" id="fCod"><label class="campo">Código da mesa<input id="iCodM" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" enterkeyhint="go" placeholder="4 algarismos"></label>${BT('porCodigo', 'Entrar', 'seg2')}</form>${BT('lerQR', 'Ler código QR', 'lig')}${BT('atras', 'Voltar', 'lig')}`,
  aLigar: () => `<h2>${resposta.mesa ? `Mesa de ${esc(resposta.mesa)}` : 'Entrar numa mesa'}</h2><p role="status">A entrar…</p>${BT('desistir', 'Cancelar', 'lig')}`,
  falhou: () => `<h2>Não consegui ligar</h2><p>Confirma que os dois aparelhos estão na mesma rede Wi-Fi ou no mesmo hotspot.</p><p>Ao tentar outra vez, o aparelho pode pedir acesso à câmara. Ajuda-o a encontrar o outro na rede; nenhuma imagem é usada.</p>${BT('outraVez', 'Tentar outra vez')}${BT('lerQR', 'Ler código QR', 'seg2')}${BT('desistir', 'Voltar às mesas', 'lig')}`,
  equipas: () => {
    const o = [1, 2, 3].filter(i => i !== par);
    return `<h2>Equipas</h2><p>Escolhe o teu parceiro ou sorteia.</p><div class="esc" role="group" aria-label="Parceiro">${[1, 2, 3].map(i => `<button data-par="${i}" aria-pressed="${i === par}">${esc(comIA(jogadores[i]))}</button>`).join('')}</div>${BT('sortear', 'Sortear equipas', 'seg2')}${equipas(['Tu', comIA(jogadores[par])], o.map(i => comIA(jogadores[i])), 'Nós', 'Eles')}${BT('comecar', 'Começar a partida')}${cancela ? BT('cancelar', 'Voltar', 'lig') : ''}`;
  },
  camara: () => `<h2>${modo === 'host' ? 'Ler a resposta' : 'Entrar numa mesa'}</h2><p>${modo === 'host' ? 'Aponta ao código que está no aparelho do teu amigo.' : 'Aponta ao código que está no aparelho de quem criou a mesa.'}</p><div class="cam"><video id="vid" playsinline muted autoplay></video></div>${MSG()}${BT('virar', 'Trocar de câmara', 'seg2')}${BT('colar', 'Colar o código', 'lig')}${BT('atras', 'Voltar', 'lig')}`,
  colar: () => `<h2>Colar o código</h2><label class="campo">${modo === 'host' ? 'Resposta que o teu amigo te enviou' : 'Convite que recebeste'}<textarea id="iCod" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label>${MSG()}${BT('usar', 'Continuar')}${BT('atras', 'Voltar', 'lig')}`,
  convite: () => `<h2>Mesa de ${esc(resposta.mesa)}</h2><p>Confirma que estás na mesma rede Wi-Fi ou no mesmo hotspot.</p>${campoNome()}${MSG()}${BT('aceitar', 'Entrar')}${BT('inicio', 'Voltar', 'lig')}`,
  resposta: () => `<h2>Quase lá</h2>${!resposta.codigo ? '<p>A preparar a resposta…</p>' : `<p>Mostra este código a ${esc(resposta.mesa)}, que o lê em <b>Ler a resposta</b>. Mantém este ecrã aberto.</p><div class="qr">${Rede.qr(resposta.codigo)}</div>${MSG()}${BT('copiar', 'Enviar resposta em texto', 'seg2')}`}${BT('inicio', 'Cancelar', 'lig')}`,
  sala: () => {
    const s = resposta.sala, eq = s.etapa === 'equipas' && s.eu != null, meu = eq && (s.eu === 0 || s.eu === s.par) ? [0, s.par] : [1, 2, 3].filter(i => i !== s.par), eles = [0, 1, 2, 3].filter(i => !meu.includes(i));
    const n = i => i === s.eu ? 'Tu' : s.jog[i];
    return `<h2>Mesa de ${esc(s.dono)}</h2>${eq ? equipas(meu.map(n), eles.map(n), 'Nós', 'Eles') : lista(s.jog.map((x, i) => i === s.eu ? 'Tu' : x))}<p role="status">${esc(eq ? `${s.dono} está a formar as equipas.` : `Estás na mesa. ${s.dono} avança quando quiser.`)}</p>${BT('inicio', 'Sair da mesa', 'lig')}`;
  },
  perdida: () => `<h2>Ligação perdida</h2><p>${esc(msgRede)}</p>${BT('entrar', 'Entrar outra vez')}${BT('inicio', 'Voltar ao início', 'lig')}`
};
function ver(e, msg = '') {
  if (e !== 'camara') { desligaCam?.(); desligaCam = null; }
  if ($('iNome')) guardarNome();
  ecra = e; msgRede = msg; $('rede').innerHTML = ECRAS[e]();
  if (!$('dRede').open) $('dRede').showModal();
  $('dRede').scrollTop = 0;
  if (modo === 'host' && !jaJogo()) difundirSala();
  anunciar();
}
function dizer(t) { msgRede = t; const m = $('rede').querySelector('.msg'); if (m) m.textContent = t; }
function fecharRede() { desligaCam?.(); desligaCam = null; if ($('iNome')) guardarNome(); ecra = ''; if ($('dRede').open) $('dRede').close(); anunciar(); }
function guardarNome() { def.nome = $('iNome').value.trim().slice(0, 14); gravar('def', def); }
const largarConvite = () => { convite?.fechar(); convite = null; };

/* Serviço das mesas: só está ligado enquanto a mesa aceita gente ou enquanto alguém procura uma */
function anunciar() {
  const papel = modo === 'host' && NA_MESA.includes(ecra) && !lotacao().cheia ? 'mesa' : modo === 'cliente' && ['mesas', 'aLigar', 'falhou'].includes(ecra) ? 'ver' : '';
  if (papel !== svPapel) {
    sv?.fechar(); sv = null; svPapel = papel; svEstado = ''; mesas = [];
    for (const c of pedidos.values()) if (!c.feito) c.fechar();
    pedidos.clear();
    if (papel) sv = Rede.servico({ aoLigar: s => { svEstado = 'ligado'; dito = ''; apresentar(s); refrescar(); }, aoFalhar: () => { svEstado = 'sem'; mesas = []; refrescar(); }, aoReceber: doServico });
  } else if (papel === 'mesa' && svEstado === 'ligado') apresentar(sv);
}
let dito = '';
function apresentar(s) {
  if (svPapel === 'ver') return s.enviar({ t: 'ver' });
  const livres = jaJogo() ? lug.filter(vaga).length : 4 - jogadores.length, k = livres + meuNome('Anfitrião');
  if (k !== dito && s.enviar({ t: 'abrir', nome: meuNome('Anfitrião'), codigo: codigoMesa, livres })) dito = k;
}
function refrescar() {
  if (ecra === 'mesas') $('livres').innerHTML = mesasLivres();
  else if (ecra === 'mesa') { if (svEstado === 'sem') porQR(); else ver('mesa', msgRede); }
  else if (ecra === 'qr') ver('qr', msgRede);
  else if (ecra === 'aLigar' && svEstado === 'sem' && !resposta?.codigo && !anfitriao) falhou(resposta);
}
async function doServico(m) {
  if (m.t === 'mesas') { mesas = m.mesas; if (ecra === 'mesas') refrescar(); }
  else if (m.t === 'aberta') { const novo = codigoMesa !== m.codigo; codigoMesa = m.codigo; if (novo && ecra === 'mesa') ver('mesa', msgRede); }
  else if (m.t === 'pede') {
    const s = sv; let c; try { c = await Rede.convidar(meuNome('Anfitrião')); } catch { return; }
    if (sv !== s) return c.fechar();
    pedidos.get(m.de)?.fechar(); pedidos.set(m.de, c);
    const t = setTimeout(() => { c.fechar(); if (pedidos.get(m.de) === c) pedidos.delete(m.de); }, 25000);
    c.ligado.then(l => { clearTimeout(t); c.feito = true; if (pedidos.get(m.de) === c) pedidos.delete(m.de); receber(l); });
    s.enviar({ t: 'convite', para: m.de, convite: c.codigo });
  } else if (m.t === 'resposta') pedidos.get(m.de)?.aceitar(m.resposta).catch(() => {});
  else if (m.t === 'naoha') { if (ecra === 'aLigar' && !resposta?.codigo) { const cod = resposta.alvo.codigo; resposta = null; ver('mesas', cod ? 'Não há nenhuma mesa aberta com esse código.' : 'Essa mesa já não está aberta.'); } }
  else if (m.t === 'convite') { const r = resposta; if (ecra === 'aLigar' && r?.alvo && !r.convite) { r.convite = m.convite; r.mesa = m.nome; ver('aLigar'); entrarNaMesa(); } }
}

/* Ecrã inicial */
function inicio() {
  corrida++; largarConvite(); cancela = null;
  for (const j of new Set([...lug, ...jogadores])) { j.liga?.enviar({ t: 'adeus' }); j.liga?.fechar(); }
  if (anfitriao) { anfitriao.enviar({ t: 'adeus' }); anfitriao.fechar(); anfitriao = null; }
  largarResposta();
  modo = 'offline'; lug = []; jogadores = []; S = { fase: 'menu', jogos: [0, 0] }; dica = -1;
  fecharRede(); if ($('dFim').open) $('dFim').close();
  avisar(''); acordado(false); textoInicio(); desenhar();
}
const guardado = () => { const g = ler('jogo', null); return g?.maos && g.jogos && !g.fechada ? g : null; };
function textoInicio() { const g = guardado(); $('offTxt').textContent = g ? `Continuar a partida (${g.jogos[0]} a ${g.jogos[1]})` : 'Com jogadores ia'; }
const lugaresOffline = g => (g?.nomes || ['Tu', 'Zé', 'Amélia', 'Toino']).map((nome, i) => ({ tipo: i ? 'ia' : 'eu', nome }));
function retomar(g) {
  modo = 'offline'; lug = lugaresOffline(g); S = { ...g, nomes: lug.map(j => j.nome) };
  if (S.fase === 'fim') mostrarFim(); else correr();
}
$('bOff').onclick = () => {
  const g = guardado(); if (g) return retomar(g);
  modo = 'offline'; jogadores = lugaresOffline(); par = 2; cancela = inicio; ver('equipas');
};
$('bWifi').onclick = () => { cancela = null; ver('entrada', Rede.existe ? '' : 'Este navegador não permite ligar aparelhos entre si.'); };

/* Equipas. Durante uma partida, "Voltar" regressa a ela sem mudar nada. */
function trocarEquipas(podeVoltar) {
  jogadores = lug.slice(); par = 2; cancela = podeVoltar ? () => { fecharRede(); if (S.fase === 'fim' && !S.fechada) mostrarFim(); } : null; ver('equipas');
}
function comecar() {
  const [a, b] = [1, 2, 3].filter(i => i !== par);
  lug = [jogadores[0], jogadores[a], jogadores[par], jogadores[b]]; jogadores = []; cancela = null;
  fecharRede(); if ($('dFim').open) $('dFim').close(); novaPartida();
}

/* Quem cria a mesa */
function criarMesa() {
  modo = 'host'; codigoMesa = ''; jogadores = [{ tipo: 'eu', nome: meuNome('Anfitrião') }]; acordado(true); abrirMesa();
}
function abrirMesa(msg = '') { ver('mesa', msg); if (svEstado === 'sem' && !lotacao().cheia) porQR(); }
function porQR() { if (convite) ver('qr'); else novoConvite(); }
async function novoConvite(msg = '') {
  largarConvite(); clearTimeout(vigia);
  ver('qr', msg); if (lotacao().cheia) return;
  // Com a câmara autorizada, o iPhone inclui o seu endereço na rede no convite, o que torna a ligação mais segura de acertar
  let s; if (!camaraPedida) { camaraPedida = true; try { s = await Rede.camara('environment'); } catch {} }
  let c; try { if (modo === 'host' && !convite) c = await Rede.convidar(meuNome('Anfitrião')); } catch { return dizer('Não consegui preparar o convite. Fecha a mesa e tenta outra vez.'); } finally { Rede.parar(s); }
  if (!c) return;
  if (modo !== 'host' || !NA_MESA.includes(ecra) || convite) return c.fechar();
  convite = c; if (ecra === 'qr') ver('qr', msg);
  c.ligado.then(l => { clearTimeout(vigia); if (convite === c) convite = null; receber(l); });
}
async function aceitarResposta(cod) {
  const c = convite; if (!c) return;
  await c.aceitar(cod);
  c.aceite = true; ver('qr'); clearTimeout(vigia);
  vigia = setTimeout(() => { if (convite === c) novoConvite('Não consegui ligar. Confirmem que estão os dois na mesma rede e tentem outra vez.'); }, 20000);
}
function receber(l) {
  let j = null;
  l.aoReceber = m => {
    if (m.t === 'ola' && !j) {
      const nome = String(m.nome || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Jogador ' + ((jaJogo() ? lug : jogadores).filter(x => x.tipo === 'rede').length + 2), id = String(m.id);
      j = sentar(nome, id, l);
      if (!j) { l.enviar({ t: 'cheia' }); l.fechar(); return; }
      return;
    }
    if (!j || j.liga !== l) return;
    if (j.fora && m.t !== 'adeus') voltou(j);
    if (m.t === 'joga') jogou(j, m); else if (m.t === 'adeus') { saiu(j); l.fechar(); }
  };
  l.aoFechar = () => j && j.liga === l && saiu(j);
  l.aoSilencio = t => { if (t >= 12500 && j && j.liga === l && !j.fora && jaJogo()) saiu(j); };
}
function sentar(nome, id, liga) {
  const todos = jaJogo() ? lug : jogadores;
  let j = todos.find(x => x.id === id);
  if (j) { if (j.liga !== liga) j.liga?.fechar(); Object.assign(j, { liga, nome }); }
  else {
    j = { tipo: 'rede', nome, id, liga };
    if (!jaJogo()) { if (jogadores.length > 3) return null; jogadores.push(j); }
    else { const p = lug.findIndex(vaga); if (p < 0) return null; lug[p].liga?.fechar(); lug[p] = j; }
  }
  if (jaJogo()) { voltou(j); if (NA_MESA.includes(ecra)) fecharRede(); avisar(`${nome} entrou na mesa`, 2500); }
  else if (NA_MESA.includes(ecra)) { if (!convite || lotacao().cheia) { largarConvite(); abrirMesa(); } else if (ecra === 'mesa' || ecra === 'qr') ver(ecra); else { difundirSala(); anunciar(); } }
  return j;
}
function mudou() { S.nomes = ['Tu', ...lug.slice(1).map(nomeDe)]; guardar(); desenhar(); if (S.fase === 'mao') correr(); }
function voltou(j) { j.fora = false; if (jaJogo() && lug.includes(j)) mudou(); else if (ecra === 'equipas') ver('equipas'); }
function saiu(j) {
  if (jaJogo() && lug.includes(j)) { if (j.fora) return; j.fora = true; mudou(); avisar(`${j.nome} saiu. Joga a ia no seu lugar`, 3000); if (ecra === 'equipas') ver('equipas'); return; }
  const i = jogadores.indexOf(j); if (i < 0) return;
  if (ecra === 'equipas') { jogadores[i] = ias(jogadores.map(x => x.nome))[0]; ver('equipas'); }
  else { jogadores.splice(i, 1); if (ecra === 'mesa' || ecra === 'qr') abrirMesa(); else { difundirSala(); anunciar(); } }
}
function jogou(j, m) {
  const p = lug.indexOf(j);
  if (S.fase !== 'mao' || S.vaza.length === 4 || S.vez !== p || m.n !== S.vazas.length || !Motor.jogar(S, m.c)) return j.liga.enviar(vista(p));
  som(); guardar(); correr();
}
// O que o lugar q pode ver, rodado para ele ficar no lugar 0. As cartas dos outros vão só em número.
function vista(q) {
  const r = p => (p - q + 4) % 4, t2 = a => q % 2 ? [a[1], a[0]] : a, v = vz => vz.map(j => ({ p: r(j.p), c: j.c })), roda = a => a.map((_, i) => a[(i + q) % 4]);
  const nomes = roda(lug.map(nomeDe)); nomes[0] = 'Tu';
  return { t: 'jogo', id: S.id, fase: S.fase, jogos: t2(S.jogos), pontos: t2(S.pontos), nVazas: t2(S.nVazas), dador: r(S.dador), vez: r(S.vez), trunfo: S.trunfo, cartaTrunfo: S.cartaTrunfo,
    vazas: S.vazas.map(v), vaza: v(S.vaza), mao: S.maos[q], n: roda(S.maos.map(m => m.length)), nomes, dono: lug[0].nome, acabou: S.acabou,
    res: S.res && { ...S.res, equipa: S.res.equipa < 0 ? -1 : S.res.equipa ^ (q & 1) } };
}
function difundir() { lug.forEach((j, p) => { if (j.tipo === 'rede' && !j.fora) j.liga.enviar(vista(p)); }); }
function difundirSala() {
  const jog = jogadores.map(j => j.nome + (vaga(j) ? ' (ia)' : ''));
  jogadores.forEach((j, eu) => j.liga?.enviar({ t: 'sala', dono: jogadores[0].nome, jog, eu, par, etapa: ecra === 'equipas' ? 'equipas' : 'mesa' }));
}

/* Quem entra na mesa */
function lerConvite(cod) { const mesa = Rede.espreitar(cod); largarResposta(); resposta = { mesa, convite: cod }; }
async function entrarNaMesa() {
  modo = 'cliente'; const r = resposta; acordado(true); if (!r.alvo) ver('resposta');
  try {
    const x = await Rede.responder(r.convite, r.alvo ? '' : meuNome('Jogador'));
    if (resposta !== r) return x.fechar();
    Object.assign(r, { codigo: x.codigo, fechar: x.fechar });
    if (!r.alvo) ver('resposta'); else if (!sv?.enviar({ t: 'resposta', resposta: x.codigo })) return falhou(r);
    const l = await x.ligado; if (resposta !== r) return l.fechar();
    clearTimeout(r.prazo); r.fechar = null; anfitriao = l; l.enviar({ t: 'ola', id: meuId, nome: def.nome });
    l.aoReceber = m => { if (anfitriao === l) ouvir(m); };
    l.aoFechar = () => { if (anfitriao === l) perdeu('Deixei de conseguir falar com a mesa. Para voltares ao teu lugar, pede a quem a criou que toque em Convidar jogador, no menu.'); };
    l.aoSilencio = t => { if (anfitriao !== l) return; if (t >= 60000) { l.fechar(); l.aoFechar(); } else if (t >= 7500) avisar('À espera da mesa…', 4000); };
  } catch (e) { if (resposta === r) { clearTimeout(r.prazo); ver('entrada', erroDe(e)); } }
}
// Pela lista (alvo.mesa) ou pelo código (alvo.codigo). À segunda tentativa pede a câmara, que dá ao iPhone o endereço certo na rede
async function entrarPor(alvo, mesa, comCamara) {
  largarResposta(); const r = resposta = { alvo, mesa }; ver('aLigar');
  let s; if (comCamara) try { s = await Rede.camara('environment'); } catch {}
  if (resposta === r) { r.prazo = setTimeout(() => falhou(r), 15000); if (!sv?.enviar({ t: 'entrar', ...alvo })) falhou(r); }
  if (s) setTimeout(() => Rede.parar(s), 5000);
}
function largarResposta() { clearTimeout(resposta?.prazo); resposta?.fechar?.(); resposta = null; }
function falhou(r) {
  if (!r || resposta !== r || anfitriao) return;
  largarResposta(); resposta = { alvo: r.alvo, mesa: r.mesa }; ver('falhou');
}
function perdeu(porque) {
  corrida++; anfitriao = null; resposta = null; S = { fase: 'menu', jogos: [0, 0] };
  document.querySelectorAll('dialog[open]').forEach(d => d.close()); avisar(''); desenhar(); ver('perdida', porque);
}
function ouvir(m) {
  if (m.t === 'adeus') { const l = anfitriao; perdeu('Quem criou a mesa fechou-a.'); l.fechar(); }
  else if (m.t === 'cheia') { const l = anfitriao; perdeu('A mesa já está cheia.'); l.fechar(); }
  else if (m.t === 'sala') { if ($('dFim').open) $('dFim').close(); resposta.sala = m; ver('sala'); }
  else if (m.t === 'jogo') aplicar(m);
}
/* Recebe o estado visível. As cartas escondidas dos outros são sorteadas só para haver versos na mesa:
   quando alguém joga uma carta, ela troca de lugar com um verso da mão dessa pessoa. */
function aplicar(m) {
  const { mao, n, t, ...v } = m, antes = S, outra = antes.id !== v.id, saidas = [...v.vazas, v.vaza].flat();
  let maos = null;
  if (!outra && antes.maos) {
    maos = antes.maos.map(x => x.slice());
    for (const { p, c } of saidas) {
      const q = maos.findIndex(x => x.includes(c)); if (q < 0) continue;
      if (q !== p && p && q) {
        const x = maos[p].find(k => k !== v.cartaTrunfo) ?? maos[p][0];
        maos[q][maos[q].indexOf(c)] = x; maos[p][maos[p].indexOf(x)] = c;
        const a = EL[c], b = EL[x], [ta, tb] = [a.style.transform, b.style.transform];
        for (const [d, k] of [[a, tb], [b, ta]]) { d.style.transition = 'none'; d.style.transform = k; }
        void a.offsetWidth; a.style.transition = b.style.transition = '';
      }
      maos.forEach(k => { const i = k.indexOf(c); if (i >= 0) k.splice(i, 1); });
    }
    maos[0] = mao;
    if (maos.some((x, p) => x.length !== n[p])) maos = null;
  }
  if (!maos) {
    const vistas = new Set([...mao, ...saidas.map(j => j.c)]), poe = !vistas.has(v.cartaTrunfo) && v.dador; if (poe) vistas.add(v.cartaTrunfo);
    const resto = [...Array(40).keys()].filter(c => !vistas.has(c)).sort(() => Math.random() - .5);
    maos = n.map((k, p) => !p ? mao : p === poe ? [v.cartaTrunfo, ...resto.splice(0, k - 1)] : resto.splice(0, k));
  }
  S = { ...v, maos, fechada: !outra && antes.fechada }; dica = -1; resposta.sala = null;
  if (ecra) fecharRede();
  if (S.fase !== 'fim' && $('dFim').open) $('dFim').close();
  if (outra && S.fase === 'mao' && !saidas.length) return distribuir();
  if (S.vaza.length && S.vaza.length !== antes.vaza?.length) som();
  if (S.fase === 'fim') { corrida++; if (contada !== S.id) { contada = S.id; contar(); } if (S.fechada) { desenhar(); avisoBase(); } else mostrarFim(); } else correr();
}

/* Botões da janela */
const partilhar = async (dados, texto) => {
  try { if (navigator.share) return await navigator.share(dados); await navigator.clipboard.writeText(texto); dizer('Copiado. Cola-o numa mensagem.'); }
  catch (e) { if (e?.name !== 'AbortError') dizer('Não consegui partilhar neste aparelho.'); }
};
async function abrirCamara() {
  ver('camara'); const v = $('vid'); let ultimo = '';
  try {
    const pára = await Rede.ler(v, lado, cod => {
      if (cod === ultimo) return false; ultimo = cod;
      try { if (modo === 'host') { usarCodigo(cod); return true; } lerConvite(cod); setTimeout(entrarNaMesa); return true; } catch (e) { dizer(erroDe(e)); return false; }
    });
    if ($('vid') !== v) pára(); else desligaCam = pára;
  } catch (e) { if ($('vid') === v) dizer(erroDe(e)); }
}
async function usarCodigo(cod) {
  try { if (modo === 'host') await aceitarResposta(cod); else { lerConvite(cod); await entrarNaMesa(); } }
  catch (e) { if (modo === 'host') ver('qr', erroDe(e)); else dizer(erroDe(e)); }
}
const ACOES = {
  inicio, comecar, criar: criarMesa, lerR: abrirCamara, colar: () => ver('colar'),
  entrar() { modo = 'cliente'; largarResposta(); ver('mesas'); },
  lerQR() { largarResposta(); abrirCamara(); }, porQR, semQR: () => abrirMesa(), desistir: () => ACOES.entrar(),
  outraVez: () => entrarPor(resposta.alvo, resposta.mesa, true),
  porCodigo() { const codigo = $('iCodM').value.trim(); if (!/^\d{4}$/.test(codigo)) return dizer('O código da mesa tem 4 algarismos.'); if (svEstado !== 'ligado') return dizer('Sem acesso à lista de mesas. Usa o código QR.'); entrarPor({ codigo }, ''); },
  cancelar: () => cancela(),
  sortear() {
    const [a, ...r] = jogadores; for (let i = 2; i; i--) { const k = Math.random() * (i + 1) | 0; [r[i], r[k]] = [r[k], r[i]]; }
    jogadores = [a, ...r]; par = 1 + (Math.random() * 3 | 0); ver('equipas');
  },
  avancar() {
    largarConvite(); clearTimeout(vigia);
    if (jaJogo()) return fecharRede();
    const f = ias(jogadores.map(j => j.nome)); while (jogadores.length < 4) jogadores.push(f.shift());
    par = 2; cancela = () => { jogadores = jogadores.filter(j => j.tipo !== 'ia'); abrirMesa(); }; ver('equipas');
  },
  virar() { desligaCam?.(); desligaCam = null; lado = lado === 'user' ? 'environment' : 'user'; abrirCamara(); },
  atras() { if (modo === 'host') porQR(); else if (ecra === 'mesas') inicioRede(); else ACOES.entrar(); },
  usar: () => usarCodigo($('iCod').value), aceitar: entrarNaMesa,
  enviar: () => partilhar({ title: 'Sueca', text: 'Entra na minha mesa da Sueca', url: LUGAR() + convite.codigo }, LUGAR() + convite.codigo),
  copiar: () => partilhar({ text: resposta.codigo }, resposta.codigo)
};
function inicioRede() { modo = 'offline'; largarResposta(); ver('entrada'); }
$('rede').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if ($('iNome')) guardarNome();
  if (b.dataset.mesa) { const m = mesas.find(x => x.id === b.dataset.mesa); return m && entrarPor({ mesa: m.id }, m.nome); }
  if (b.dataset.par) { par = +b.dataset.par; return ver('equipas'); }
  if (!Rede.existe && ['criar', 'entrar', 'aceitar'].includes(b.dataset.a)) return dizer('Este navegador não permite ligar aparelhos entre si.');
  ACOES[b.dataset.a]();
};
$('rede').addEventListener('submit', e => { e.preventDefault(); });
$('dRede').addEventListener('cancel', e => e.preventDefault());

/* Ecrã sempre ligado durante o jogo por Wi-Fi: se o aparelho adormecer, a ligação cai */
let luz = null, querLuz = false;
async function acordado(sim) {
  querLuz = sim;
  try { if (!sim) { await luz?.release(); luz = null; } else if (!document.hidden) luz = await navigator.wakeLock?.request('screen'); } catch {}
}
document.addEventListener('visibilitychange', () => { if (querLuz && !document.hidden) acordado(true); });

/* ---------- Arranque: mostra o ecrã inicial, ou o convite se a app foi aberta por um ---------- */
function porEndereco() {
  const m = location.hash.match(/^#m=(.+)/); if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (modo !== 'offline' && ecra !== 'mesas') return;
  if (jaJogo()) inicio();
  try { lerConvite(m[1]); ver('convite'); } catch (e) { ver('entrada', erroDe(e)); }
}
function arrancar(d) {
  pintar(); textoInicio(); desenhar();
  if (d?.jogo?.maos) retomar(d.jogo);
  porEndereco();
}
addEventListener('hashchange', porEndereco);
const quente = window.claude?.hot;
quente?.snapshot?.(() => ({ jogo: S.fase === 'menu' || modo !== 'offline' ? null : S }));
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
