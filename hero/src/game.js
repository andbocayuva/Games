(function (root) {
  const D = typeof require !== 'undefined' ? require('./data.js') : root.DATA;

  const MEALS = {
    racao: { name: 'Ração de carga', cost: 5, loyalty: -3 },
    decente: { name: 'Comida decente', cost: 12, loyalty: 1 },
    banquete: { name: 'Banquete', cost: 28, loyalty: 4 },
  };
  const COST = { mission: 35, explore: 25, train: 20 };
  const ROOM_MAX = 4;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const no = (text) => ({ ok: false, text });
  const yes = (text, extra) => ({ ok: true, text, ...extra });

  // RNG (mulberry32) guardado no estado: o mesmo save continua igual
  function rand(s) {
    s.seed = (s.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const int = (s, a, b) => a + Math.floor(rand(s) * (b - a + 1));
  const pick = (s, list) => list[Math.floor(rand(s) * list.length)];
  const uid = (s, p) => p + s.nextId++;

  function makeLook(s, race) {
    return {
      race,
      skin: int(s, 0, 3), hair: int(s, 0, 5), style: int(s, 0, 5), eyes: int(s, 0, 4),
      coat: int(s, 0, 5), extra: int(s, 0, 3),
    };
  }

  function makeHero(s, planet) {
    const race = planet && rand(s) < 0.75 ? pick(s, D.PLANETS[planet].races) : pick(s, Object.keys(D.RACES));
    const power = int(s, 0, D.POWERS.length - 1);
    const trait = pick(s, Object.keys(D.TRAITS));
    const stats = D.STATS.map(() => int(s, 1, 4));
    D.RACES[race].bonus.forEach((i) => (stats[i] += 1));
    stats[D.POWERS[power].stat] += 3;
    return {
      id: uid(s, 'h'),
      name: pick(s, D.NAMES),
      alias: pick(s, D.EPITHETS),
      race, power, trait,
      past: pick(s, D.PASTS),
      look: makeLook(s, race),
      stats: stats.map((v) => clamp(v, 1, 10)),
      align: clamp(D.TRAITS[trait].align + int(s, -10, 10), -100, 100),
      loyalty: 55 + int(s, 0, 15),
      energy: 100,
      injured: 0,
      busy: false,
      talked: false,
      dilemma: null,
      xp: 0,
      level: 1,
      points: 0,
      missions: 0,
      bonds: {},
    };
  }

  function makeCharacter(s, key) {
    const { stats, trait, align, ...c } = D.CHARACTERS[key];
    return {
      ...makeHero(s), ...c, char: key, trait, align,
      stats: stats.map((v) => clamp(v + int(s, -1, 0), 1, 10)),
    };
  }

  function freeCharacters(s) {
    const used = [...s.heroes, ...s.leads.map((l) => l.hero), ...s.enemies.map((e) => e.hero)].map((h) => h.char);
    return Object.keys(D.CHARACTERS).filter((k) => !used.includes(k));
  }

  function makeLead(s, planet, cost) {
    const free = freeCharacters(s);
    const hero = free.length ? makeCharacter(s, pick(s, free)) : makeHero(s, planet);
    return { id: uid(s, 'l'), hero, cost, days: 3, planet };
  }

  function makeMission(s, planet, easy) {
    const [title, kind, base] = pick(s, D.MISSIONS[planet]);
    const tier = D.PLANETS[planet].danger + Math.min(3, Math.floor(s.rep / 40));
    const scale = easy ? 0.55 : 0.85 + tier * 0.16;
    const req = base.map((v) => clamp(Math.round(v * scale) + int(s, -1, 1), 1, 10));
    const pay = (kind === 'mercenaria' ? 110 : 55) * (easy ? 0.7 : 1 + tier * 0.35);
    return {
      id: uid(s, 'm'), planet, title, kind, req, easy: !!easy,
      slots: easy ? 2 : 3,
      reward: Math.round(pay),
      rep: kind === 'altruista' ? 6 + tier * 2 : 2,
      days: int(s, 2, 4),
      dirty: title === 'Silenciar uma testemunha',
    };
  }

  function makeHunt(s, enemy) {
    return {
      id: uid(s, 'm'), planet: enemy.planet, title: `Deter ${enemy.hero.name} "${enemy.hero.alias}"`,
      kind: 'altruista', req: enemy.hero.stats.slice(), easy: false, slots: 3,
      reward: 130, rep: 18, days: 99, enemyId: enemy.id,
    };
  }

  function refill(s) {
    if (!s.missions.some((m) => m.easy)) s.missions.push(makeMission(s, 'hell', true));
    const planets = Object.keys(D.PLANETS);
    while (s.missions.filter((m) => !m.enemyId).length < 5) s.missions.push(makeMission(s, pick(s, planets)));
    for (const e of s.enemies) {
      if (!s.missions.some((m) => m.enemyId === e.id)) s.missions.push(makeHunt(s, e));
    }
  }

  function newGame(mentor, seed) {
    const s = {
      v: 1, seed: seed | 0, nextId: 1, day: 1, credits: 120, rep: 0, meal: 'decente',
      mentor, rooms: { dorm: 1, mess: 1, training: 1 },
      heroes: [], leads: [], missions: [], enemies: [], log: [],
    };
    const cast = Object.keys(D.CHARACTERS);
    const first = cast.length ? makeCharacter(s, pick(s, cast)) : makeHero(s, 'hell');
    first.dilemma = int(s, 0, D.DILEMMAS.length - 1);
    s.heroes.push(first);
    refill(s);
    return s;
  }

  const capacity = (s) => s.rooms.dorm * 2;
  const findHero = (s, id) => s.heroes.find((h) => h.id === id);
  const alignLabel = (n) => (n > 30 ? 'Herói' : n < -30 ? 'Vilão' : 'Anti-herói');
  const canAct = (h, cost = COST.explore) => !!h && !h.busy && !h.injured && h.energy >= cost;

  function teamStats(heroes) {
    return D.STATS.map((_, i) => Math.min(10, heroes.reduce((sum, h) => sum + h.stats[i], 0)));
  }

  function synergy(heroes) {
    let best = 0;
    for (const a of heroes) for (const b of heroes) if (a !== b) best = Math.max(best, a.bonds[b.id] || 0);
    return Math.min(0.12, best * 0.03);
  }

  // quem já escolheu um lado rende mais no serviço que combina com ele
  const motivated = (kind, heroes) =>
    (kind === 'altruista' && heroes.some((h) => h.align > 30)) ||
    (kind === 'mercenaria' && heroes.some((h) => h.align < -30));

  const missionCost = (h) => (h.perk === 'nano' ? 45 : h.perk === 'veloz' ? 25 : COST.mission);

  function powers(kind, heroes) {
    const has = (perk) => heroes.some((h) => h.perk === perk);
    return (has('comando') ? 0.05 : 0) + (has('nano') ? 0.1 : 0) + (has('solo') && heroes.length === 1 ? 0.15 : 0) +
      (has('nuvem') && heroes.length > 1 ? 0.1 : 0) + (has('caca') && kind === 'mercenaria' ? 0.1 : 0);
  }

  function successChance(req, heroes, kind) {
    const team = teamStats(heroes);
    const covered = req.reduce((sum, v, i) => sum + Math.min(v, team[i]), 0);
    const total = req.reduce((a, b) => a + b, 0);
    return clamp(Math.pow(covered / total, 2.5) + synergy(heroes) + (motivated(kind, heroes) ? 0.1 : 0) + powers(kind, heroes), 0.05, 0.97);
  }

  function gainXp(h, amount) {
    h.xp += amount;
    while (h.xp >= 30) {
      h.xp -= 30;
      h.level++;
      h.points++;
    }
  }

  const shift = (h, align, loyalty) => {
    h.align = clamp(h.align + align, -100, 100);
    h.loyalty = clamp(h.loyalty + loyalty, 0, 100);
  };

  function runMission(s, missionId, heroIds) {
    const m = s.missions.find((x) => x.id === missionId);
    if (!m) return no('Essa missão já não existe.');
    const team = [...new Set(heroIds)].map((id) => findHero(s, id));
    if (!team.length || team.length !== heroIds.length) return no('Escolha heróis diferentes para a equipe.');
    if (team.length > m.slots) return no(`Essa missão leva no máximo ${m.slots}.`);
    if (!team.every((h) => canAct(h, missionCost(h)))) return no('Há herói cansado, ferido ou ocupado na equipe.');

    const refuses = m.dirty && team.find((h) => h.align > 30);
    if (refuses) return no(`${refuses.name} se recusa a fazer esse serviço.`);

    const success = rand(s) < successChance(m.req, team, m.kind);
    const lean = m.kind === 'altruista' ? 7 : -8;
    for (const h of team) {
      h.busy = true;
      h.energy -= missionCost(h);
      h.missions++;
      const clash = (h.trait === 'idealista' && m.kind === 'mercenaria') || (h.trait === 'ambicioso' && m.kind === 'altruista');
      shift(h, lean, (success ? 2 : -5) - (clash ? 4 : 0));
      gainXp(h, success ? 18 : 8);
      for (const o of team) if (o !== h) h.bonds[o.id] = (h.bonds[o.id] || 0) + 1;
    }
    s.missions.splice(s.missions.indexOf(m), 1);

    let text;
    if (success) {
      const pay = Math.round(m.reward * (s.mentor.style === 'pragmatico' ? 1.15 : 1));
      const thief = m.kind === 'mercenaria' && team.find((h) => h.align < -30);
      const stolen = thief && rand(s) < 0.15 ? Math.round(pay / 2) : 0;
      s.credits += pay - stolen;
      s.rep += m.rep;
      text = `Sucesso em "${m.title}": +${pay - stolen} ₵, +${m.rep} de reputação.`;
      if (stolen) text += ` ${thief.name} embolsou ${stolen} ₵ do pagamento.`;
      const i = s.enemies.findIndex((e) => e.id === m.enemyId);
      if (i >= 0) {
        const [enemy] = s.enemies.splice(i, 1);
        if (rand(s) < 0.5) {
          const hero = { ...enemy.hero, align: -20, loyalty: 40, energy: 60 };
          s.leads.push({ id: uid(s, 'l'), hero, cost: 0, days: 3, planet: enemy.planet });
          text += ` ${hero.name} baixou as armas e pede uma segunda chance.`;
        } else text += ` ${enemy.hero.name} está preso.`;
      }
    } else {
      if (!team.some((h) => h.perk === 'fuga')) s.rep = Math.max(0, s.rep - 3);
      const hurt = team.filter((h) => rand(s) < 0.4 && h.perk !== 'reconstruida');
      hurt.forEach((h) => (h.injured = 2));
      text = `Falha em "${m.title}".` + (hurt.length ? ` Feridos: ${hurt.map((h) => h.name).join(', ')}.` : '');
    }
    s.log.unshift(`Dia ${s.day}: ${text}`);
    s.log.length = Math.min(s.log.length, 30);
    return yes(text, { success });
  }

  function explore(s, planetId, heroId) {
    const h = findHero(s, heroId);
    if (!D.PLANETS[planetId]) return no('Planeta desconhecido.');
    if (!canAct(h)) return no('Esse herói não pode sair hoje.');
    h.busy = true;
    h.energy -= COST.explore;
    gainXp(h, 8);
    if (rand(s) < 0.65) {
      const lead = makeLead(s, planetId, 40 + D.PLANETS[planetId].danger * 30);
      s.leads.push(lead);
      return yes(`${h.name} encontrou ${lead.hero.name} "${lead.hero.alias}" em ${D.PLANETS[planetId].name}.`, { lead });
    }
    const loot = int(s, 20, 45) * (D.PLANETS[planetId].danger + 1);
    s.credits += loot;
    return yes(`${h.name} não achou ninguém, mas voltou com sucata que vale ${loot} ₵.`);
  }

  function recruit(s, leadId) {
    const i = s.leads.findIndex((l) => l.id === leadId);
    if (i < 0) return no('Essa pessoa já foi embora.');
    if (s.heroes.length >= capacity(s)) return no('Sem cama livre. Amplie o dormitório.');
    const lead = s.leads[i];
    if (s.credits < lead.cost) return no(`Faltam ${lead.cost - s.credits} ₵.`);
    s.credits -= lead.cost;
    s.leads.splice(i, 1);
    s.heroes.push(lead.hero);
    return yes(`${lead.hero.name} entrou para o esquadrão.`);
  }

  function answer(s, heroId, choiceIndex) {
    const h = findHero(s, heroId);
    if (!h || h.dilemma === null) return no('Não há conversa pendente.');
    const choice = D.DILEMMAS[h.dilemma].choices[choiceIndex];
    if (!choice) return no('Resposta inválida.');
    const [, tag, align] = choice;
    const liked = D.TRAITS[h.trait].likes[tag];
    const bonus = s.mentor.style === 'acolhedor' && liked > 0 ? 2 : 0;
    shift(h, align, liked + bonus);
    h.dilemma = null;
    const mood = liked >= 5 ? 'ouviu e confia mais em você' : liked > 0 ? 'aceitou' : 'saiu contrariado';
    return yes(`${h.name} ${mood}.`);
  }

  function act(s, heroId, kind) {
    const h = findHero(s, heroId);
    if (!h) return no('Herói não encontrado.');
    if (h.talked) return no('Vocês já conversaram hoje.');
    const likes = D.TRAITS[h.trait].likes;
    if (kind === 'elogiar') {
      const full = h.trait === 'frio' ? 2 : 6;
      shift(h, 2, h.praised === s.day - 1 ? full / 2 : full);
      h.praised = s.day;
    }
    else if (kind === 'repreender') shift(h, likes.disciplina > 0 ? 6 : -6, likes.disciplina - 3);
    else return no('Ação desconhecida.');
    h.talked = true;
    return yes(kind === 'elogiar' ? `${h.name} gostou do elogio.` : `${h.name} levou a bronca.`);
  }

  function train(s, heroId) {
    const h = findHero(s, heroId);
    if (!canAct(h)) return no('Esse herói não pode treinar hoje.');
    h.busy = true;
    h.energy -= COST.train;
    const xp = 6 + s.rooms.training * 6 + (s.mentor.style === 'rigido' ? 4 : 0);
    gainXp(h, xp);
    return yes(`${h.name} treinou: +${xp} XP.`);
  }

  function spendPoint(s, heroId, stat) {
    const h = findHero(s, heroId);
    if (!h || !h.points) return no('Sem pontos para gastar.');
    if (!(h.stats[stat] < 10)) return no('Atributo no máximo.');
    h.points--;
    h.stats[stat]++;
    return yes(`${D.STATS[stat]} subiu.`);
  }

  const upgradeCost = (s, room) => 150 * s.rooms[room];

  function upgrade(s, room) {
    if (!(room in s.rooms)) return no('Sala desconhecida.');
    if (s.rooms[room] >= ROOM_MAX) return no('Sala no nível máximo.');
    const cost = upgradeCost(s, room);
    if (s.credits < cost) return no(`Faltam ${cost - s.credits} ₵.`);
    s.credits -= cost;
    s.rooms[room]++;
    return yes('Sala ampliada.');
  }

  function endDay(s) {
    const report = [];
    const meal = MEALS[s.meal] || MEALS.decente;
    for (const h of s.heroes) {
      if (s.credits >= meal.cost) {
        s.credits -= meal.cost;
        shift(h, 0, meal.loyalty + s.rooms.mess - 1 - 2);
      } else {
        shift(h, 0, -10);
        report.push(`${h.name} ficou sem comer.`);
      }
      h.energy = clamp(h.energy + (h.busy ? 25 : 50), 0, 100);
      if (h.injured) h.injured--;
      // dilema ignorado azeda a relação
      if (h.dilemma !== null) {
        shift(h, -3, -4);
        report.push(`Você deixou ${h.name} sem resposta.`);
        h.dilemma = null;
      }
      h.busy = false;
      h.talked = false;
    }

    const upkeep = 5 * Object.values(s.rooms).reduce((a, b) => a + b, 0);
    if (s.credits < upkeep) report.push('A nave ficou sem manutenção. O clima a bordo piorou.');
    if (s.credits < upkeep) s.heroes.forEach((h) => shift(h, 0, -3));
    s.credits = Math.max(0, s.credits - upkeep);

    for (const h of [...s.heroes]) {
      // um vilão convicto pode trair mesmo sendo bem tratado
      const betrays = h.align < -60 && rand(s) < 0.05;
      if (h.loyalty >= 15 && !betrays) continue;
      s.heroes.splice(s.heroes.indexOf(h), 1);
      if (h.align < 0) {
        s.enemies.push({ id: uid(s, 'e'), hero: h, planet: pick(s, Object.keys(D.PLANETS)) });
        report.push(`${h.name} "${h.alias}" desertou e agora é um inimigo!`);
      } else report.push(`${h.name} perdeu a fé em você e foi embora.`);
    }

    for (const h of s.heroes) {
      if (rand(s) < 0.5) h.dilemma = int(s, 0, D.DILEMMAS.length - 1);
    }

    s.day++;
    s.leads = s.leads.filter((l) => --l.days > 0);
    s.missions = s.missions.filter((m) => m.easy || m.enemyId || --m.days > 0);
    refill(s);
    if (!s.heroes.length && !s.leads.some((l) => l.cost === 0)) {
      s.leads.push(makeLead(s, 'hell', 0));
      report.push('Um sobrevivente bate à porta da nave.');
    }
    return report;
  }

  function load(json) {
    try {
      const s = JSON.parse(json);
      const lists = ['heroes', 'leads', 'missions', 'enemies', 'log'];
      return s && s.v === 1 && s.mentor && s.rooms && lists.every((k) => Array.isArray(s[k])) ? s : null;
    } catch {
      return null;
    }
  }

  const Game = {
    MEALS, COST, ROOM_MAX, newGame, missionCost, successChance, teamStats, alignLabel, canAct, capacity,
    runMission, explore, recruit, answer, act, train, spendPoint, upgrade, upgradeCost, endDay, load,
  };
  if (typeof module !== 'undefined') module.exports = Game;
  else root.Game = Game;
})(this);
