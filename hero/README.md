# Hero?!

Gerencie uma escola de heróis numa nave-base: recrute, alimente, treine e oriente.
O seu jeito de ser mentor decide quem vira herói, anti-herói ou vilão.

## Jogar

Abra `hero/index.html` no navegador, ou sirva a pasta:

```bash
python3 -m http.server 8000 -d hero
```

## Elenco

Calisto, Brian Starz, Bat e P1 a P5, do projeto InSpace, cada um com um poder que muda as regras.
Depois deles aparecem heróis aleatórios. O elenco fica em `assets/elenco.js` e a arte em
`assets/personagens/`; sem essa pasta o jogo usa só heróis gerados.

## Como funciona

- Cada herói faz uma ação por dia: missão, exploração ou treino.
- A área azul (equipe) precisa cobrir a vermelha (missão). Quem trabalha junto ganha sinergia.
- Missões altruístas puxam para herói e pagam pouco; mercenárias puxam para vilão e pagam muito.
- Quem vira Herói rende mais em missões altruístas e recusa serviço sujo; Vilão rende mais nas mercenárias, mas rouba e pode trair.
- A nave cobra manutenção todo dia, e missões novas só chegam no dia seguinte.
- Responda aos dilemas: cada personalidade reage de um jeito.
- Lealdade baixa demais faz o herói desertar. Se estiver no lado sombrio, volta como inimigo.

O jogo salva sozinho no navegador.

## Testes

```bash
node --test hero/tests/*.test.js
```
