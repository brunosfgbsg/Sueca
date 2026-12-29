# Sueca v0.10

Web app do jogo da sueca, para jogar offline com jogadores ia ou por Wi-Fi com amigos. Funciona sem internet depois de instalada.

## Publicar

1. Põe todos estes ficheiros na raiz de um repositório no GitHub.
2. Em Settings > Pages, escolhe o ramo `main` e a pasta raiz. (Também funciona no Netlify, sem passo de compilação.)
3. Abre o endereço `https://…` uma vez com internet, para a app ficar guardada no aparelho.

## Instalar

- iPhone e iPad: Safari > Partilhar > Adicionar ao ecrã principal.
- Mac: Safari > Ficheiro > Adicionar à Dock, ou o botão de instalar no Chrome.
- Android e Windows: menu do Chrome ou do Edge > Instalar.

## Jogar por Wi-Fi

1. Todos os aparelhos na mesma rede Wi-Fi, ou no hotspot de um deles. Uma web app não consegue criar a rede sozinha.
2. Um jogador escolhe Jogar por Wi-Fi > Criar mesa.
3. Os outros escolhem Jogar por Wi-Fi > Entrar numa mesa e tocam na mesa dele. Se não aparecer na lista, escrevem o código de 4 algarismos que está no aparelho de quem a criou.
4. Sem internet, usa-se Convidar por código QR: o amigo lê o convite com a câmara, mostra a resposta e quem criou a mesa lê-a.
5. Avançar para o jogo começa em qualquer altura: os lugares livres ficam para a ia. Pode entrar mais gente a meio, pelo menu.

Os aparelhos ligam-se diretamente entre si (WebRTC). O serviço das mesas só serve para se encontrarem. O aparelho de quem criou a mesa manda no jogo e só envia a cada um as cartas que pode ver.

## Serviço das mesas

A pasta `servico/` é um pequeno serviço na Cloudflare (Workers, plano gratuito). Mostra as mesas abertas a quem está na mesma rede e passa os dados da ligação. Não grava nada e o jogo não passa por lá. Aparelhos com o mesmo endereço público contam como sendo da mesma rede.

Na Cloudflare, o projeto está ligado a este repositório com a pasta raiz `servico` e instala-se sozinho quando `main` muda. O endereço do serviço está em `SERVICO`, em `rede.js`.

## Ficheiros

- `motor.js`: regras e jogadores virtuais, sem código de ecrã. Fácil: regra rápida distraída. Normal: regra rápida bem jogada. Difícil: Monte Carlo com fim de mão resolvido por completo
- `app.js`: mesa, animações, partida, equipas, mesas por Wi-Fi e definições
- `rede.js`: ligação entre aparelhos e códigos QR
- `libs/`: qrcode-generator (MIT) e jsQR (Apache 2.0)
- `index.html`: página e estilos
- `sw.js`: funcionamento offline
- `manifest.json`, `icones/`, `fontes/`: instalação e aspeto

- `versao.json`: número da versão publicada, lido pelo botão de atualizações

Em cada versão nova, muda o número em `app.js`, `sw.js` e `versao.json`. A app procura versões ao abrir e no menu, em Atualizações.

## Teclado

Teclas 1 a 0 jogam a carta nessa posição, as setas percorrem a mão, Enter joga e S pede uma sugestão.

## Créditos

Designed and Developed by Bruno S. Gonçalves with Claude

Fontes Caprasimo e Figtree, com licença SIL Open Font License 1.1.
