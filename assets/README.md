# Assets (sprites 32x32)

O jogo lê **todas** as imagens através de `src/assets/sprites.ts`. Para usar os teus sprites do Pixel Studio:

1. Exporta cada sprite em **PNG 32x32, fundo transparente**.
2. Substitui o ficheiro com o **mesmo nome** (não precisas de mexer em código):

| Pasta | Ficheiros |
|---|---|
| `assets/pieces/` | `wp wn wb wr wq wk` (brancas) · `bp bn bb br bq bk` (pretas) — p=peão, n=cavalo, b=bispo, r=torre, q=dama, k=rei |
| `assets/icons/` | `lock` (bloqueio) · `crown` (armário/selo) · `coin` (pontos) · `plus` (reforço) · `swap` (troca) |

3. Faz commit/push. O GitHub volta a publicar o site.

Notas
- Mantém uma margem de 1 px à volta (o contorno escuro é desenhado por ti) e luz vinda de cima-esquerda para ficar coerente com o resto.
- No web os sprites são mostrados com `image-rendering: pixelated` (arestas nítidas). Em Android/iOS nativo o sistema pode suavizar um pouco.
- Para mudar nomes/pastas, edita só os `require(...)` em `src/assets/sprites.ts`.
- Os PNG incluídos foram gerados por `python3 tools/gen_sprites.py` (pillow + numpy) com a paleta da imagem de referência; podes correr o script para os regenerar ou ajustar as formas.
