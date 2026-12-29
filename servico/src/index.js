/* Serviço das mesas da Sueca (Cloudflare Workers). Mostra as mesas abertas na mesma rede e passa os dados da ligação
   entre quem cria a mesa e quem entra. O jogo segue depois direto entre os aparelhos e não passa por aqui.
   Nada é gravado: cada mesa existe só enquanto a ligação de quem a criou estiver aberta. */
import { DurableObject } from 'cloudflare:workers';

const MAX_LIGACOES = 1000, MAX_POR_REDE = 40, MAX_MENSAGEM = 4096, MAX_TENTATIVAS = 30, CALADO = 70000;

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname !== '/v1') return new Response('Sueca: serviço das mesas\n', { status: u.pathname === '/' ? 200 : 404 });
    if (!env.ORIGENS.split(',').includes(req.headers.get('Origin'))) return new Response('Origem não permitida\n', { status: 403 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Só WebSocket\n', { status: 426 });
    return env.SALAO.get(env.SALAO.idFromName('salao'), { locationHint: 'weur' }).fetch(req);
  }
};

// Aparelhos da mesma casa: o mesmo endereço IPv4 público, ou o mesmo prefixo IPv6 (/64)
export function redeDe(ip) {
  if (!ip.includes(':')) return ip;
  const v4 = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i); if (v4) return v4[1];
  const [a, b] = ip.split('::'), x = a ? a.split(':') : [], y = b ? b.split(':') : [];
  const g = b === undefined ? x : [...x, ...Array(Math.max(0, 8 - x.length - y.length)).fill('0'), ...y];
  return g.slice(0, 4).map(h => parseInt(h, 16).toString(16)).join(':');
}

export class Salao extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'q'));
  }
  todas(menos) {
    return this.ctx.getWebSockets().filter(w => w !== menos && w.readyState === 1).map(ws => ({ ws, d: ws.deserializeAttachment() })).filter(x => x.d);
  }
  // Uma mesa cujo aparelho deixou de dar sinal (adormeceu, saiu da rede) não aparece
  viva({ ws, d }) { return Date.now() - Math.max(d.desde, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) ?? 0)) < CALADO; }
  mesas(menos) { return this.todas(menos).filter(x => x.d.papel === 'mesa' && x.d.livres > 0 && this.viva(x)); }

  async fetch(req) {
    const rede = redeDe(req.headers.get('CF-Connecting-IP') || ''), t = this.todas();
    if (t.length >= MAX_LIGACOES || t.filter(x => x.d.rede === rede).length >= MAX_POR_REDE) return new Response('Cheio\n', { status: 503 });
    const { 0: cliente, 1: ws } = new WebSocketPair();
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment({ id: crypto.randomUUID().slice(0, 13), rede, papel: '', desde: Date.now(), tentativas: 0 });
    return new Response(null, { status: 101, webSocket: cliente });
  }

  webSocketMessage(ws, texto) {
    if (typeof texto !== 'string' || texto.length > MAX_MENSAGEM) return ws.close(1009);
    let m; try { m = JSON.parse(texto); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const d = ws.deserializeAttachment(), envia = (w, o) => { try { w.send(JSON.stringify(o)); } catch {} };
    const guarda = o => ws.serializeAttachment(Object.assign(d, o));

    if (m.t === 'abrir' && d.papel !== 'ver') { // quem cria a mesa; repete-se quando muda o número de lugares
      const usados = new Set(this.mesas(ws).map(x => x.d.codigo));
      let codigo = d.codigo || (/^\d{4}$/.test(m.codigo) && !usados.has(m.codigo) ? m.codigo : '');
      for (let i = 0; !codigo && i < 200; i++) { const c = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000); if (!usados.has(c)) codigo = c; }
      if (!codigo) return ws.close(1013);
      guarda({ papel: 'mesa', codigo, nome: String(m.nome || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Anfitrião', livres: Math.min(3, Math.max(0, m.livres | 0)) });
      envia(ws, { t: 'aberta', codigo });
      this.avisar(d.rede);
    } else if (m.t === 'ver' && d.papel !== 'mesa') {
      guarda({ papel: 'ver' }); envia(ws, this.lista(d.rede));
    } else if (m.t === 'entrar' && d.papel === 'ver') {
      if (d.tentativas >= MAX_TENTATIVAS) return ws.close(1008);
      // Pela lista, só mesas da mesma rede; com o código, qualquer uma
      const alvo = this.mesas().find(x => m.codigo ? x.d.codigo === m.codigo : x.d.id === m.mesa && x.d.rede === d.rede);
      guarda({ tentativas: d.tentativas + 1, mesa: alvo?.d.id });
      if (alvo) envia(alvo.ws, { t: 'pede', de: d.id }); else envia(ws, { t: 'naoha' });
    } else if (m.t === 'convite' && d.papel === 'mesa') {
      const x = this.todas().find(x => x.d.id === m.para && x.d.mesa === d.id);
      if (x) envia(x.ws, { t: 'convite', convite: String(m.convite), nome: d.nome });
    } else if (m.t === 'resposta' && d.papel === 'ver' && d.mesa) {
      const x = this.todas().find(x => x.d.id === d.mesa);
      if (x) envia(x.ws, { t: 'resposta', de: d.id, resposta: String(m.resposta) });
    }
  }
  webSocketClose(ws) { this.saiu(ws); }
  webSocketError(ws) { this.saiu(ws); }
  saiu(ws) {
    const d = ws.deserializeAttachment(); try { ws.close(); } catch {}
    if (d?.papel === 'mesa') this.avisar(d.rede, ws);
  }
  lista(rede, menos) { return { t: 'mesas', mesas: this.mesas(menos).filter(x => x.d.rede === rede).map(({ d }) => ({ id: d.id, nome: d.nome, livres: d.livres })) }; }
  avisar(rede, menos) {
    const l = JSON.stringify(this.lista(rede, menos));
    for (const { ws, d } of this.todas(menos)) if (d.papel === 'ver' && d.rede === rede) try { ws.send(l); } catch {}
  }
}
