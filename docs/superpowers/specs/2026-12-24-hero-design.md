# Hero?! — desenho da primeira versão

## Intenção
Jogo de gerenciar uma escola de heróis numa nave-base. Você é o mentor: recruta heróis
aleatórios, manda-os em missões, ganha créditos, amplia a nave. Como você os trata decide
se viram herói, anti-herói ou vilão. O prazer do jogo é criar apego a um esquadrão único.

## Objetivos
- Ciclo completo jogável no navegador (PC e celular), aberto por um link ou `python3 -m http.server`.
- Criação do mentor + abertura: nascido em Hell (Terra pós-apocalipse), perdeu tudo, fugiu a um preço.
- Nave em corte lateral 2.5D: dormitório, refeitório, sala de treino. Começa com 1 herói.
- Heróis aleatórios: raça, poderes, atributos, traços, retrato montado em camadas.
- Mapa com 3 planetas: missões (gráfico radar de atributos) e explorações (novos recrutas).
- Mentoria: conversas, elogio/castigo, comida, descanso, treino. Vilão pode desertar e voltar como inimigo.
- Clima visual inspirado em Devil May Cry 5: couro escuro, neon vermelho, contraste forte, camadas com paralaxe.

## Não-objetivos (depois)
Minigame de hacking, combate animado, mais planetas, som elaborado, multiplayer.

## Anti-objetivos
- Copiar personagens, arte, textos ou nomes de Dispatch, DMC5 ou outros.
- Prometer fotorrealismo 3D: a arte é ilustrada, desenhada por código.
- Heróis que parecem todos iguais.

## Restrições
- Pasta `hero/`, sem tocar no protótipo Caos.
- HTML, CSS e JavaScript puro, sem dependências nem etapa de build. Interface em pt-BR.
- Salvamento em `localStorage`.

## Abordagens consideradas
1. **Navegador, arte vetorial gerada por código** (escolhida): testa por link, variedade infinita de retratos; menos realista.
2. Unity 3D: mais fiel ao visual, mas só roda e se ajusta no computador do autor.
3. Navegador com imagens geradas por IA: retratos mais ricos, porém poucos, inconsistentes entre peças e com peso alto.
O autor escolheu o navegador; a arte por código é decisão do construtor.

## Regras
- **Atributos** (1–10): Combate, Vigor, Mobilidade, Carisma, Intelecto.
- **Sucesso**: área coberta do requisito da missão (soma de `min(equipe, req)` / soma de `req`),
  elevada a 2,5, limitada a 5–97%. Sinergia: +3% por missão já feita juntos (máx. +12%).
- **Tempo** em turnos (dias). Cada dia: heróis comem, descansam, missões expiram, novas surgem.
  Sem comida ou sem créditos, a moral cai.
- **Alinhamento**: eixo −100 (vilão) a +100 (herói); anti-herói entre −30 e +30.
  Tipo de missão (altruísta ou mercenária) e respostas de mentoria movem o eixo;
  cada personalidade reage de forma diferente à mesma resposta.
- **Lealdade** 0–100. Com lealdade < 15 o herói deserta: se alinhamento < 0 vira inimigo recorrente.
- **Economia**: missões pagam créditos; gastos são comida por herói e melhorias de salas
  (dormitório = vagas, refeitório = moral, treino = XP de atributo). Há sempre uma missão fácil,
  para o jogo nunca travar.
- **Fim**: sem objetivo final nesta versão; a reputação cresce e endurece as missões.

## Decisões do construtor
Nomes de planetas, raças, poderes, números de balanceamento, layout das telas.

## Mudanças depois da aprovação
- Arte: o autor pediu arte pintada no lugar do SVG, a partir de modelos que ele já tem (a enviar)
  e de geração por API (Gemini). O SVG atual é provisório.
- Balanceamento: alinhamento muda chance de sucesso, recusas, roubo e traição; lealdade decai;
  nave cobra manutenção; missões repõem só na virada do dia.
