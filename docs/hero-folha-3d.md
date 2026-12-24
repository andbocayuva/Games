# Folha de personagem para 3D — instruções para todo o elenco

As folhas atuais definem bem o design. Para modelar e animar faltam vistas retas da personagem **já
vestida**: a folha 01 é em roupa-base e a 03 é o traje sem a pessoa.

## Arquivos por personagem (um PNG por vista)

| Arquivo | Conteúdo |
|---|---|
| `06-frente.png`, `07-costas.png` | corpo inteiro vestido, pose em A (braços a 40°, dedos separados) |
| `08-lado-esquerdo.png`, `09-lado-direito.png` | perfil vestido, braços caídos |
| `10-cabeca.png` | frente, perfil e nuca, expressão neutra, cabelo completo |
| `11-pecas.png` | armas, véu, capa e acessórios isolados, de frente e de lado |
| `12-cores.png` | amostras de cor com código hexadecimal e nome do material |

## Regras

- Vista ortográfica, sem perspectiva. Câmera na altura da cintura.
- Mesma escala em todas: topo da cabeça e sola nas mesmas linhas.
- Altura da personagem em metros escrita no `guia-visual.md`.
- Pelo menos 2048 px de altura, fundo cinza liso, luz difusa, sem sombra no chão.
- Sem pose de ação, sem fumaça ou brilho de poder cobrindo o corpo.
- Lados anatômicos escritos no pedido e conferidos na imagem.

## Pedido pronto para o gerador de imagem

Anexe as folhas 01, 02, 03 e 05 da personagem e use:

> Folha técnica para modelagem 3D de [NOME], usando as imagens anexas como autoridade de rosto,
> corpo, figurino e marcas. Uma única vista: [FRENTE / COSTAS / LADO ESQUERDO / LADO DIREITO], corpo
> inteiro, do topo da cabeça à sola, personagem vestida com o traje oficial, pose em A com braços a
> 40 graus e dedos separados. Vista ortográfica sem perspectiva, fundo cinza médio liso, luz difusa
> sem sombras, render de jogo AAA realista, proporção adulta. Lados anatômicos: [LISTAR]. Não
> adicionar peças, marcas ou armas que não estejam nas referências. Sem texto.

Nos perfis, troque a pose em A por "braços relaxados ao lado do corpo".

## O que conferir em cada uma

| Personagem | Atenção |
|---|---|
| Calisto | escolher o traje (caçadora ou corpete); tatuagem só no braço direito e pescoço |
| Brian Starz | definir o traje: hoje só existe a segunda pele azul-marinho |
| Bat | braço esquerdo de nanorrobôs; ombreira grande só à direita; mandar com capacete |
| P1 | véu à parte em `11-pecas`; tatuagens no antebraço e coxa esquerdos |
| P2 | sem véu; coldre no quadril direito, faca no esquerdo |
| P3 | véu e unhas em `11-pecas` |
| P4 | mapa de tatuagens da folha 05 em frente e costas; espada à parte |
| P5 | proporção de anã adulta (cerca de 6,5 cabeças); nuvem não entra na folha |

## Animações por comando

Os personagens agem por ordem dada, sem combate controlado. Cada modelo precisa destes clipes:

| Comando ou estado | Clipe |
|---|---|
| esperando na nave | parada com respiração |
| mover entre salas | andar |
| enviar em missão | correr e sair |
| usar poder (automático na missão) | um clipe próprio por personagem |
| resultado da missão | comemorar, ou voltar ferida |
| treinar | golpes no saco |
| descansar | sentar ou deitar |
| conversar | gesto de fala |

Para o clipe de poder, mande uma imagem da pose final de cada uma. A folha 04 já serve para Bat,
P3, P4 e P5.
