// Elenco do InSpace, de Andrew Bocayuva. Atributos e poderes não definidos nos guias são propostas.
(function (D) {
  Object.assign(D.CHARACTERS, {
    calisto: { story: 'Tenente da Penumbra, subiu obedecendo e nunca leu uma ordem duas vezes. Agora caça um fugitivo que carrega uma lista onde o nome dela aparece.', name: 'Calisto', alias: 'Tenente', race: 'Humana de Hell', trait: 'leal', align: -5, stats: [7, 6, 6, 6, 5],
      perk: 'comando', power: 'Comando de Caçada', effect: '+5% de sucesso para a equipe', weakness: 'Obedece antes de perguntar.',
      past: 'comandava a caçada da Penumbra, o Exército Real de Hell' },
    brian: { story: 'Roubava carga para a coroa até abrir o contêiner errado. Diz que só quer ficar vivo, mas não fala da vez em que voltou para buscar alguém.', name: 'Brian Starz', alias: 'O Fugitivo', race: 'Humano de Hell', trait: 'rebelde', align: 0, stats: [5, 6, 8, 6, 4],
      perk: 'fuga', power: 'Rota de Fuga', effect: 'falhas não custam reputação', weakness: 'Deixa gente para trás.',
      past: 'vive fugindo da Penumbra' },
    bat: { story: 'Banido de quase todo planeta, aceita qualquer contrato que pague, menos os da coroa. Não lembra se pediu o braço que carrega.', name: 'Bat', alias: 'Cavaleiro do Caos', race: 'Humano reconstruído', trait: 'frio', align: -25, stats: [9, 6, 5, 2, 5],
      perk: 'nano', power: 'Braço Nanorrobótico', effect: '+10% de sucesso, mas a recarga gasta 45 de energia', weakness: 'Quanto mais forte o disparo, maior a recarga.',
      past: 'foi banido da maioria dos planetas como mercenário' },
    p1: { story: 'Entrou na Penumbra para pagar a dívida da família. Faz todo mundo rir para ninguém notar que ela duvida das ordens.', name: 'P1', alias: 'A Velocista', race: 'Caçadora da Penumbra', trait: 'idealista', align: 25, stats: [4, 5, 9, 7, 4],
      perk: 'veloz', power: 'Passo Relâmpago', effect: 'missões gastam só 25 de energia', weakness: 'Acredita fácil demais.',
      past: 'escondia um coração meigo sob o uniforme gótico' },
    p2: { story: 'Viu um oficial abandonar a própria unidade em combate. Desde então ataca antes que decidam por ela.', name: 'P2', alias: 'A Fúria', race: 'Caçadora da Penumbra', trait: 'ambicioso', align: -35, stats: [8, 5, 7, 2, 4],
      perk: 'caca', power: 'Fúria de Caça', effect: '+10% em missões mercenárias', weakness: 'Não tem paciência com ninguém.',
      past: 'luta com revólver laser e faca de vibranium' },
    p3: { story: 'Foi treinada para não sentir, e o treino falhou em parte: ela anota o nome de cada alvo.', name: 'P3', alias: 'A Silenciosa', race: 'Caçadora da Penumbra', trait: 'frio', align: -20, stats: [7, 4, 7, 2, 7],
      perk: 'solo', power: 'Garras de Gárgula', effect: '+15% quando vai sozinha', weakness: 'Não se abre com ninguém.',
      past: 'executava alvos sem demonstrar emoção' },
    p4: { story: 'Só a cabeça sobreviveu à tragédia. As paisagens tatuadas no corpo novo são lugares que ela não reconhece.', name: 'P4', alias: 'Oásis de Hell', race: 'Corpo reconstruído', trait: 'medroso', align: 5, stats: [8, 9, 6, 3, 3],
      perk: 'reconstruida', power: 'Corpo Reconstruído e Espada-Serpente', effect: 'nunca fica ferida', weakness: 'Perdeu a memória.',
      past: 'só teve a cabeça salva de uma tragédia no planeta natal' },
    p5: { story: 'Abandonada por Brian numa estação de piratas, diz que a caçada é só diversão. A nuvem negra discorda.', name: 'P5', alias: 'Bruxa da Lua', race: 'Anã lunar', trait: 'rebelde', align: -10, stats: [6, 3, 4, 8, 8],
      perk: 'nuvem', power: 'Nuvem Negra', effect: '+10% quando vai em equipe (os tentáculos prendem o inimigo)', weakness: 'Trata tudo como brincadeira.',
      past: 'era prisioneira da Penumbra e aceitou a caçada por diversão' },
  });
  D.KEYART.push('bat', 'p3', 'p5');
})(typeof module !== 'undefined' ? require('../src/data.js') : window.DATA);
