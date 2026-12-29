# Sueca v0.02

Web app do jogo da sueca: tu e um parceiro virtual contra dois adversários. Funciona offline depois de instalada.

## Publicar

1. Põe todos estes ficheiros na raiz de um repositório no GitHub.
2. Em Settings > Pages, escolhe o ramo `main` e a pasta raiz. (Também funciona no Netlify, sem passo de compilação.)
3. Abre o endereço `https://…` uma vez com internet, para a app ficar guardada no aparelho.

## Instalar

- iPhone e iPad: Safari > Partilhar > Adicionar ao ecrã principal.
- Mac: Safari > Ficheiro > Adicionar à Dock, ou o botão de instalar no Chrome.
- Android e Windows: menu do Chrome ou do Edge > Instalar.

## Ficheiros

- `motor.js`: regras e jogadores virtuais (Monte Carlo), sem código de ecrã
- `app.js`: mesa, animações, partida e definições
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
