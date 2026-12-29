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

  /* ---------- Jogadores virtuais ----------
     Para pensar depressa, cada mão é guardada em bits: H[jogador*4+naipe] tem o bit f ligado se o jogador tem a carta de força f.
     S = cartas já jogadas em cada naipe; F = jogador já falhou o naipe (informação que todos viram). */
  const TOPO = m => 31 - Math.clz32(m), QTAS = new Uint8Array(1024), SEM = Array.from({ length: 41 }, (_, i) => (2 / 3) ** i);
  for (let i = 1; i < 1024; i++) QTAS[i] = QTAS[i >> 1] + (i & 1);
  class Mesa {
    constructor() {
      this.H = new Int32Array(16); this.S = new Int32Array(4); this.F = new Uint8Array(16);
      this.tr = this.n = this.ns = this.w = this.wc = this.pote = this.p0 = this.p1 = this.v0 = this.v1 = this.vez = this.rest = 0;
    }
    copiar(o) {
      const H = this.H, S = this.S, F = this.F;
      for (let i = 0; i < 16; i++) { H[i] = o.H[i]; F[i] = o.F[i]; }
      for (let i = 0; i < 4; i++) S[i] = o.S[i];
      this.tr = o.tr; this.n = o.n; this.ns = o.ns; this.w = o.w; this.wc = o.wc; this.pote = o.pote;
      this.p0 = o.p0; this.p1 = o.p1; this.v0 = o.v0; this.v1 = o.v1; this.vez = o.vez; this.rest = o.rest;
    }
    jogar(c) {
      const p = this.vez, s = (c / 10) | 0, f = c - s * 10;
      this.H[p * 4 + s] &= ~(1 << f); this.S[s] |= 1 << f; this.rest--;
      if (!this.n) { this.ns = s; this.w = p; this.wc = c; this.pote = PONTOS[f]; }
      else {
        if (s !== this.ns) this.F[p * 4 + this.ns] = 1;
        if (s === ((this.wc / 10) | 0) ? c > this.wc : s === this.tr) { this.w = p; this.wc = c; }
        this.pote += PONTOS[f];
      }
      if (++this.n < 4) { this.vez = (p + 1) & 3; return; }
      if (this.w & 1) { this.p1 += this.pote; this.v1++; } else { this.p0 += this.pote; this.v0++; }
      this.vez = this.w; this.n = 0; this.pote = 0;
    }
  }
  // Mesa sem as mãos escondidas: só a mão de p e o que está à vista de todos
  function mesaDe(e, p) {
    const m = new Mesa(); m.tr = e.trunfo;
    for (const c of e.maos[p]) m.H[p * 4 + naipe(c)] |= 1 << forca(c);
    m.rest = 40; m.vez = (e.dador + 1) % 4;
    for (const v of [...e.vazas, e.vaza]) for (const j of v) { m.vez = j.p; const h = m.H[j.p * 4 + naipe(j.c)]; m.jogar(j.c); m.H[j.p * 4 + naipe(j.c)] = h; }
    m.vez = p;
    return m;
  }

  /* Regra rápida: dá uma nota a cada carta permitida, só com o que o jogador da vez sabe (a sua mão, o que saiu e quem falhou naipes).
     Nota = hipótese de a equipa ficar com a vaza x pontos em jogo - custo de gastar a carta.
     Os custos foram afinados pondo variantes a jogar entre si dezenas de milhares de mãos. */
  const NOTAS = new Float64Array(10), CARTAS = new Int32Array(10);
  // Hipótese de o adversário q bater a carta c, que está a ganhar
  function risco(m, p, c, ns, q) {
    const cs = (c / 10) | 0, cf = c - cs * 10, tr = m.tr, H = m.H, S = m.S, semT = m.F[q * 4 + tr], semN = m.F[q * 4 + ns];
    const fN = 1023 & ~S[ns] & ~H[p * 4 + ns], fT = 1023 & ~S[tr] & ~H[p * 4 + tr];
    if (cs === tr) {
      const acima = QTAS[fT >> (cf + 1)];
      if (semT || !acima) return 0;
      return (ns === tr || semN ? 1 : SEM[QTAS[fN]]) * (1 - SEM[acima]);
    }
    let r = semN ? 0 : 1 - SEM[QTAS[fN >> (cf + 1)]];
    if (!semT) r += (semN ? 1 : SEM[QTAS[fN]]) * (1 - SEM[QTAS[fT]]);
    return r > 1 ? 1 : r;
  }
  function avaliar(m) {
    const p = m.vez, b = p * 4, H = m.H, tr = m.tr, n = m.n, a1 = n < 3 ? (p + 1) & 3 : -1, a2 = (p + 3) & 3;
    const parc = n > 0 && ((m.w ^ p) & 1) === 0, qParc = parc ? (a1 < 0 ? 1 : 1 - risco(m, p, m.wc, m.ns, a1)) : 0;
    let s = 0, ate = 4, k = 0;
    if (n && H[b + m.ns]) { s = m.ns; ate = s + 1; }
    for (; s < ate; s++) {
      let r = H[b + s];
      const t = s === tr, fora = 1023 & ~m.S[s] & ~r;
      while (r) {
        const f = TOPO(r), c = s * 10 + f, v = PONTOS[f]; r ^= 1 << f;
        let custo = t ? .05 + f * 2.99 : f * .05 + (f === 9 ? 1.05 : f === 8 ? 2.43 : 0) - (fora >> (f + 1) ? 0 : .65), q;
        if (!n) {
          q = (1 - risco(m, p, c, s, a1)) * (1 - risco(m, p, c, s, a2)); q += (1 - q) * .34;
          if (t) custo += 4.65;
        } else if (s === ((m.wc / 10) | 0) ? c > m.wc : t) q = a1 < 0 ? 1 : 1 - risco(m, p, c, m.ns, a1);
        else q = parc ? qParc : n === 1 ? .14 : 0;
        NOTAS[k] = (2 * q - 1) * (m.pote + v) - custo; CARTAS[k++] = c;
      }
    }
    return k;
  }
  function regra(m, ruido) {
    const k = avaliar(m);
    let max = -1e9, melhor = -1;
    for (let i = 0; i < k; i++) { const s = NOTAS[i] + Math.random() * ruido; if (s > max) { max = s; melhor = CARTAS[i]; } }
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
    // naipes com menos donos possíveis primeiro, para a distribuição quase nunca encravar
    const donos = [0, 1, 2, 3].map(s => [0, 1, 2, 3].filter(q => q !== p && !falhas[q][s]));
    return { p, mao: e.maos[p], n, falhas, fixa, ocultas, dador: e.dador, donos };
  }
  // Uma distribuição possível das cartas escondidas, coerente com o que se sabe. Escreve as mãos dos outros em H.
  const LIVRE = new Int32Array(4), TODOS = [0, 1, 2, 3];
  function amostra(k, H) {
    for (let tent = 0; ; tent++) {
      for (let q = 0; q < 4; q++) if (q !== k.p) { LIVRE[q] = k.n[q]; H[q * 4] = H[q * 4 + 1] = H[q * 4 + 2] = H[q * 4 + 3] = 0; }
      LIVRE[k.p] = 0;
      if (k.fixa >= 0) { H[k.dador * 4 + naipe(k.fixa)] |= 1 << forca(k.fixa); LIVRE[k.dador]--; }
      baralhar(k.ocultas);
      let ok = true;
      for (let g = 0; g < 4 && ok; g++) for (const c of k.ocultas) {
        const s = (c / 10) | 0, d = tent > 60 ? TODOS : k.donos[s];
        if (k.donos[s].length !== g) continue;
        let tot = 0;
        for (const q of d) tot += LIVRE[q];
        if (!tot) { ok = false; break; }
        let r = Math.random() * tot;
        for (const q of d) if ((r -= LIVRE[q]) < 0) { H[q * 4 + s] |= 1 << (c - s * 10); LIVRE[q]--; break; }
      }
      if (ok) return;
    }
  }

  /* Fim da mão: com todas as cartas à vista, procura a melhor jogada de cada um até ao fim (minimax com cortes alfa-beta).
     Devolve os pontos finais da equipa 0. */
  const PILHA = Array.from({ length: 41 }, () => new Mesa()), ORDEM = Array.from({ length: 41 }, () => new Float64Array(10)), VISTO = new Map();
  function resolver(m, d, al, be) {
    if (!m.rest) return m.p0;
    const falta = 120 - m.p0 - m.p1, H = m.H;
    if (m.p0 >= be) return m.p0;
    if (m.p0 + falta <= al) return m.p0 + falta;
    const guarda = !m.n && m.rest > 4;
    let chave = 0;
    if (guarda) {
      // no início de uma vaza, o futuro só depende das cartas que restam e de quem joga (dentro da mesma distribuição)
      chave = (((H[3] | H[7] | H[11] | H[15]) * 1024 + (H[2] | H[6] | H[10] | H[14])) * 1048576 + (H[1] | H[5] | H[9] | H[13]) * 1024 + (H[0] | H[4] | H[8] | H[12])) * 4 + m.vez;
      const t = VISTO.get(chave);
      if (t !== undefined) {
        const lo = m.p0 + (t >> 8), hi = m.p0 + (t & 255);
        if (lo >= be || lo === hi) return lo;
        if (hi <= al) return hi;
        if (lo > al) al = lo;
        if (hi < be) be = hi;
      }
    }
    const al0 = al, be0 = be, p = m.vez, b = p * 4, max = !(p & 1), f = PILHA[d], o = ORDEM[d], ws = m.n ? (m.wc / 10) | 0 : -1, meu = m.n && !((m.w ^ p) & 1);
    let s = 0, ate = 4, k = 0, melhor = max ? -1 : 999;
    if (m.n && H[b + m.ns]) { s = m.ns; ate = s + 1; }
    for (; s < ate; s++) {
      let r = H[b + s], ant = -1;
      const fora = 1023 & ~m.S[s] & ~r;
      while (r) {
        const x = TOPO(r), c = s * 10 + x; r ^= 1 << x;
        // cartas seguidas e com os mesmos pontos valem o mesmo: basta experimentar uma
        if (ant >= 0 && PONTOS[ant] === PONTOS[x] && !(fora & ((1 << ant) - (2 << x))) && !(ws === s && m.wc % 10 < ant && m.wc % 10 > x)) continue;
        ant = x;
        let v; // ordem: primeiro as que parecem melhores, para cortar mais cedo
        if (!m.n) v = (fora >> x ? 0 : 20) + (s === m.tr ? -3 : 0) + x * .1;
        else v = ((s === ws ? c > m.wc : s === m.tr) ? 20 + PONTOS[x] : meu ? PONTOS[x] : -PONTOS[x]) - (s === m.tr ? 5 : 0);
        const w = Math.round(v * 10 + 300) * 100 + c;
        let i = k++;
        while (i && o[i - 1] < w) { o[i] = o[i - 1]; i--; }
        o[i] = w;
      }
    }
    for (let i = 0; i < k; i++) {
      f.copiar(m); f.jogar(o[i] % 100);
      const r = resolver(f, d + 1, al, be);
      if (max) { if (r > melhor) melhor = r; if (r > al) al = r; } else { if (r < melhor) melhor = r; if (r < be) be = r; }
      if (al >= be) break;
    }
    if (guarda) {
      let lo = melhor > al0 ? melhor - m.p0 : 0, hi = melhor < be0 ? melhor - m.p0 : falta;
      const t = VISTO.get(chave);
      if (t !== undefined) { lo = Math.max(lo, t >> 8); hi = Math.min(hi, t & 255); }
      VISTO.set(chave, lo << 8 | hi);
    }
    return melhor;
  }

  /* Simulação de Monte Carlo: imagina muitas distribuições possíveis das cartas escondidas e, em cada uma, experimenta todas as cartas permitidas.
     No princípio da mão, o resto joga-se com a regra rápida; com 4 cartas ou menos na mão, resolve-se por completo.
     Todas as cartas são avaliadas nas mesmas distribuições, o que reduz o acaso. */
  const EXATO = 4;
  function monteCarlo(e, p, maxN, ms) {
    const L = legais(e.maos[p], e.vaza), k = conhecimento(e, p), eq = p & 1, fim = Date.now() + ms, base = mesaDe(e, p), x = new Mesa();
    const final = e.maos[p].length <= EXATO, ac = L.map(c => ({ c, u: 0, v: 0 }));
    let n = 0;
    while (n < maxN && (n < 4 || Date.now() < fim)) {
      amostra(k, base.H);
      if (final) VISTO.clear();
      for (const a of ac) {
        x.copiar(base); x.jogar(a.c);
        let p0, b0 = 0, b1 = 0; // b = bandeira
        if (final) { p0 = resolver(x, 0, -1, 121); b0 = p0 === 120 && !x.v1; b1 = !p0 && !x.v0; }
        else { while (x.rest) x.jogar(regra(x, 2)); p0 = x.p0; b0 = !x.v1; b1 = !x.v0; }
        const j = p0 === 60 ? 0 : p0 > 60 ? (b0 ? 4 : p0 > 90 ? 2 : 1) : -(b1 ? 4 : p0 < 30 ? 2 : 1), s = eq ? -1 : 1;
        a.u += s * (j + (p0 - 60) * .012);
        if (j * s > 0) a.v++;
      }
      n++;
    }
    ac.sort((a, b) => b.u - a.u);
    return { carta: ac[0].c, vitoria: ac[0].v / n, n };
  }
  /* Os três níveis pensam de maneiras diferentes, sempre só com o que se saberia à mesa:
     fácil = regra rápida muito distraída; normal = regra rápida bem jogada, sem prever o resto da mão;
     difícil = imagina até 4000 distribuições por jogada e resolve o fim da mão. */
  function escolher(e, p, nivel) {
    const L = legais(e.maos[p], e.vaza);
    if (L.length === 1) return L[0];
    if (nivel === 'dificil') return monteCarlo(e, p, 4000, 350).carta;
    return regra(mesaDe(e, p), nivel === 'facil' ? 40 : 1);
  }
  return { naipe, forca, pts, novaMao, vencedor, legais, jogar, fecharVaza, resultado, monteCarlo, escolher, conhecimento, amostra };
})();
if (typeof module !== 'undefined') module.exports = Motor;
