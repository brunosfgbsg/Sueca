/* Motor da Sueca: regras + jogadores virtuais. Não toca no ecrã, por isso pode ser testado em Node.
   Cartas: 0..39. naipe = c/10|0 (0 espadas, 1 copas, 2 paus, 3 ouros); força = c%10, por ordem 2 3 4 5 6 D V R 7 A.
   Jogadores: 0 = tu, 1 = à tua direita, 2 = parceiro, 3 = à esquerda (joga-se para a direita). Equipa = jogador % 2. */
const Motor = (() => {
  const PONTOS = [0, 0, 0, 0, 0, 2, 3, 4, 10, 11];
  const naipe = c => (c / 10) | 0, forca = c => c % 10, pts = c => PONTOS[c % 10];

  function baralhar(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function novaMao(dador) {
    const b = baralhar([...Array(40).keys()]);
    const maos = [0, 1, 2, 3].map(p => b.slice(p * 10, p * 10 + 10));
    const cartaTrunfo = maos[dador][0];
    return { dador, maos, cartaTrunfo, trunfo: naipe(cartaTrunfo), vazas: [], vaza: [], vez: (dador + 1) % 4, pontos: [0, 0], nVazas: [0, 0] };
  }
  // b bate a? (a é a carta que está a ganhar)
  const bate = (b, a, tr) => naipe(b) === naipe(a) ? b > a : naipe(b) === tr;
  function vencedor(vaza, tr) {
    let w = vaza[0];
    for (let i = 1; i < vaza.length; i++) if (bate(vaza[i].c, w.c, tr)) w = vaza[i];
    return w;
  }
  function legais(mao, vaza) {
    if (!vaza.length) return mao;
    const s = naipe(vaza[0].c), m = mao.filter(c => naipe(c) === s);
    return m.length ? m : mao;
  }
  function jogar(e, c) {
    const m = e.maos[e.vez], i = m.indexOf(c);
    if (i < 0 || !legais(m, e.vaza).includes(c)) return false;
    m.splice(i, 1); e.vaza.push({ p: e.vez, c }); e.vez = (e.vez + 1) % 4;
    return true;
  }
  function fecharVaza(e) {
    const w = vencedor(e.vaza, e.trunfo), t = w.p & 1;
    for (const j of e.vaza) e.pontos[t] += pts(j.c);
    e.nVazas[t]++; e.vazas.push(e.vaza); e.vaza = []; e.vez = w.p;
    return w.p;
  }
  // Quantos jogos vale a mão para cada equipa
  function resultado(pontos, nVazas) {
    if (pontos[0] === 60) return { equipa: -1, jogos: 0, nome: 'Empate' };
    const t = pontos[0] > 60 ? 0 : 1;
    if (nVazas[t] === 10) return { equipa: t, jogos: 4, nome: 'Bandeira' };
    if (pontos[t] >= 91) return { equipa: t, jogos: 2, nome: 'Capote' };
    return { equipa: t, jogos: 1, nome: 'Vitória' };
  }

  /* Regra rápida: valor esperado aproximado de cada carta. "ruido" torna o jogador mais distraído. */
  function heuristica(mao, vaza, tr, p, ruido) {
    const L = legais(mao, vaza);
    if (L.length === 1) return L[0];
    let melhor = L[0], max = -1e9, w = null, pote = 0;
    if (vaza.length) { w = vencedor(vaza, tr); for (const j of vaza) pote += pts(j.c); }
    const ultimo = vaza.length === 3, parceiro = w && ((w.p ^ p) & 1) === 0;
    for (const c of L) {
      const f = forca(c), v = pts(c), t = naipe(c) === tr;
      let s;
      if (!w) s = t ? -7 - f : f === 9 ? 14 : f === 8 ? -12 : 4 - v * 1.5 - f * .2;
      else if (parceiro) {
        const q = ultimo ? 1 : (naipe(w.c) === tr || forca(w.c) === 9) ? .8 : .42;
        s = v * (2 * q - 1) - f * .1 - (t ? 6 + f * .4 : 0);
      } else if (bate(c, w.c, tr)) {
        const q = ultimo ? 1 : t && naipe(vaza[0].c) !== tr ? .85 : f === 9 ? .8 : .35;
        s = q * (pote + v) - (1 - q) * v - (t ? 3 + f * .3 : 0);
      } else s = -v - f * .1 - (t ? 3 : 0);
      s += Math.random() * ruido;
      if (s > max) { max = s; melhor = c; }
    }
    return melhor;
  }

  /* O que o jogador p pode saber: a sua mão, o que já saiu, quem falhou naipes e a carta de trunfo. */
  function conhecimento(e, p) {
    const vistas = new Set(e.maos[p]), falhas = [0, 1, 2, 3].map(() => [false, false, false, false]);
    for (const vz of [...e.vazas, e.vaza]) vz.forEach((j, i) => {
      vistas.add(j.c);
      if (i && naipe(j.c) !== naipe(vz[0].c)) falhas[j.p][naipe(vz[0].c)] = true;
    });
    const n = e.maos.map(m => m.length), fixa = vistas.has(e.cartaTrunfo) ? -1 : e.cartaTrunfo, ocultas = [];
    for (let c = 0; c < 40; c++) if (!vistas.has(c) && c !== fixa) ocultas.push(c);
    return { p, mao: e.maos[p], n, falhas, fixa, ocultas, dador: e.dador };
  }
  // Uma distribuição possível das cartas escondidas, coerente com o que se sabe
  function amostra(k) {
    for (let tent = 0; ; tent++) {
      const maos = [[], [], [], []], livre = k.n.slice();
      maos[k.p] = k.mao.slice(); livre[k.p] = 0;
      if (k.fixa >= 0) { maos[k.dador].push(k.fixa); livre[k.dador]--; }
      const pode = (q, c) => livre[q] > 0 && (tent > 60 || !k.falhas[q][naipe(c)]);
      const ops = k.falhas.map((f, q) => q), rest = c => ops.filter(q => q !== k.p && !k.falhas[q][naipe(c)]).length;
      const cs = baralhar(k.ocultas.slice()).map(c => [rest(c), c]).sort((a, b) => a[0] - b[0]);
      let ok = true;
      for (const [, c] of cs) {
        let tot = 0; for (let q = 0; q < 4; q++) if (pode(q, c)) tot += livre[q];
        if (!tot) { ok = false; break; }
        let r = Math.random() * tot, q = 0;
        for (; q < 4; q++) if (pode(q, c)) { r -= livre[q]; if (r < 0) break; }
        maos[q].push(c); livre[q]--;
      }
      if (ok) return maos;
    }
  }
  /* Simulação de Monte Carlo: para cada carta legal joga a mão até ao fim em muitas distribuições possíveis.
     Todas as cartas são avaliadas nas mesmas distribuições (números aleatórios comuns), o que reduz a variância. */
  function monteCarlo(e, p, maxN, ms) {
    const L = legais(e.maos[p], e.vaza), k = conhecimento(e, p), eq = p & 1, fim = Date.now() + ms;
    const ac = L.map(c => ({ c, u: 0, v: 0 }));
    let n = 0;
    while (n < maxN && (n < 4 || Date.now() < fim)) {
      const base = amostra(k);
      for (const a of ac) {
        const s = { maos: base.map(m => m.slice()), trunfo: e.trunfo, vazas: [], vaza: e.vaza.slice(), vez: p, pontos: e.pontos.slice(), nVazas: e.nVazas.slice() };
        jogar(s, a.c);
        for (;;) {
          if (s.vaza.length === 4) { fecharVaza(s); if (!s.maos[s.vez].length) break; }
          const m = s.maos[s.vez], c = heuristica(m, s.vaza, s.trunfo, s.vez, 2);
          m.splice(m.indexOf(c), 1); s.vaza.push({ p: s.vez, c }); s.vez = (s.vez + 1) % 4;
        }
        const r = resultado(s.pontos, s.nVazas), sinal = r.equipa === eq ? 1 : -1;
        a.u += r.jogos * sinal + (s.pontos[eq] - 60) * .012;
        if (r.equipa === eq) a.v++;
      }
      n++;
    }
    ac.sort((a, b) => b.u - a.u);
    return { carta: ac[0].c, vitoria: ac[0].v / n, n };
  }
  function escolher(e, p, nivel) {
    const L = legais(e.maos[p], e.vaza);
    if (L.length === 1) return L[0];
    if (nivel === 'facil') return heuristica(e.maos[p], e.vaza, e.trunfo, p, 30);
    if (nivel === 'normal') return monteCarlo(e, p, 12, 150).carta;
    return monteCarlo(e, p, 600, 350).carta;
  }
  return { naipe, forca, pts, novaMao, vencedor, legais, jogar, fecharVaza, resultado, monteCarlo, escolher, conhecimento, amostra };
})();
if (typeof module !== 'undefined') module.exports = Motor;
