const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statsEl = document.getElementById('stats');
const hintEl = document.getElementById('hint');

const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === 't') state.skillTreeOpen = !state.skillTreeOpen;
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

const basePlayer = {
  x: 550,
  y: 330,
  r: 16,
  speed: 175,
  meleeRange: 60,
  atkCd: 0,
  counterCd: 0,
  currentLifeHp: 15,
  lifeValue: 15,
  lives: 3,
  bonusLives: 0,
  deaths: 0,
  souls: 0,
  skillPoints: 0,
  dmgMult: 1,
  magicMult: 1,
  defensePhysical: 0,
  defenseMagic: 0,
  regenDelay: 4,
  lifesteal: 0,
  shield: 0,
};

let player = JSON.parse(JSON.stringify(basePlayer));

const state = {
  phase: 'chains',
  chainProgress: 0,
  chainNeed: 14,
  chainPressLock: false,
  enemies: [],
  souls: [],
  enemySpawnTimer: 0,
  waveTime: 0,
  decisionReady: false,
  decisionMessage: '',
  sceneModifier: 'none',
  skillTreeOpen: false,
  gameOver: false,
};

const branches = {
  vida: [
    { name: '+3 Vida por vida', cost: 1, apply: () => (player.lifeValue += 3) },
    { name: 'Regen mais rápida', cost: 1, apply: () => (player.regenDelay = Math.max(1.5, player.regenDelay - 0.8)) },
    { name: 'Roubo de vida +2%', cost: 1, apply: () => (player.lifesteal += 0.02) },
  ],
  defesa: [
    { name: 'Defesa física +8%', cost: 1, apply: () => (player.defensePhysical += 0.08) },
    { name: 'Defesa mágica +8%', cost: 1, apply: () => (player.defenseMagic += 0.08) },
    { name: 'Escudo +5', cost: 1, apply: () => (player.shield += 5) },
  ],
  ataque: [
    { name: 'Dano físico +12%', cost: 1, apply: () => (player.dmgMult += 0.12) },
    { name: 'Golpe giratório', cost: 1, apply: () => (player.meleeRange += 8) },
    { name: 'Combo rápido', cost: 1, apply: () => (player.atkSpeedBoost = (player.atkSpeedBoost || 0) + 0.05) },
  ],
  poder: [
    { name: 'Dano mágico +12%', cost: 1, apply: () => (player.magicMult += 0.12) },
    { name: 'Repelir (counter +)', cost: 1, apply: () => (player.counterBoost = (player.counterBoost || 0) + 10) },
    { name: 'Corrente elétrica', cost: 1, apply: () => (player.shockAura = true) },
  ],
};

const unlocked = { vida: 0, defesa: 0, ataque: 0, poder: 0 };

function spawnEnemy(strength = 1) {
  const side = Math.floor(Math.random() * 4);
  const margin = 45;
  let x = 0, y = 0;
  if (side === 0) { x = Math.random() * canvas.width; y = margin; }
  if (side === 1) { x = canvas.width - margin; y = Math.random() * canvas.height; }
  if (side === 2) { x = Math.random() * canvas.width; y = canvas.height - margin; }
  if (side === 3) { x = margin; y = Math.random() * canvas.height; }

  state.enemies.push({
    x, y,
    r: 14,
    hp: 10 + strength * 3,
    speed: 65 + strength * 8,
    damage: 3 + strength,
    attackCd: 1 + Math.random() * 1.6,
    telegraph: 0,
    windup: 0,
    lastHit: 0,
    weapon: Math.random() < 0.25,
  });
}

for (let i = 0; i < 4; i++) spawnEnemy(1);

function resetAfterDeath() {
  player.deaths += 1;
  player.lives = Math.max(1, 3 - player.deaths) + player.bonusLives;
  player.currentLifeHp = player.lifeValue;
  player.x = 550;
  player.y = 330;
  state.phase = 'chains';
  state.chainProgress = 0;
  state.enemies = [];
  state.souls = [];
  state.waveTime = 0;
  state.enemySpawnTimer = 0;
  state.decisionReady = false;
  for (let i = 0; i < 4; i++) spawnEnemy(1 + player.deaths * 0.3);
}

function hurtPlayer(amount, type = 'physical') {
  let final = amount;
  if (type === 'physical') final *= (1 - Math.min(0.65, player.defensePhysical));
  if (type === 'magic') final *= (1 - Math.min(0.65, player.defenseMagic));

  if (player.shield > 0) {
    const absorbed = Math.min(player.shield, final);
    player.shield -= absorbed;
    final -= absorbed;
  }

  player.currentLifeHp -= final;
  player.lastDamageTime = performance.now() / 1000;

  if (player.currentLifeHp <= 0) {
    player.lives -= 1;
    if (player.lives <= 0) {
      resetAfterDeath();
    } else {
      player.currentLifeHp = player.lifeValue;
    }
  }
}

function healPlayer(amount) {
  player.currentLifeHp = Math.min(player.lifeValue, player.currentLifeHp + amount);
}

function attack() {
  const minCd = Math.max(0.12, 0.34 - (player.atkSpeedBoost || 0));
  if (player.atkCd > 0 || state.phase === 'chains' || state.skillTreeOpen) return;
  player.atkCd = minCd;

  for (const e of state.enemies) {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d <= player.meleeRange) {
      const base = (4.5 + (Math.random() * 1.5)) * player.dmgMult;
      const bonusMagic = (Math.random() < 0.2 ? 2 : 0) * player.magicMult;
      const dmg = base + bonusMagic;
      e.hp -= dmg;
      if (player.lifesteal) healPlayer(dmg * player.lifesteal);
    }
  }
  state.enemies = state.enemies.filter(e => {
    if (e.hp <= 0) {
      state.souls.push({ x: e.x, y: e.y, r: 7, t: 10 });
      return false;
    }
    return true;
  });
}

function counter() {
  if (player.counterCd > 0 || state.phase === 'chains' || state.skillTreeOpen) return;
  player.counterCd = 0.6;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < 70 && e.windup > 0) {
      e.hp -= 11 + (player.counterBoost || 0);
      e.windup = 0;
      e.telegraph = 0;
      if (player.shockAura) e.hp -= 2;
    }
  }
}

function spendSkill(branchName) {
  const idx = unlocked[branchName];
  const node = branches[branchName][idx];
  if (!node || player.skillPoints < node.cost) return;
  player.skillPoints -= node.cost;
  node.apply();
  unlocked[branchName] += 1;
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'j') attack();
  if (k === 'k') counter();

  if (state.skillTreeOpen) {
    if (k === '1') spendSkill('vida');
    if (k === '2') spendSkill('defesa');
    if (k === '3') spendSkill('ataque');
    if (k === '4') spendSkill('poder');
  }

  if (state.phase === 'chains' && k === 'e' && !state.chainPressLock) {
    state.chainPressLock = true;
    state.chainProgress += 1;
    if (state.chainProgress >= state.chainNeed) state.phase = 'battle';
  }

  if (state.decisionReady && k === 'e') {
    if (player.x < canvas.width / 2) {
      state.sceneModifier = 'luz';
      player.defenseMagic += 0.05;
      state.decisionMessage = 'Você escolheu o Portal da Luz: +5% defesa mágica.';
    } else {
      state.sceneModifier = 'sombra';
      player.dmgMult += 0.08;
      state.decisionMessage = 'Você escolheu o Portal da Sombra: +8% dano físico.';
    }
    state.decisionReady = false;
  }
});
addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'e') state.chainPressLock = false;
});

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt, now / 1000);
  render(now / 1000);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function update(dt, t) {
  player.atkCd = Math.max(0, player.atkCd - dt);
  player.counterCd = Math.max(0, player.counterCd - dt);

  if (!state.skillTreeOpen) {
    let vx = 0, vy = 0;
    if (keys.has('w')) vy -= 1;
    if (keys.has('s')) vy += 1;
    if (keys.has('a')) vx -= 1;
    if (keys.has('d')) vx += 1;
    const mag = Math.hypot(vx, vy) || 1;
    player.x += (vx / mag) * player.speed * dt;
    player.y += (vy / mag) * player.speed * dt;
  }

  player.x = Math.max(30, Math.min(canvas.width - 30, player.x));
  player.y = Math.max(55, Math.min(canvas.height - 28, player.y));

  if (state.phase === 'battle') {
    state.waveTime += dt;
    state.enemySpawnTimer -= dt;
    if (state.enemySpawnTimer <= 0 && state.waveTime < 75) {
      spawnEnemy(1 + state.waveTime / 18 + player.deaths * 0.25);
      state.enemySpawnTimer = Math.max(1.2, 3.2 - state.waveTime / 30);
    }
  }

  for (const e of state.enemies) {
    const d = Math.hypot(player.x - e.x, player.y - e.y);

    if (d > 40 && e.windup <= 0) {
      e.x += ((player.x - e.x) / d) * e.speed * dt;
      e.y += ((player.y - e.y) / d) * e.speed * dt;
    }

    e.attackCd -= dt;
    if (e.attackCd <= 0 && d < 65 && e.windup <= 0) {
      e.telegraph = 0.45;
      e.windup = 0.45;
      e.attackCd = 1.2 + Math.random() * 1.4;
    }

    if (e.telegraph > 0) e.telegraph -= dt;
    if (e.windup > 0) {
      e.windup -= dt;
      if (e.windup <= 0 && d < 70) {
        hurtPlayer(e.damage, Math.random() < 0.2 ? 'magic' : 'physical');
      }
    }
  }

  state.enemies = state.enemies.filter(e => {
    if (e.hp <= 0) {
      state.souls.push({ x: e.x, y: e.y, r: 7, t: 10 });
      return false;
    }
    return true;
  });

  for (const s of state.souls) {
    s.t -= dt;
    const d = Math.hypot(player.x - s.x, player.y - s.y);
    if (d < 140) {
      s.x += ((player.x - s.x) / (d || 1)) * 150 * dt;
      s.y += ((player.y - s.y) / (d || 1)) * 150 * dt;
    }
    if (d < player.r + 10) {
      s.t = 0;
      player.souls += 1;
      if (player.souls % 10 === 0) {
        player.bonusLives += 1;
        player.lives += 1;
        player.skillPoints += 1;
      }
    }
  }
  state.souls = state.souls.filter(s => s.t > 0);

  if ((t - (player.lastDamageTime || 0)) > player.regenDelay && state.phase !== 'chains') {
    healPlayer(2 * dt);
  }

  if (state.phase === 'battle' && state.waveTime >= 75 && state.enemies.length === 0) {
    state.phase = 'decision';
    state.decisionReady = true;
  }
}

function drawEntity(ent, color, shadow = 'rgba(0,0,0,.35)') {
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(ent.x, ent.y + ent.r + 8, ent.r + 7, ent.r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.fillRect(ent.x - ent.r, ent.y - ent.r, ent.r * 2, ent.r * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(ent.x - ent.r + 4, ent.y - ent.r + 3, ent.r * 0.5, ent.r * 0.35);
}

function render(t) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const floorGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  floorGrad.addColorStop(0, '#221339');
  floorGrad.addColorStop(0.55, '#111a2c');
  floorGrad.addColorStop(1, '#0c0d11');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = `rgba(170,120,255,${0.02 + i * 0.006})`;
    ctx.fillRect(0, 95 + i * 48, canvas.width, 2);
  }

  if (state.phase === 'chains') {
    ctx.strokeStyle = '#a8a8c4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(player.x - 24, player.y - 24);
    ctx.lineTo(player.x - 110, player.y - 100);
    ctx.moveTo(player.x + 24, player.y - 24);
    ctx.lineTo(player.x + 110, player.y - 100);
    ctx.stroke();
  }

  const entities = [
    ...state.enemies.map(e => ({ ...e, type: 'enemy' })),
    { ...player, type: 'player' },
  ].sort((a, b) => a.y - b.y);

  for (const ent of entities) {
    if (ent.type === 'player') {
      drawEntity(ent, '#7f5af0');
      if (player.counterCd > 0) {
        ctx.strokeStyle = 'rgba(105,244,229,.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ent.x, ent.y, 28 + Math.sin(t * 14) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      drawEntity(ent, ent.weapon ? '#ff8c42' : '#ff4f84');
      if (ent.telegraph > 0) {
        ctx.strokeStyle = 'rgba(255,80,130,.95)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ent.x, ent.y, ent.r + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  for (const s of state.souls) {
    ctx.fillStyle = '#8df9ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + Math.sin(t * 8) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.phase === 'decision') {
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(255,255,255,.12)';
    ctx.fillRect(110, 185, 340, 250);
    ctx.fillRect(650, 185, 340, 250);

    ctx.fillStyle = '#c1e3ff';
    ctx.font = 'bold 25px Segoe UI';
    ctx.fillText('Portal da Luz', 185, 230);
    ctx.fillStyle = '#ffb6dc';
    ctx.fillText('Portal da Sombra', 705, 230);

    ctx.fillStyle = '#f5f5f5';
    ctx.font = '18px Segoe UI';
    ctx.fillText('Fique sobre um portal e pressione E', 388, 160);
  }

  if (state.skillTreeOpen) {
    ctx.fillStyle = 'rgba(7,7,13,0.88)';
    ctx.fillRect(130, 90, 840, 440);
    ctx.strokeStyle = '#5f4bc9';
    ctx.strokeRect(130, 90, 840, 440);
    ctx.fillStyle = '#e6e0ff';
    ctx.font = 'bold 24px Segoe UI';
    ctx.fillText('Árvore de Habilidades (DNA Evolutivo)', 330, 130);
    ctx.font = '17px Segoe UI';

    const lines = [
      `1) Vida    → ${branches.vida[unlocked.vida]?.name || 'Máximo alcançado'}`,
      `2) Defesa  → ${branches.defesa[unlocked.defesa]?.name || 'Máximo alcançado'}`,
      `3) Ataque  → ${branches.ataque[unlocked.ataque]?.name || 'Máximo alcançado'}`,
      `4) Poder   → ${branches.poder[unlocked.poder]?.name || 'Máximo alcançado'}`,
      `Pontos disponíveis: ${player.skillPoints}`,
      'Pressione T para voltar ao combate',
    ];
    lines.forEach((line, i) => {
      ctx.fillStyle = i === 4 ? '#8dffcf' : '#c6cdf5';
      ctx.fillText(line, 215, 190 + i * 52);
    });

    ctx.strokeStyle = 'rgba(153,112,255,.6)';
    ctx.beginPath();
    ctx.moveTo(180, 320); ctx.bezierCurveTo(300, 190, 440, 440, 560, 300);
    ctx.moveTo(560, 300); ctx.bezierCurveTo(680, 180, 780, 420, 900, 260);
    ctx.stroke();
  }

  statsEl.textContent = `Vidas: ${player.lives} (+${player.bonusLives}) | Vida atual: ${player.currentLifeHp.toFixed(1)}/${player.lifeValue} | Almas: ${player.souls}/10 | Pontos de habilidade: ${player.skillPoints} | Mortes: ${player.deaths}`;

  if (state.phase === 'chains') {
    hintEl.textContent = `Quebre as correntes! Pressione E (${state.chainProgress}/${state.chainNeed}).`;
  } else if (state.phase === 'battle') {
    hintEl.textContent = 'Sobreviva, use J para atacar e K para contra-atacar no telegráfico vermelho. Abra a árvore com T.';
  } else if (state.phase === 'decision') {
    hintEl.textContent = state.decisionMessage || 'Sua primeira decisão altera atributos e narrativa das próximas fases.';
  } else {
    hintEl.textContent = state.decisionMessage;
  }
}
