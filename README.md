# UnoChess (web / PWA)

Xadrez tático + cartas estilo UNO · Expo (React Native + TypeScript) · Firebase · Pixel art.

## Publicar no GitHub Pages (o GitHub faz o build sozinho)

1. **Firebase** (grátis): console.firebase.google.com → novo projeto.
   - *Authentication → Email/palavra-passe → Ativar*
   - *Realtime Database → Criar* → separador **Regras** → cola `database.rules.json` → Publicar
   - *Definições → As tuas apps → Web (</>)* → copia o `firebaseConfig` para **`firebaseConfig.ts`** (a apiKey do Firebase é pública por design; quem protege os dados são as regras)
2. **GitHub**: cria um repositório e faz upload de **todo o conteúdo desta pasta** (incluindo a pasta oculta `.github`) para a branch `main`.
3. No repositório: **Settings → Pages → Source: GitHub Actions**.
4. Separador **Actions**: espera o "Deploy no GitHub Pages" ficar verde (~3 min). O link aparece em Settings → Pages (`https://TEU-USER.github.io/NOME-DO-REPO/`).

Cada vez que fizeres push, o site atualiza sozinho.

## Instalar como app

- **Android/Chrome**: menu ⋮ → *Instalar app* (ou aparece um aviso automático).
- **Desktop Chrome/Edge**: ícone de instalar na barra de endereço.
- **iPhone/Safari**: Partilhar → *Adicionar ao ecrã principal*.

## Correr localmente

```bash
npm install && npx expo install --fix && npx expo start --web
```

## Decisões de regras

- **Troca:** o tabuleiro fica igual; quem jogou passa a controlar a cor adversária e continua o turno. Não se usa em xeque.
- **Bloqueio:** dura o turno completo do adversário. Peça bloqueada não move, não captura nem dá xeque (pode ser capturada). Casa vazia bloqueada é uma parede.
- **Xeque com lances extras** termina o turno.
- **Mate/afogamento** só se declaram se nenhuma carta ou invocação ainda salvar o jogador.
- Há roque, en passant e promoção. Não há empate por repetição, 50 lances ou material insuficiente.

## Limitações

- Online, o estado completo (incluindo a mão do adversário) está na base de dados e as jogadas são validadas no cliente. Serve para amigos; para competição a sério, move o motor para uma Cloud Function.
- Áudio sintetizado (WebAudio): só toca depois do primeiro toque/clique, regra dos browsers.

---

## v2 — Game feel, modos e direção de arte

- **Baralho e descarte interativos:** o baralho pulsa com "TOCA PARA SACAR" e a carta vira ao ser sacada; o descarte mostra o topo e abre o histórico.
- **Venda de cartas:** *VENDER (+1 PONTO)* envia a carta ao descarte com moedas/faíscas e dá +1 ponto de reforço (limite por turno em `MAX_SELLS_PER_TURN`, em `gameEngine.ts`).
- **Dois modos** (local e online, escolhidos antes de começar / ao criar a sala): **Mão Tática** (clássico) e **Roleta Real** (1 carta revelada por ronda: usar ou descartar por +1 ponto; se passares, perde-se).
- **Local sem ecrã de tapar:** o turno passa logo; a faixa no topo mostra de quem é a vez.
- **Armário Real** (loja): madeira, ouro e veludo, casas livres por peça e razão quando indisponível; ao escolher, o tabuleiro mostra as casas douradas a pulsar com a silhueta da peça.
- **Barra de orientação** dinâmica, alvos do Bloqueio realçados a vermelho e efeitos extra (clarão dourado ao invocar, clarão suave ao mudar o turno).
- **Direção de arte:** paleta e sombreamento da imagem de referência (luz de cima-esquerda, patamares cinza/lavanda, contorno escuro) em peças, cartas, ícones e painéis biselados. Sprites ligados por `src/assets/sprites.ts` — ver `assets/README.md`.
- **Xeque-mate:** as cartas na mão deixam de contar; mate = sem lances nem invocações possíveis.

Ficheiros novos/alterados: `src/engine/*`, `src/ui/*` (novos: `RoyalCabinet.tsx`), `src/screens/*`, `src/assets/sprites.ts`, `assets/*`, `tools/gen_sprites.py`, `src/services/online.ts`, `src/audio/sfx.ts`, `App.tsx`. Intactos: `firebaseConfig.ts`, `package.json`, `.github/workflows/deploy.yml`, `app.json`, `database.rules.json`.
