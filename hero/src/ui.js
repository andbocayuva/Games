(function () {
  const D = window.DATA;
  const KEY = 'hero-save-v1';
  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');
  const esc = Art.esc;

  const LOSSES = {
    familia: 'minha família', casa: 'minha casa', nome: 'meu nome e minha honra', futuro: 'o futuro que eu tinha',
  };
  const STYLES = {
    acolhedor: ['Acolhedor', 'conversas que agradam rendem mais lealdade'],
    rigido: ['Rígido', 'treinos rendem mais XP'],
    pragmatico: ['Pragmático', 'missões pagam 15% a mais'],
  };

  let storage = null;
  try { storage = window.localStorage; } catch { /* modo privado: joga sem salvar */ }

  let state = Game.load(storage && storage.getItem(KEY));
  const ui = {
    screen: 'title', tab: 'nave', heroId: null, missionId: null, team: [], planet: null, report: null,
    draft: { name: '', loss: 'familia', style: 'acolhedor', look: { race: 'humano', skin: 1, hair: 0, style: 0, eyes: 0, coat: 0, extra: 1 } },
  };

  const save = () => { try { storage && storage.setItem(KEY, JSON.stringify(state)); } catch { /* sem espaço */ } };

  let toastTimer;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4200);
  }
  const done = (result) => { toast(result.text); save(); render(); };

  const bar = (label, value, cls) => `<div class="bar ${cls}"><span>${label}</span><i style="--v:${value}%"></i><b>${value}</b></div>`;
  const tag = (h) => `<span class="tag ${Game.alignLabel(h.align)[0]}">${Game.alignLabel(h.align)}</span>`;
  const status = (h) => h.injured ? `Ferido (${h.injured}d)` : h.busy ? 'Já agiu hoje' : h.energy < 25 ? 'Exausto' : 'Disponível';
  const statList = (h) => D.STATS.map((s, i) => `<li><span>${s}</span><i style="--v:${h.stats[i] * 10}%"></i><b>${h.stats[i]}</b></li>`).join('');

  // personagens do elenco usam a arte pintada; sem o arquivo, cai no retrato desenhado
  const face = (h) => h.char ? `<img class="art" src="assets/personagens/${h.char}-rosto.webp" alt="${esc(h.name)}" data-look='${JSON.stringify(h.look)}'>` : Art.portrait(h.look, h.name);
  const race = (h) => h.char ? h.race : D.RACES[h.race].name;
  const power = (h) => h.char ? h.power : D.POWERS[h.power].name;

  const card = (h, action = 'open-hero', extra = '') => `<button class="card ${extra}" data-action="${action}" data-id="${h.id}">
    ${face(h)}
    <strong>${esc(h.name)}</strong><em>"${esc(h.alias)}"</em>
    <small>${race(h)}<br>${power(h)}</small>
    ${tag(h)}<small class="status">${status(h)}${h.dilemma !== null ? ' · <b>quer falar</b>' : ''}</small></button>`;

  // ---------- telas ----------
  const screens = {
    title: () => `<div class="keyart" aria-hidden="true">${D.KEYART.map((k) => `<img src="assets/personagens/${k}-acao.webp" alt="">`).join('')}</div><section class="title">
      <p class="kicker">Depois do fim da Terra, ninguém mais salva ninguém</p>
      <h1>Hero<span>?!</span></h1>
      <p>Forme o seu esquadrão. Alimente, treine, oriente. E torça para não criar monstros.</p>
      <div class="row">
        ${state ? '<button class="btn primary" data-action="continue">Continuar</button>' : ''}
        <button class="btn ${state ? '' : 'primary'}" data-action="new">Novo jogo</button>
      </div></section>`,

    create: () => {
      const d = ui.draft;
      const stepper = (key, label, n) => `<div class="stepper"><span>${label}</span><button data-action="look" data-key="${key}" data-n="${n}" data-d="-1" aria-label="${label} anterior">‹</button><b>${d.look[key] + 1}/${n}</b><button data-action="look" data-key="${key}" data-n="${n}" data-d="1" aria-label="próximo ${label}">›</button></div>`;
      return `<section class="create panel">
        <div class="story"><h2>A fuga de Hell</h2>
        <p>A Terra agora se chama Hell, e o nome é justo. Você nasceu nas cinzas, perdeu tudo o que tinha e comprou uma passagem para o espaço com a única coisa que restava: uma dívida.</p>
        <p>Lá fora, quem tem poder usa para si. Heróis não dão lucro. Se você quer teto, comida e alguém que lute ao seu lado, vai ter que criar os seus.</p></div>
        <div class="mentor">
          <div class="face">${Art.portrait(d.look, 'seu mentor')}</div>
          <div>
            <label>Seu nome<input id="name" maxlength="20" value="${esc(d.name)}" placeholder="Vael"></label>
            ${stepper('skin', 'Pele', 4)}${stepper('style', 'Cabelo', 6)}${stepper('hair', 'Cor do cabelo', 6)}${stepper('eyes', 'Olhos', 5)}${stepper('coat', 'Casaco', 6)}${stepper('extra', 'Marca', 4)}
          </div>
        </div>
        <label>O que Hell tirou de você?<select data-field="loss">${Object.entries(LOSSES).map(([k, v]) => `<option value="${k}" ${d.loss === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <fieldset><legend>Que mentor você é?</legend>${Object.entries(STYLES).map(([k, [n, t]]) => `<button class="choice ${d.style === k ? 'on' : ''}" data-action="style" data-id="${k}"><strong>${n}</strong><small>${t}</small></button>`).join('')}</fieldset>
        <button class="btn primary" data-action="start">Partir</button></section>`;
    },

    game: () => `<header class="hud">
        <div class="who"><div class="mini">${Art.portrait(state.mentor.look, 'mentor')}</div><div><strong>${esc(state.mentor.name)}</strong><small>Dia ${state.day}</small></div></div>
        <div class="res"><span>₵ <b>${state.credits}</b></span><span>★ <b>${state.rep}</b></span><span>🛏 <b>${state.heroes.length}/${Game.capacity(state)}</b></span></div>
        <button class="btn primary" data-action="end-day">Encerrar o dia</button>
      </header>
      <nav>${[['nave', 'Nave'], ['esquadrao', 'Esquadrão'], ['missoes', 'Missões'], ['explorar', 'Explorar']].map(([k, n]) => `<button class="${ui.tab === k ? 'on' : ''}" data-action="tab" data-id="${k}">${n}</button>`).join('')}</nav>
      <section class="content">${tabs[ui.tab]()}</section>
      ${modal()}`,
  };

  const tabs = {
    nave: () => {
      const rooms = [['dorm', 'Dormitório', '+2 camas'], ['mess', 'Refeitório', 'mais lealdade por refeição'], ['training', 'Sala de treino', 'mais XP por treino']];
      const foodCost = state.heroes.length * Game.MEALS[state.meal].cost;
      return `<div class="stage">${Art.ship(state)}</div>
        <div class="grid3">${rooms.map(([k, n, t]) => `<div class="panel"><h3>${n} · nv ${state.rooms[k]}</h3><p>${t}</p>${state.rooms[k] >= Game.ROOM_MAX ? '<p>Nível máximo</p>' : `<button class="btn" data-action="upgrade" data-id="${k}">Ampliar · ${Game.upgradeCost(state, k)} ₵</button>`}</div>`).join('')}</div>
        <div class="panel"><h3>Cardápio do dia · ${foodCost} ₵</h3><div class="row">${Object.entries(Game.MEALS).map(([k, m]) => `<button class="choice ${state.meal === k ? 'on' : ''}" data-action="meal" data-id="${k}"><strong>${m.name}</strong><small>${m.cost} ₵ por herói</small></button>`).join('')}</div>
        ${state.credits < foodCost ? '<p class="warn">Faltam créditos para alimentar todo mundo.</p>' : ''}</div>
        <div class="panel log"><h3>Diário de bordo</h3>${state.log.length ? state.log.slice(0, 6).map((l) => `<p>${esc(l)}</p>`).join('') : '<p>Nada ainda. Mande alguém para a primeira missão.</p>'}</div>`;
    },

    esquadrao: () => `${state.heroes.length ? `<div class="cards">${state.heroes.map((h) => card(h)).join('')}</div>` : '<p class="empty">A nave está vazia. Há alguém esperando em Explorar.</p>'}
      ${state.enemies.length ? `<h3>Inimigos que você criou</h3><div class="cards">${state.enemies.map((e) => `<div class="card enemy">${face(e.hero)}<strong>${esc(e.hero.name)}</strong><em>"${esc(e.hero.alias)}"</em><small>Visto perto de ${D.PLANETS[e.planet].name}</small></div>`).join('')}</div>` : ''}`,

    missoes: () => !state.missions.length ? '<p class="empty">Nenhum chamado por hoje. Encerre o dia para receber novos.</p>' : `<div class="missions">${state.missions.map((m) => `<article class="mission panel ${m.enemyId ? 'hunt' : ''}">
        ${Art.planet(m.planet)}
        <div><h3>${esc(m.title)}</h3><p>${D.PLANETS[m.planet].name} · ${m.enemyId ? 'caçada' : m.kind === 'altruista' ? 'altruísta' : 'mercenária'}</p>
        <p><b>${m.reward} ₵</b> · ★ ${m.rep} · ${m.easy || m.enemyId ? 'sem prazo' : `expira em ${m.days}d`}</p>
        <button class="btn" data-action="open-mission" data-id="${m.id}">Escalar equipe</button></div>
        ${Art.radar(m.req)}</article>`).join('')}</div>`,

    explorar: () => `<div class="grid3">${Object.entries(D.PLANETS).map(([id, p]) => `<button class="panel world-card ${ui.planet === id ? 'on' : ''}" data-action="planet" data-id="${id}">${Art.planet(id)}<h3>${p.name}</h3><p>${p.desc}</p></button>`).join('')}</div>
      ${ui.planet ? `<h3>Quem vai para ${D.PLANETS[ui.planet].name}?</h3><div class="cards">${state.heroes.map((h) => card(h, 'explore', Game.canAct(h) ? '' : 'off')).join('') || '<p class="empty">Recrute alguém primeiro.</p>'}</div>` : '<p class="empty">Escolha um planeta para procurar novos recrutas.</p>'}
      ${state.leads.length ? `<h3>Esperando uma resposta sua</h3><div class="cards">${state.leads.map((l) => `<div class="card">${face(l.hero)}<strong>${esc(l.hero.name)}</strong><em>"${esc(l.hero.alias)}"</em><small>${race(l.hero)}<br><b>${power(l.hero)}</b>${l.hero.effect ? ': ' + l.hero.effect : ''}<br>${D.TRAITS[l.hero.trait].name} · ${esc(l.hero.past)}</small><ul class="stats">${statList(l.hero)}</ul><button class="btn primary" data-action="recruit" data-id="${l.id}">Recrutar · ${l.cost ? l.cost + ' ₵' : 'grátis'}</button><small>parte em ${l.days}d</small></div>`).join('')}</div>` : ''}`,
  };

  const wrap = (inner) => `<div class="overlay" data-action="close"><div class="modal panel" role="dialog" aria-modal="true"><button class="x" data-action="close" aria-label="Fechar">✕</button>${inner}</div></div>`;

  function modal() {
    if (ui.report) {
      return wrap(`<h2>Dia ${state.day}</h2>${ui.report.length ? ui.report.map((r) => `<p>${esc(r)}</p>`).join('') : '<p>Uma noite tranquila. Coisa rara.</p>'}<button class="btn primary" data-action="close">Seguir</button>`);
    }
    const h = state.heroes.find((x) => x.id === ui.heroId);
    if (h) {
      const dilemma = h.dilemma === null ? '' : `<div class="dilemma"><p>"${D.DILEMMAS[h.dilemma].text}"</p>${D.DILEMMAS[h.dilemma].choices.map(([t], i) => `<button class="choice" data-action="answer" data-id="${h.id}" data-n="${i}">${t}</button>`).join('')}</div>`;
      const splash = h.char ? `<img class="splash" src="assets/personagens/${h.char}-acao.webp" alt="">` : '';
      return wrap(`${splash}<div class="sheet">
        <div class="face">${face(h)}</div>
        <div><h2>${esc(h.name)} <em>"${esc(h.alias)}"</em></h2>
          <p>${race(h)} · ${D.TRAITS[h.trait].name}<br><b>${power(h)}</b>${h.effect ? `: ${h.effect}.<br><small>Fraqueza: ${h.weakness}</small>` : ''}<br><small>${h.story ? esc(h.story) : `Antes da nave, ${esc(h.past)}.`}</small></p>
          ${tag(h)} <small>nível ${h.level} · ${h.xp}/30 XP · ${status(h)}</small>
          <div class="align"><span>Vilão</span><i style="--v:${(h.align + 100) / 2}%"></i><span>Herói</span></div>
          ${bar('Lealdade', h.loyalty, h.loyalty < 30 ? 'low' : '')}${bar('Energia', h.energy, '')}
          <ul class="stats">${statList(h)}</ul>
          ${h.points ? `<p>${h.points} ponto(s): ${D.STATS.map((s, i) => `<button class="btn small" data-action="point" data-id="${h.id}" data-n="${i}">+${s}</button>`).join('')}</p>` : ''}
        </div></div>
        ${dilemma}
        <div class="row"><button class="btn" data-action="act" data-id="${h.id}" data-n="elogiar" ${h.talked ? 'disabled' : ''}>Elogiar</button>
        <button class="btn" data-action="act" data-id="${h.id}" data-n="repreender" ${h.talked ? 'disabled' : ''}>Repreender</button>
        <button class="btn" data-action="train" data-id="${h.id}" ${Game.canAct(h) ? '' : 'disabled'}>Treinar</button></div>`);
    }
    const m = state.missions.find((x) => x.id === ui.missionId);
    if (m) {
      const team = ui.team.map((id) => state.heroes.find((x) => x.id === id)).filter(Boolean);
      const chance = team.length ? Math.round(Game.successChance(m.req, team, m.kind) * 100) : 0;
      return wrap(`<h2>${esc(m.title)}</h2><p>${m.kind === 'altruista' ? 'Um Herói na equipe dá +10%.' : 'Um Vilão na equipe dá +10%, mas pode embolsar parte do pagamento.'}${m.dirty ? ' <b>Heróis se recusam a ir.</b>' : ''}</p><p>Até ${m.slots} heróis. Vermelho é o que a missão pede; azul é a sua equipe.</p>
        <div class="brief">${Art.radar(m.req, team.length ? Game.teamStats(team) : null)}<div class="chance"><b>${chance}%</b><span>chance de sucesso</span></div></div>
        <div class="cards small">${state.heroes.map((x) => card(x, 'toggle', `${ui.team.includes(x.id) ? 'on' : ''} ${Game.canAct(x, Game.missionCost(x)) ? '' : 'off'}`)).join('') || '<p class="empty">Sem heróis. Recrute em Explorar.</p>'}</div>
        <button class="btn primary" data-action="dispatch" ${team.length ? '' : 'disabled'}>Despachar</button>`);
    }
    return '';
  }

  // ---------- ações ----------
  const closeModal = () => { ui.report = null; ui.heroId = null; ui.missionId = null; ui.team = []; };
  const actions = {
    new: () => {
      if (state && !confirm('Começar de novo apaga o jogo salvo. Continuar?')) return;
      ui.screen = 'create';
      render();
    },
    continue: () => { ui.screen = 'game'; render(); },
    look: ({ key, n, d }) => { ui.draft.look[key] = (ui.draft.look[key] + +d + +n) % +n; render(); },
    style: ({ id }) => { ui.draft.style = id; render(); },
    start: () => {
      const mentor = { ...ui.draft, name: ui.draft.name.trim() || 'Vael', look: { ...ui.draft.look } };
      state = Game.newGame(mentor, Date.now() % 2147483647);
      Object.assign(ui, { screen: 'game', tab: 'nave' });
      closeModal();
      save();
      render();
      toast(`${state.heroes[0].name} chegou primeiro à nave e quer conversar.`);
    },
    tab: ({ id }) => { ui.tab = id; ui.planet = null; render(); },
    'open-hero': ({ id }) => { closeModal(); ui.heroId = id; render(); },
    'open-mission': ({ id }) => { closeModal(); ui.missionId = id; render(); },
    close: () => { closeModal(); render(); },
    toggle: ({ id }) => {
      const m = state.missions.find((x) => x.id === ui.missionId);
      const h = state.heroes.find((x) => x.id === id);
      if (ui.team.includes(id)) ui.team = ui.team.filter((x) => x !== id);
      else if (!Game.canAct(h, Game.missionCost(h))) toast(`${h.name}: ${Game.canAct(h) ? 'sem energia para uma missão' : status(h).toLowerCase()}.`);
      else if (ui.team.length >= m.slots) toast(`Essa missão leva no máximo ${m.slots}.`);
      else ui.team.push(id);
      render();
    },
    dispatch: () => {
      const r = Game.runMission(state, ui.missionId, ui.team);
      if (r.ok) closeModal();
      done(r);
    },
    planet: ({ id }) => { ui.planet = id; render(); },
    explore: ({ id }) => done(Game.explore(state, ui.planet, id)),
    recruit: ({ id }) => done(Game.recruit(state, id)),
    answer: ({ id, n }) => done(Game.answer(state, id, +n)),
    act: ({ id, n }) => done(Game.act(state, id, n)),
    train: ({ id }) => done(Game.train(state, id)),
    point: ({ id, n }) => done(Game.spendPoint(state, id, +n)),
    upgrade: ({ id }) => done(Game.upgrade(state, id)),
    meal: ({ id }) => { state.meal = id; save(); render(); },
    'end-day': () => {
      const report = Game.endDay(state);
      closeModal();
      ui.report = report;
      save();
      render();
    },
  };

  let lastView = '';
  function render() {
    const modalScroll = app.querySelector('.modal')?.scrollTop || 0;
    app.innerHTML = screens[ui.screen]();
    const view = [ui.screen, ui.tab, ui.heroId, ui.missionId, !!ui.report].join();
    const same = view === lastView;
    const box = app.querySelector('.modal');
    if (box && same) box.scrollTop = modalScroll;
    if (!same) window.scrollTo(0, 0);
    lastView = view;
  }

  // o evento de erro de imagem não borbulha, então é capturado
  app.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName !== 'IMG') return;
    if (img.dataset.look) img.outerHTML = Art.portrait(JSON.parse(img.dataset.look), img.alt);
    else img.remove();
  }, true);
  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    // clique dentro do painel não fecha o modal
    if (el.classList.contains('overlay') && e.target !== el) return;
    actions[el.dataset.action](el.dataset);
  });
  app.addEventListener('input', (e) => { if (e.target.id === 'name') ui.draft.name = e.target.value; });
  app.addEventListener('change', (e) => { if (e.target.dataset.field) ui.draft[e.target.dataset.field] = e.target.value; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.screen === 'game') actions.close(); });
  addEventListener('pointermove', (e) => {
    const root = document.documentElement.style;
    root.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
    root.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
  });

  render();
})();
