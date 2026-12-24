(function (root) {
  const STATS = ['Combate', 'Vigor', 'Mobilidade', 'Carisma', 'Intelecto'];

  // bonus: índices de atributo favorecidos pela raça
  const RACES = {
    humano: { name: 'Humano de Hell', bonus: [1, 3] },
    cinza: { name: 'Demônio de Cinzas', bonus: [0, 1] },
    sintetico: { name: 'Sintético', bonus: [4, 1] },
    vesk: { name: 'Vesk escamado', bonus: [1, 2] },
    etereo: { name: 'Etéreo', bonus: [3, 4] },
    karn: { name: 'Karn felino', bonus: [2, 0] },
  };

  const POWERS = [
    { name: 'Lâmina de sangue', stat: 0 }, { name: 'Punhos sísmicos', stat: 0 },
    { name: 'Pele de obsidiana', stat: 1 }, { name: 'Regeneração', stat: 1 },
    { name: 'Salto de fase', stat: 2 }, { name: 'Asas de brasa', stat: 2 },
    { name: 'Voz hipnótica', stat: 3 }, { name: 'Aura de calma', stat: 3 },
    { name: 'Telepatia', stat: 4 }, { name: 'Tecnomancia', stat: 4 },
    { name: 'Controle de gravidade', stat: 0 }, { name: 'Sombra viva', stat: 2 },
  ];

  // likes: como cada personalidade recebe um jeito de ser orientada
  const TRAITS = {
    idealista: { name: 'Idealista', align: 20, likes: { compaixao: 8, disciplina: 2, lucro: -8, liberdade: 2 } },
    ambicioso: { name: 'Ambicioso', align: -15, likes: { compaixao: -5, disciplina: 2, lucro: 9, liberdade: 4 } },
    rebelde: { name: 'Rebelde', align: -10, likes: { compaixao: 4, disciplina: -9, lucro: 2, liberdade: 9 } },
    medroso: { name: 'Medroso', align: 5, likes: { compaixao: 9, disciplina: -7, lucro: 1, liberdade: 2 } },
    leal: { name: 'Leal', align: 10, likes: { compaixao: 5, disciplina: 7, lucro: -3, liberdade: -2 } },
    frio: { name: 'Frio', align: -20, likes: { compaixao: -7, disciplina: 6, lucro: 5, liberdade: 2 } },
  };

  const NAMES = ['Kael', 'Nyra', 'Dorran', 'Vex', 'Ilsa', 'Torvek', 'Sable', 'Onyx', 'Mirel', 'Zahir', 'Runa',
    'Caim', 'Lyss', 'Brann', 'Ysolde', 'Jax', 'Nero-7', 'Ashka', 'Volk', 'Seren', 'Iko', 'Maelis', 'Grim', 'Thalia'];
  const EPITHETS = ['Cinza', 'Vidro', 'Corvo', 'Faísca', 'Meia-Noite', 'Ferrugem', 'Eco', 'Espinho', 'Aurora',
    'Sucata', 'Carmesim', 'Vazio', 'Relâmpago', 'Sem-Rosto'];
  const PASTS = ['fugiu de uma arena de luta', 'era cobaia de uma corporação', 'roubava peças para comer',
    'foi expulso da própria colônia', 'serviu como mercenário', 'cuidava de órfãos nas ruínas',
    'acordou sem memória num cargueiro', 'deve dinheiro a gente perigosa'];

  const PLANETS = {
    hell: { name: 'Hell (Terra)', desc: 'O que sobrou do lar. Cinzas, gangues e sobreviventes.', races: ['humano', 'cinza'], danger: 0 },
    nyx: { name: 'Nyx-9', desc: 'Lua-cidade de neon onde tudo está à venda.', races: ['sintetico', 'karn'], danger: 1 },
    aurelia: { name: 'Aurélia', desc: 'Palácios dourados, segredos podres.', races: ['etereo', 'vesk'], danger: 2 },
  };

  // kind: altruista paga pouco e puxa para herói; mercenaria paga muito e puxa para vilão
  const MISSIONS = {
    hell: [
      ['Caravana sob ataque', 'altruista', [6, 5, 4, 2, 2]], ['Cobrança de dívida', 'mercenaria', [6, 4, 3, 4, 2]],
      ['Água para o abrigo 12', 'altruista', [2, 6, 5, 3, 3]], ['Saque ao bunker lacrado', 'mercenaria', [4, 4, 5, 1, 6]],
    ],
    nyx: [
      ['Sequestro no setor baixo', 'altruista', [5, 3, 6, 4, 4]], ['Espionagem corporativa', 'mercenaria', [2, 2, 6, 5, 7]],
      ['Apagão no hospital', 'altruista', [1, 4, 4, 3, 8]], ['Escolta de um chefão', 'mercenaria', [7, 6, 3, 5, 2]],
    ],
    aurelia: [
      ['Greve nas minas reais', 'altruista', [3, 5, 3, 8, 5]], ['Roubo da joia do regente', 'mercenaria', [4, 3, 8, 6, 6]],
      ['Praga nos jardins suspensos', 'altruista', [3, 7, 4, 4, 8]], ['Silenciar uma testemunha', 'mercenaria', [8, 4, 7, 3, 5]],
    ],
  };

  const DILEMMAS = [
    { text: 'Encontrei um cofre cheio durante a última patrulha. Ninguém viu.', choices: [
      ['Devolva. Alguém depende disso.', 'compaixao', 12], ['Traga para a nave. Precisamos comer.', 'lucro', -10], ['Regra é regra: entregue às autoridades.', 'disciplina', 8]] },
    { text: 'Um sujeito que me torturou está preso no porão de um cargueiro. Posso acabar com isso.', choices: [
      ['Você é melhor que ele. Deixe-o viver.', 'compaixao', 14], ['A escolha é sua.', 'liberdade', -8], ['Venda a localização a quem pagar mais.', 'lucro', -12]] },
    { text: 'Não quero mais seguir ordens. Por que eu deveria?', choices: [
      ['Porque gente morre quando cada um faz o que quer.', 'disciplina', 8], ['Não precisa. Fique se quiser.', 'liberdade', -4], ['Porque o esquadrão é sua família agora.', 'compaixao', 8]] },
    { text: 'Tive um pesadelo. Acho que não sirvo para isso.', choices: [
      ['Senta. Me conta tudo.', 'compaixao', 8], ['Treino resolve. Levanta.', 'disciplina', 2], ['Pense no dinheiro que isso vai dar.', 'lucro', -8]] },
    { text: 'Uma corporação me ofereceu um contrato por fora.', choices: [
      ['Aceite e divida com a nave.', 'lucro', -10], ['Eles usam gente como nós. Recuse.', 'compaixao', 10], ['Proibido. Ponto final.', 'disciplina', 4]] },
    { text: 'Aquelas crianças do porto pediram ajuda. Não têm como pagar.', choices: [
      ['Vá. É para isso que existimos.', 'compaixao', 14], ['De graça, não.', 'lucro', -12], ['Só na sua folga.', 'liberdade', 4]] },
  ];

  // Elenco fixo opcional, preenchido por assets/elenco.js. Sem ele, todos os heróis são aleatórios.
  const CHARACTERS = {};
  const KEYART = [];

  const data = { CHARACTERS, KEYART, STATS, RACES, POWERS, TRAITS, NAMES, EPITHETS, PASTS, PLANETS, MISSIONS, DILEMMAS };
  if (typeof module !== 'undefined') module.exports = data;
  else root.DATA = data;
})(this);
