/* Ligação direta entre aparelhos na mesma rede Wi-Fi ou hotspot (WebRTC). Quem cria a mesa faz um convite e quem entra
   devolve uma resposta. Os dois códigos passam pelo serviço das mesas (pasta servico/) ou, sem internet, por QR.
   Aqui não há regras do jogo. */
const Rede = (() => {
  const V = '1', BATE = 2500;

  /* ---------- Códigos curtos: só o indispensável da descrição da ligação ---------- */
  const limpa = s => s.replace(/\+/g, '-').replace(/\//g, '_'), suja = s => s.replace(/-/g, '+').replace(/_/g, '/');
  function resumir(tipo, sdp, nome, ref) {
    const um = re => (sdp.match(re) || [])[1] || '';
    const fp = um(/a=fingerprint:sha-256 (\S+)/i).split(':').map(h => String.fromCharCode(parseInt(h, 16))).join('');
    const cs = [...sdp.matchAll(/a=candidate:\S+ 1 udp \S+ (\S+) (\d+) typ host/gi)].map(m => m[1] + '*' + m[2]);
    const v4 = cs.filter(c => !c.includes(':')), usa = [...new Set(v4.length ? v4 : cs)].slice(0, 4);
    return [tipo + V, limpa(um(/a=ice-ufrag:(\S+)/)), limpa(um(/a=ice-pwd:(\S+)/)), limpa(btoa(fp)).replace(/=/g, ''), usa.join('!'), ref, encodeURIComponent(nome)].join('~');
  }
  function abrir(cod, tipo) {
    const m = String(cod).match(new RegExp(tipo + '(\\d+)~[^\\s#]*'));
    if (!m) throw Error(/[CR]\d+~/.test(cod) ? 'trocado' : 'codigo');
    if (m[1] !== V) throw Error('versao');
    let [, uf, pw, fp, cs, ref, nome] = m[0].split('~');
    fp = [...atob(suja(fp))].map(c => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase());
    if (!/^[\w-]{4,256}$/.test(uf) || !/^[\w-]{22,256}$/.test(pw) || fp.length !== 32) throw Error('codigo');
    const cand = (cs ? cs.split('!') : []).filter(c => /^[\w.:-]+\*\d+$/.test(c)).map((c, i) => { const [ip, porta] = c.split('*'); return `candidate:${i + 1} 1 udp ${2122260223 - i * 256} ${ip} ${porta} typ host generation 0`; });
    const sdp = ['v=0', 'o=- 1 1 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
      'a=ice-ufrag:' + suja(uf), 'a=ice-pwd:' + suja(pw), 'a=fingerprint:sha-256 ' + fp.join(':'), 'a=setup:' + (tipo === 'C' ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
    return { sdp, cand, uf, ref, nome: decodeURIComponent(nome || '').slice(0, 14) };
  }
  const reunir = pc => new Promise(ok => {
    if (pc.iceGatheringState === 'complete') return ok();
    pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok()); setTimeout(ok, 2500);
  });
  const juntar = (pc, cand) => cand.forEach(candidate => pc.addIceCandidate({ candidate, sdpMid: '0', sdpMLineIndex: 0 }).catch(() => {}));

  /* ---------- Canal já ligado: mensagens em JSON e batimento para notar quem desaparece ---------- */
  function canal(pc, dc) {
    let mudo = 0, fechado = false;
    const l = {
      aoReceber: null, aoFechar: null, aoSilencio: null,
      enviar(o) { try { if (dc.readyState === 'open') dc.send(JSON.stringify(o)); } catch {} },
      fechar() { if (fechado) return; fechado = true; clearInterval(t); setTimeout(() => { dc.close(); pc.close(); }, 250); }
    };
    // Conta batimentos em vez de horas: um aparelho que esteve suspenso não dá os outros como perdidos ao acordar
    const t = setInterval(() => { l.enviar({ t: 'p' }); l.aoSilencio?.(++mudo * BATE); }, BATE);
    dc.onmessage = e => { mudo = 0; let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') l.aoReceber?.(m); };
    dc.onclose = () => { if (fechado) return; fechado = true; clearInterval(t); pc.close(); l.aoFechar?.(); };
    return l;
  }
  const aberto = (pc, dc) => new Promise(ok => { const f = () => ok(canal(pc, dc)); if (dc.readyState === 'open') f(); else dc.onopen = f; });

  async function convidar(nome) {
    const pc = new RTCPeerConnection({ iceServers: [] }), dc = pc.createDataChannel('sueca');
    const ligado = aberto(pc, dc);
    await pc.setLocalDescription(await pc.createOffer()); await reunir(pc);
    const codigo = resumir('C', pc.localDescription.sdp, nome, ''), ref = codigo.split('~')[1];
    return {
      codigo, ligado, fechar: () => pc.close(),
      async aceitar(cod) {
        const r = abrir(cod, 'R');
        if (r.ref !== ref) throw Error('usado');
        await pc.setRemoteDescription({ type: 'answer', sdp: r.sdp }); juntar(pc, r.cand);
      }
    };
  }
  const espreitar = cod => abrir(cod, 'C').nome;
  async function responder(cod, nome) {
    const c = abrir(cod, 'C'), pc = new RTCPeerConnection({ iceServers: [] });
    const ligado = new Promise(ok => { pc.ondatachannel = e => aberto(pc, e.channel).then(ok); });
    await pc.setRemoteDescription({ type: 'offer', sdp: c.sdp });
    await pc.setLocalDescription(await pc.createAnswer()); await reunir(pc);
    juntar(pc, c.cand);
    // A resposta pode demorar a ser lida: volta a tentar os mesmos endereços até haver ligação
    const t = setInterval(() => juntar(pc, c.cand), 3000);
    ligado.then(() => clearInterval(t));
    return { codigo: resumir('R', pc.localDescription.sdp, nome, c.uf), ligado, fechar() { clearInterval(t); pc.close(); } };
  }

  /* ---------- Serviço das mesas: lista as mesas livres e passa convites e respostas. O jogo não passa por aqui ---------- */
  const SERVICO = 'wss://sueca-mesas.brunosfg.workers.dev/v1';
  // aoLigar corre em cada ligação (também depois de uma quebra); aoFalhar quando não há serviço; aoReceber em cada mensagem
  function servico({ aoLigar, aoFalhar, aoReceber }) {
    let ws = null, fim = false, falhas = 0, pulso, prazo, volta;
    const s = {
      enviar(o) { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(o)); return true; },
      fechar() { fim = true; clearInterval(pulso); clearTimeout(prazo); clearTimeout(volta); ws?.close(); }
    };
    function caiu(w) {
      if (fim || ws !== w) return;
      ws = null; clearInterval(pulso); clearTimeout(prazo); try { w?.close(); } catch {}
      volta = setTimeout(abre, Math.min(30000, 2000 * 2 ** falhas++)); aoFalhar();
    }
    function abre() {
      if (fim) return;
      if (!SERVICO || navigator.onLine === false) return caiu(null);
      const w = ws = new WebSocket(SERVICO); let ouvido = true;
      prazo = setTimeout(() => caiu(w), 6000);
      w.onopen = () => {
        if (fim || ws !== w) return;
        clearTimeout(prazo); falhas = 0; aoLigar(s);
        pulso = setInterval(() => { if (!ouvido) return caiu(w); ouvido = false; w.send('p'); }, 20000);
      };
      w.onmessage = e => { if (fim || ws !== w) return; ouvido = true; if (e.data === 'q') return; let m; try { m = JSON.parse(e.data); } catch { return; } aoReceber(m); };
      w.onclose = w.onerror = () => caiu(w);
    }
    setTimeout(abre);
    return s;
  }

  /* ---------- QR ---------- */
  function qr(texto) {
    const q = qrcode(0, 'L'); q.addData(texto); q.make();
    const n = q.getModuleCount(), L = n + 8; let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return `<svg viewBox="0 0 ${L} ${L}" role="img" aria-label="Código QR" shape-rendering="crispEdges"><rect width="${L}" height="${L}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  let leitor;
  const carregar = () => leitor ??= new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'libs/jsqr.js'; s.onload = ok; s.onerror = () => { leitor = null; erro(Error('leitor')); }; document.head.append(s); });
  const camara = lado => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: lado, width: { ideal: 1280 }, height: { ideal: 720 } } });
  const parar = s => s?.getTracks().forEach(t => t.stop());
  // Lê códigos até aoLer devolver true; devolve a função que desliga a câmara
  async function ler(video, lado, aoLer) {
    const [s] = await Promise.all([camara(lado), carregar()]);
    let vivo = true; const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    const fim = () => { vivo = false; parar(s); video.srcObject = null; };
    video.srcObject = s; video.play().catch(() => {});
    (function passo() {
      if (!vivo) return;
      if (video.videoWidth) {
        const k = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
        cv.width = video.videoWidth * k; cv.height = video.videoHeight * k; cx.drawImage(video, 0, 0, cv.width, cv.height);
        const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
        if (r?.data && aoLer(r.data)) return fim();
      }
      setTimeout(passo, 90);
    })();
    return fim;
  }
  return { convidar, responder, espreitar, servico, qr, ler, camara, parar, existe: typeof RTCPeerConnection !== 'undefined' };
})();
