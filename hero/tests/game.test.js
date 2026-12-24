const test = require('node:test');
const assert = require('node:assert');
const Game = require('../src/game.js');

const fresh = (seed = 7) => Game.newGame({ name: 'Vael', loss: 'familia', style: 'acolhedor', look: {} }, seed);

test('começa com um herói, uma missão fácil e créditos', () => {
  const s = fresh();
  assert.equal(s.heroes.length, 1);
  assert.ok(s.missions.some((m) => m.easy));
  assert.ok(s.credits > 0);
  assert.equal(s.heroes[0].stats.length, 5);
});

test('mesma semente gera o mesmo jogo; sementes diferentes, heróis diferentes', () => {
  assert.deepEqual(fresh(3), fresh(3));
  const names = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => fresh(n).heroes[0].name));
  assert.ok(names.size > 3);
});

test('chance de sucesso fica entre 5% e 97% e sobe com sinergia', () => {
  const weak = { id: 'a', stats: [1, 1, 1, 1, 1], bonds: {} };
  const strong = { id: 'b', stats: [10, 10, 10, 10, 10], bonds: {} };
  assert.equal(Game.successChance([10, 10, 10, 10, 10], [weak]), 0.05);
  assert.equal(Game.successChance([3, 3, 3, 3, 3], [strong]), 0.97);
  const req = [8, 8, 8, 8, 8];
  const a = { id: 'a', stats: [3, 3, 3, 3, 3], bonds: {} };
  const b = { id: 'b', stats: [3, 3, 3, 3, 3], bonds: {} };
  const before = Game.successChance(req, [a, b]);
  a.bonds.b = 10;
  assert.ok(Math.abs(Game.successChance(req, [a, b]) - before - 0.12) < 1e-9);
});

test('rótulos de alinhamento', () => {
  assert.equal(Game.alignLabel(31), 'Herói');
  assert.equal(Game.alignLabel(30), 'Anti-herói');
  assert.equal(Game.alignLabel(-30), 'Anti-herói');
  assert.equal(Game.alignLabel(-31), 'Vilão');
});

test('missão: gasta energia, recusa repetido, cansado, ferido e ocupado', () => {
  const s = fresh();
  const h = s.heroes[0];
  const m = s.missions.find((x) => x.easy);
  assert.equal(Game.runMission(s, m.id, [h.id, h.id]).ok, false);
  assert.equal(Game.runMission(s, m.id, []).ok, false);
  h.energy = 10;
  assert.equal(Game.runMission(s, m.id, [h.id]).ok, false);
  h.energy = 100;
  h.injured = 2;
  assert.equal(Game.runMission(s, m.id, [h.id]).ok, false);
  h.injured = 0;
  assert.equal(Game.runMission(s, m.id, [h.id]).ok, true);
  assert.ok(h.energy < 100);
  assert.equal(Game.train(s, h.id).ok, false);
});

test('sem créditos o dia passa, a lealdade cai e a missão fácil continua', () => {
  const s = fresh();
  s.credits = 0;
  const before = s.heroes[0].loyalty;
  Game.endDay(s);
  assert.equal(s.credits, 0);
  assert.equal(s.day, 2);
  assert.ok(s.heroes[0].loyalty < before);
  assert.ok(s.missions.some((m) => m.easy));
});

test('deserção vira inimigo se alinhamento negativo, e o esquadrão vazio ganha recruta grátis', () => {
  const s = fresh();
  s.heroes[0].loyalty = 1;
  s.heroes[0].align = -50;
  Game.endDay(s);
  assert.equal(s.heroes.length, 0);
  assert.equal(s.enemies.length, 1);
  const lead = s.leads.find((l) => l.cost === 0);
  assert.ok(lead);
  assert.ok(s.missions.some((m) => m.enemyId === s.enemies[0].id));
  assert.equal(Game.recruit(s, lead.id).ok, true);
  assert.equal(s.heroes.length, 1);
});

test('dormitório limita o recrutamento e a melhoria amplia', () => {
  const s = fresh();
  s.credits = 1000;
  const lead = (id) => ({ id, cost: 0, days: 3, hero: { ...s.heroes[0], id: 'h-' + id, bonds: {} } });
  s.leads = [lead('a'), lead('b')];
  assert.equal(Game.recruit(s, 'a').ok, true);
  assert.equal(Game.recruit(s, 'b').ok, false);
  assert.equal(Game.upgrade(s, 'dorm').ok, true);
  assert.equal(Game.recruit(s, 'b').ok, true);
});

test('mentoria: resposta ao dilema move alinhamento e só vale uma vez', () => {
  const s = fresh();
  const h = s.heroes[0];
  h.dilemma = 0;
  const before = h.align;
  assert.equal(Game.answer(s, h.id, 0).ok, true);
  assert.notEqual(h.align, before);
  assert.equal(h.dilemma, null);
  assert.equal(Game.answer(s, h.id, 0).ok, false);
  assert.equal(Game.act(s, h.id, 'elogiar').ok, true);
  assert.equal(Game.act(s, h.id, 'elogiar').ok, false);
});

test('load recusa save inválido', () => {
  assert.equal(Game.load('lixo'), null);
  assert.equal(Game.load('{"v":99}'), null);
  assert.equal(Game.load('{"v":1}'), null);
  assert.equal(Game.load(null), null);
  assert.equal(Game.load(JSON.stringify(fresh())).day, 1);
});

test('muitos dias seguidos não quebram o jogo', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = fresh(seed);
    for (let d = 0; d < 80; d++) {
      for (const l of [...s.leads]) Game.recruit(s, l.id);
      for (const h of [...s.heroes]) {
        if (h.dilemma !== null) Game.answer(s, h.id, d % 3);
        const m = s.missions[d % s.missions.length];
        if (d % 4 === 0) Game.explore(s, 'nyx', h.id);
        else if (m) Game.runMission(s, m.id, [h.id]);
      }
      Game.upgrade(s, 'dorm');
      Game.endDay(s);
      assert.ok(s.credits >= 0);
      assert.ok(s.heroes.length || s.leads.some((l) => l.cost === 0));
      for (const h of s.heroes) {
        assert.ok(h.align >= -100 && h.align <= 100);
        assert.ok(h.stats.every((v) => v >= 1 && v <= 10));
      }
    }
  }
});

test('alinhamento pesa: bônus no tipo de missão certo e herói recusa serviço sujo', () => {
  const h = { id: 'a', stats: [4, 4, 4, 4, 4], bonds: {}, align: 50 };
  const req = [6, 6, 6, 6, 6];
  const base = Game.successChance(req, [h]);
  assert.ok(Math.abs(Game.successChance(req, [h], 'altruista') - base - 0.1) < 1e-9);
  assert.equal(Game.successChance(req, [h], 'mercenaria'), base);
  h.align = -50;
  assert.ok(Game.successChance(req, [h], 'mercenaria') > base);

  const s = fresh();
  s.heroes[0].align = 60;
  s.missions.push({ id: 'x', planet: 'aurelia', title: 'Silenciar uma testemunha', kind: 'mercenaria', req, slots: 3, reward: 100, rep: 2, days: 2, dirty: true });
  assert.equal(Game.runMission(s, 'x', [s.heroes[0].id]).ok, false);
});

test('missão que contraria a personalidade custa lealdade', () => {
  const run = (trait) => {
    const s = fresh(11);
    Object.assign(s.heroes[0], { trait, align: 0, loyalty: 60, stats: [10, 10, 10, 10, 10] });
    s.missions.push({ id: 'x', planet: 'hell', title: 't', kind: 'mercenaria', req: [1, 1, 1, 1, 1], slots: 3, reward: 10, rep: 1, days: 2 });
    Game.runMission(s, 'x', [s.heroes[0].id]);
    return s.heroes[0].loyalty;
  };
  assert.equal(run('leal') - run('idealista'), 4);
});

test('elogio repetido rende metade', () => {
  const s = fresh();
  const h = s.heroes[0];
  Object.assign(h, { trait: 'leal', loyalty: 50, dilemma: null });
  Game.act(s, h.id, 'elogiar');
  assert.equal(h.loyalty, 56);
  Game.endDay(s);
  h.loyalty = 50;
  h.dilemma = null;
  Game.act(s, h.id, 'elogiar');
  assert.equal(h.loyalty, 53);
});

test('negligência corrói a lealdade, a nave custa manutenção e missões só voltam no dia seguinte', () => {
  const s = fresh();
  Object.assign(s.heroes[0], { loyalty: 60, dilemma: null });
  Game.endDay(s);
  assert.equal(s.heroes[0].loyalty, 59);
  assert.equal(s.credits, 120 - 12 - 15);
  const before = s.missions.length;
  Game.runMission(s, s.missions.find((m) => m.easy).id, [s.heroes[0].id]);
  assert.equal(s.missions.length, before - 1);
  Game.endDay(s);
  assert.ok(s.missions.some((m) => m.easy));
});

test('missão exige a energia que ela gasta', () => {
  const s = fresh();
  const h = s.heroes[0];
  delete h.perk;
  const m = s.missions.find((x) => x.easy);
  h.energy = Game.COST.mission - 1;
  assert.equal(Game.runMission(s, m.id, [h.id]).ok, false);
  h.energy = Game.COST.mission;
  assert.equal(Game.runMission(s, m.id, [h.id]).ok, true);
  assert.equal(h.energy, 0);
});

const DATA = require('../src/data.js');
// elenco fictício: o real é particular e não vai para o repositório
const PERKS = ['comando', 'fuga', 'nano', 'veloz', 'caca', 'solo', 'reconstruida', 'nuvem'];
for (const perk of PERKS) {
  DATA.CHARACTERS[perk] = { name: 'Teste ' + perk, alias: perk, race: 'r', trait: 'leal', align: 0, stats: [5, 5, 5, 5, 5], perk, power: perk, effect: 'e', weakness: 'w', past: 'p' };
}

test('o elenco fixo entra sem repetir ninguém e depois vêm heróis aleatórios', () => {
  assert.equal(Object.keys(DATA.CHARACTERS).length, 8);
  const s = fresh(5);
  assert.ok(DATA.CHARACTERS[s.heroes[0].char]);
  s.rooms.dorm = 50;
  for (let d = 0; d < 200; d++) {
    s.credits = 9999;
    s.heroes.forEach((h) => Object.assign(h, { busy: false, energy: 100, loyalty: 90, align: 0 }));
    Game.explore(s, 'nyx', s.heroes[0].id);
    for (const l of [...s.leads]) Game.recruit(s, l.id);
  }
  const chars = s.heroes.map((h) => h.char).filter(Boolean);
  assert.equal(chars.length, 8);
  assert.equal(new Set(chars).size, 8);
  assert.ok(s.heroes.length > 8);
});

test('sem elenco fixo o jogo começa com um herói aleatório', () => {
  const cast = { ...DATA.CHARACTERS };
  for (const k of Object.keys(cast)) delete DATA.CHARACTERS[k];
  const s = fresh(9);
  assert.equal(s.heroes.length, 1);
  assert.equal(s.heroes[0].char, undefined);
  Object.assign(DATA.CHARACTERS, cast);
});

test('poderes mudam as regras', () => {
  const h = (perk) => ({ id: perk, perk, stats: [4, 4, 4, 4, 4], bonds: {}, align: 0 });
  const req = [10, 10, 10, 10, 10];
  const gain = (perk, team, kind) => Game.successChance(req, team, kind) - Game.successChance(req, team.map((x) => ({ ...x, perk: null })), kind);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
  near(gain('comando', [h('comando')]), 0.05);
  near(gain('nano', [h('nano')]), 0.1);
  near(gain('solo', [h('solo')]), 0.15);
  near(gain('solo', [h('solo'), h('x')]), 0);
  near(gain('nuvem', [h('nuvem'), h('x')]), 0.1);
  near(gain('caca', [h('caca')], 'mercenaria'), 0.1);
  near(gain('caca', [h('caca')], 'altruista'), 0);
  assert.equal(Game.missionCost(h('nano')), 45);
  assert.equal(Game.missionCost(h('veloz')), 25);
});

test('corpo reconstruído nunca se fere e fugitivo não perde reputação', () => {
  for (const perk of ['reconstruida', 'fuga']) {
    for (let seed = 1; seed < 60; seed++) {
      const s = fresh(seed);
      s.rep = 10;
      Object.assign(s.heroes[0], { perk, stats: [1, 1, 1, 1, 1], align: 0 });
      s.missions.push({ id: 'x', planet: 'hell', title: 't', kind: 'altruista', req: [10, 10, 10, 10, 10], slots: 3, reward: 1, rep: 1, days: 2 });
      const r = Game.runMission(s, 'x', [s.heroes[0].id]);
      if (r.success) continue;
      if (perk === 'reconstruida') assert.equal(s.heroes[0].injured, 0);
      else assert.equal(s.rep, 10);
    }
  }
});
