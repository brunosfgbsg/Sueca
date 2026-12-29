# Sueca v0.08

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
2. Um jogador escolhe Jogar por Wi-Fi > Criar mesa e mostra o código QR. Quem ainda não tem a app precisa de internet para a abrir.
3. O amigo lê o código com a câmara do telemóvel (ou em Entrar numa mesa) e mostra o código de resposta.
4. Quem criou a mesa toca em Ler a resposta. Repete-se para cada jogador.
5. Avançar para o jogo começa em qualquer altura: os lugares livres ficam para a ia. Pode entrar mais gente a meio, pelo menu.

Os aparelhos ligam-se diretamente entre si (WebRTC), sem servidor. O aparelho de quem criou a mesa manda no jogo e só envia a cada um as cartas que pode ver.

## Ficheiros

- `motor.js`: regras e jogadores virtuais (Monte Carlo), sem código de ecrã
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
