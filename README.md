# Games

- [Hero?!](hero/README.md): gerenciamento de uma escola de heróis numa nave-base.
- Caos: protótipo abaixo, na raiz do repositório.

# Caos — Protótipo da Fase Inicial (2.5D Rogue Like)

Protótipo jogável em HTML5 Canvas da fase 1 do jogo **Caos**, inspirado em Absolum + Replaced.

## Como executar

```bash
python3 -m http.server 8000
```

Abra: `http://localhost:8000`

## O que está implementado

- Fase inicial com o personagem acorrentado e ação de escape (`E`).
- Combate em arena com movimento 8 direções, ataque (`J`) e contra-ataque (`K`) com janela de telegráfico.
- Sistema de vidas solicitado:
  - Começa com 3 vidas.
  - Cada vida tem valor base de 15 HP.
  - Ao coletar 10 almas: +1 vida e +1 ponto de habilidade.
  - Ao morrer, reinicia no começo da fase com penalidade progressiva de vidas.
- Árvore de habilidades (Vida/Defesa/Ataque/Poder), com evolução por pontos (`T` e teclas `1-4`).
- Escolha de decisão ao final da primeira sequência de combate, alterando atributos.
- Estética pixel art com profundidade simulada (sombras, ordenação por eixo Y e iluminação escura).
