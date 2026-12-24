// Arte em SVG, desenhada em camadas: cel shading, couro escuro e luz de recorte neon.
(function (root) {
  const SKINS = {
    humano: ['#e8b894', '#c98e6a', '#9a6248', '#6b4132'],
    cinza: ['#b5474a', '#8e3b46', '#77707a', '#a2545f'],
    sintetico: ['#d9dde3', '#aab4c0', '#c9a98d', '#7f8b99'],
    vesk: ['#6f9a72', '#4f7f7a', '#8a8f4e', '#5b6f8f'],
    etereo: ['#cfe3ff', '#e6d5ff', '#c8fff0', '#ffe1ec'],
    karn: ['#d8a065', '#a8734a', '#d9d0c4', '#5d5560'],
  };
  const HAIR = ['#eef1f5', '#17151b', '#a3202b', '#3f4a7a', '#c99a4b', '#5a3425'];
  const EYES = ['#ff2e3e', '#35d8ff', '#ffb52e', '#b56bff', '#5dff8f'];
  const COATS = [['#3a1217', '#e0313f'], ['#15202e', '#2fb9ff'], ['#221c16', '#d99a3d'],
    ['#1d1b22', '#9b5cff'], ['#10241f', '#3fe0a0'], ['#2b2b30', '#c9ced8']];

  let uid = 0;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const tone = (hex, f) => '#' + [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f).toString(16).padStart(2, '0');
  }).join('');

  function palette(look) {
    const [coat, accent] = COATS[look.coat % COATS.length];
    return {
      skin: (SKINS[look.race] || SKINS.humano)[look.skin % 4],
      hair: HAIR[look.hair % HAIR.length],
      eye: EYES[look.eyes % EYES.length],
      coat, accent,
    };
  }

  // [atrás da cabeça, na frente]
  const HAIRS = [
    ['', 'M58 98 Q52 42 104 38 Q152 40 146 100 L138 74 L128 96 L122 64 Q96 86 66 82 Z'],
    ['M52 90 Q40 170 62 196 L82 150 L120 150 L140 196 Q162 160 148 88 Q140 30 100 32 Q58 34 52 90 Z',
      'M62 92 Q60 46 102 44 Q142 46 140 90 Q120 56 96 62 Q78 72 62 92 Z'],
    ['', 'M62 82 L50 46 L76 58 L78 24 L98 48 L118 18 L120 50 L150 34 L138 62 L154 74 L138 88 Q120 62 98 68 Q76 70 62 82 Z'],
    ['', 'M62 96 Q54 40 108 38 Q150 42 140 84 Q128 60 112 60 Q118 96 88 122 Q96 92 86 72 Q72 74 62 96 Z'],
    ['M128 52 Q180 60 164 170 Q152 120 126 90 Z', 'M62 90 Q60 44 100 42 Q142 44 138 90 Q130 62 100 60 Q70 62 62 90 Z'],
    ['', 'M90 62 Q84 24 104 14 Q126 24 112 62 Q102 52 90 62 Z'],
  ];

  function raceBack(race, p) {
    if (race === 'etereo') return `<ellipse cx="100" cy="78" rx="66" ry="66" fill="none" stroke="${p.eye}" stroke-width="3" opacity=".75"/><ellipse cx="100" cy="78" rx="78" ry="78" fill="none" stroke="${p.eye}" stroke-width="1" opacity=".4" stroke-dasharray="4 12"/>`;
    if (race === 'karn') return `<path d="M64 72 L48 26 L90 52 Z M136 72 L152 26 L110 52 Z" fill="${p.skin}" stroke="#0b0809" stroke-width="3"/><path d="M62 60 L56 38 L76 52 Z M138 60 L144 38 L124 52 Z" fill="${tone(p.skin, -0.45)}"/>`;
    return '';
  }

  function raceFront(race, p) {
    if (race === 'cinza') return `<path d="M74 62 Q48 50 50 14 Q62 44 88 48 Z M126 62 Q152 50 150 14 Q138 44 112 48 Z" fill="#2a1d20" stroke="${p.accent}" stroke-width="2"/>`;
    if (race === 'sintetico') return `<path d="M118 92 L134 100 L130 128 L112 138" fill="none" stroke="${p.eye}" stroke-width="2"/><circle cx="134" cy="100" r="3.5" fill="${p.eye}"/><path d="M66 110 L80 118 L78 134" fill="none" stroke="#1a1d22" stroke-width="2"/>`;
    if (race === 'vesk') return `<g fill="none" stroke="${tone(p.skin, -0.45)}" stroke-width="2"><path d="M70 112 q6 6 12 0 q6 6 12 0 M118 112 q6 6 12 0 M76 122 q6 6 12 0"/><path d="M86 56 L100 44 L114 56" stroke-width="4"/></g>`;
    if (race === 'karn') return `<path d="M70 116 L86 118 M70 124 L86 123 M130 116 L114 118 M130 124 L114 123" stroke="#f4eee6" stroke-width="1.2" opacity=".8"/><path d="M94 108 L106 108 L100 115 Z" fill="#2a1612"/>`;
    return '';
  }

  const extra = (n, p) => [
    '',
    '<path d="M122 74 L112 124" stroke="#f3c9c2" stroke-width="2.5"/><path d="M121 90 L112 88 M118 102 L109 100" stroke="#f3c9c2" stroke-width="1.5"/>',
    `<path d="M70 108 L84 112 L82 124 M70 116 L78 122" fill="none" stroke="${p.accent}" stroke-width="2.5"/>`,
    `<path d="M68 116 Q100 126 132 116 L124 146 L100 156 L76 146 Z" fill="#141117" stroke="${p.accent}" stroke-width="1.5"/>`,
  ][n % 4];

  const FACE = 'M66 84 Q66 50 100 50 Q134 50 134 84 L131 114 Q122 138 100 150 Q78 138 69 114 Z';

  function portrait(look, title) {
    const p = palette(look);
    const id = 'p' + uid++;
    const [back, front] = HAIRS[look.style % HAIRS.length];
    return `<svg viewBox="0 0 200 240" role="img" aria-label="${esc(title || 'retrato')}">
<defs>
<radialGradient id="${id}bg" cx=".7" cy=".3" r=".9"><stop offset="0" stop-color="${tone(p.accent, -0.45)}"/><stop offset=".6" stop-color="#16111a"/><stop offset="1" stop-color="#07060a"/></radialGradient>
<linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tone(p.coat, 0.18)}"/><stop offset=".55" stop-color="${p.coat}"/><stop offset="1" stop-color="#07060a"/></linearGradient>
<clipPath id="${id}f"><path d="${FACE}"/></clipPath>
</defs>
<rect width="200" height="240" fill="url(#${id}bg)"/>
<path d="M-10 60 L210 -20 L210 4 L-10 92 Z M-10 190 L210 96 L210 104 L-10 202 Z" fill="${p.accent}" opacity=".16"/>
${raceBack(look.race, p)}
<path d="${back}" fill="${tone(p.hair, -0.3)}" stroke="#0b0809" stroke-width="3"/>
<path d="M12 240 L28 184 Q46 162 80 152 L100 172 L120 152 Q154 162 172 184 L188 240 Z" fill="url(#${id}c)" stroke="#050406" stroke-width="3"/>
<path d="M84 122 L84 158 L100 176 L116 158 L116 122 Z" fill="${tone(p.skin, -0.32)}"/>
<path d="M80 150 L56 132 L62 184 L98 220 L100 176 Z M120 150 L144 132 L138 184 L102 220 L100 176 Z" fill="${tone(p.coat, 0.1)}" stroke="${p.accent}" stroke-width="1.5"/>
<path d="M28 184 Q46 162 80 152 M172 184 Q154 162 120 152" fill="none" stroke="${p.accent}" stroke-width="2.5" opacity=".9"/>
<path d="M100 220 L100 240 M46 206 L70 240 M154 206 L130 240" stroke="#8b8f99" stroke-width="2"/>
<circle cx="46" cy="190" r="4" fill="#9da3ad"/><circle cx="154" cy="190" r="4" fill="#9da3ad"/>
<path d="${FACE}" fill="${p.skin}" stroke="#0b0809" stroke-width="3"/>
<g clip-path="url(#${id}f)">
<path d="M108 40 L150 40 L150 160 L96 160 L116 124 L106 100 Z" fill="${tone(p.skin, -0.28)}"/>
<path d="M66 60 L134 60 L134 80 Q100 70 66 84 Z" fill="${tone(p.skin, -0.2)}"/>
</g>
<path d="M74 88 L94 93 M126 88 L106 93" stroke="${tone(p.hair, -0.55)}" stroke-width="4" stroke-linecap="round"/>
<path d="M76 99 Q85 93 94 100 Q85 104 76 99 Z M124 99 Q115 93 106 100 Q115 104 124 99 Z" fill="#f2ecec" stroke="#0b0809" stroke-width="1.5"/>
<circle cx="86" cy="99" r="3.2" fill="${p.eye}"/><circle cx="114" cy="99" r="3.2" fill="${p.eye}"/>
<circle cx="86" cy="99" r="8" fill="${p.eye}" opacity=".22"/><circle cx="114" cy="99" r="8" fill="${p.eye}" opacity=".22"/>
<path d="M101 100 L104 116 L97 118" fill="none" stroke="${tone(p.skin, -0.45)}" stroke-width="2"/>
<path d="M88 130 Q100 127 112 130 Q100 136 88 130 Z" fill="${tone(p.skin, -0.45)}"/>
${raceFront(look.race, p)}${extra(look.extra, p)}
<path d="${front}" fill="${p.hair}" stroke="#0b0809" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M134 84 L131 114 Q126 128 114 139" fill="none" stroke="${p.accent}" stroke-width="2.5" opacity=".85"/>
<path d="M154 168 Q168 176 172 184 L186 236" fill="none" stroke="${p.accent}" stroke-width="3" opacity=".8"/>
</svg>`;
  }

  // corpo inteiro, para a nave; (0,0) é o centro dos pés
  function figure(look) {
    const p = palette(look);
    const horns = look.race === 'cinza' ? `<path d="M-6 -86 L-13 -100 L-1 -90 Z M6 -86 L13 -100 L1 -90 Z" fill="${p.accent}"/>` : '';
    const ears = look.race === 'karn' ? `<path d="M-9 -84 L-10 -98 L-2 -90 Z M9 -84 L10 -98 L2 -90 Z" fill="${p.skin}"/>` : '';
    const halo = look.race === 'etereo' ? `<ellipse cy="-96" rx="12" ry="3" fill="none" stroke="${p.eye}" stroke-width="2"/>` : '';
    return `<ellipse rx="24" ry="5" fill="#000" opacity=".55"/>
<path d="M-10 -42 L-13 -2 L-4 -2 L0 -34 L4 -2 L13 -2 L10 -42 Z" fill="#15131a"/>
<path d="M-13 -74 L13 -74 L22 -12 L7 -18 L2 -46 L-2 -46 L-7 -18 L-22 -12 Z" fill="${p.coat}" stroke="${p.accent}" stroke-width="1.4"/>
<path d="M-13 -72 L-20 -40 M13 -72 L20 -40" stroke="${p.coat}" stroke-width="7" stroke-linecap="round"/>
<circle cy="-83" r="9" fill="${p.skin}"/>
<path d="M-10 -83 Q-11 -97 2 -95 Q13 -93 10 -80 L5 -89 Q-2 -83 -10 -83 Z" fill="${p.hair}"/>
<path d="M-4 -82 h2 M3 -82 h2" stroke="${p.eye}" stroke-width="2"/>${horns}${ears}${halo}`;
  }

  function radar(req, team) {
    const names = ['COM', 'VIG', 'MOB', 'CAR', 'INT'];
    const point = (i, v) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      return `${(Math.cos(a) * v * 6).toFixed(1)},${(Math.sin(a) * v * 6).toFixed(1)}`;
    };
    const poly = (vals) => vals.map((v, i) => point(i, v)).join(' ');
    return `<svg class="radar" viewBox="-90 -80 180 160">
${[2.5, 5, 7.5, 10].map((v) => `<polygon points="${poly([v, v, v, v, v])}" fill="none" stroke="#ffffff22"/>`).join('')}
<polygon points="${poly(req)}" fill="#ff2e3e44" stroke="#ff2e3e" stroke-width="2"/>
${team ? `<polygon points="${poly(team)}" fill="#35d8ff33" stroke="#35d8ff" stroke-width="2"/>` : ''}
${names.map((n, i) => { const [x, y] = point(i, 12.3).split(','); return `<text x="${x}" y="${+y + 3}">${n}</text>`; }).join('')}
</svg>`;
  }

  const PLANET_COLORS = { hell: ['#ff7a3d', '#3b0a0a'], nyx: ['#7be8ff', '#241047'], aurelia: ['#ffe29a', '#4a3110'] };

  function planet(id) {
    const [light, dark] = PLANET_COLORS[id] || PLANET_COLORS.hell;
    const g = 'g' + uid++;
    const detail = id === 'hell' ? 'M22 40 L40 46 L46 62 L62 64 L70 80 M58 22 L62 38 L80 44'
      : id === 'nyx' ? 'M16 52 H84 M22 64 H78 M30 38 H70 M50 14 V86' : 'M14 44 Q50 62 86 40 M16 62 Q50 80 84 60';
    return `<svg viewBox="0 0 100 100" class="planet"><defs><radialGradient id="${g}" cx=".32" cy=".3" r=".8"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs>
<circle cx="50" cy="50" r="40" fill="url(#${g})"/><path d="${detail}" fill="none" stroke="${light}" stroke-width="1.5" opacity=".6"/>
${id === 'aurelia' ? `<ellipse cx="50" cy="52" rx="49" ry="12" fill="none" stroke="${light}" stroke-width="2" opacity=".7" transform="rotate(-16 50 52)"/>` : ''}</svg>`;
  }

  // nave em corte lateral: três salas que crescem em detalhe com o nível
  function ship(state) {
    const { rooms, heroes } = state;
    const bunks = (n) => Array.from({ length: n }, (_, i) => {
      const x = 70 + (i % 2) * 112, y = 132 + Math.floor(i / 2) * 36;
      return `<rect x="${x}" y="${y}" width="86" height="9" fill="#4a3540"/><rect x="${x + 3}" y="${y - 7}" width="22" height="7" rx="3" fill="#b9aeb6"/><path d="M${x} ${y - 14}v32M${x + 86} ${y - 14}v32" stroke="#6d5a66" stroke-width="3"/>`;
    }).join('');
    const mess = `<rect x="395" y="248" width="180" height="10" fill="#6b4a30"/><path d="M410 258v34M560 258v34" stroke="#4a3220" stroke-width="7"/>
${Array.from({ length: rooms.mess * 2 }, (_, i) => `<ellipse cx="${414 + i * 22}" cy="245" rx="8" ry="3" fill="#d9a23c"/>`).join('')}`;
    const gym = `<path d="M790 110v62" stroke="#8b8f99" stroke-width="2"/><rect x="776" y="170" width="28" height="66" rx="12" fill="#8e2a30"/>
${Array.from({ length: rooms.training }, (_, i) => `<g transform="translate(${830 + (i % 2) * 34} ${284 - Math.floor(i / 2) * 22})"><path d="M-14 0H14" stroke="#aab0ba" stroke-width="3"/><circle cx="-14" r="8" fill="#353a44"/><circle cx="14" r="8" fill="#353a44"/></g>`).join('')}`;
    const room = (x, color, name, level, inner) => `<g><rect x="${x}" y="80" width="280" height="220" fill="#15121b" stroke="#4b4658" stroke-width="4"/>
<rect x="${x}" y="80" width="280" height="220" fill="url(#glow-${color})"/>
<path d="M${x + 40} 82h200" stroke="${color === 'r' ? '#ff4a57' : color === 'a' ? '#ffb52e' : '#35d8ff'}" stroke-width="5"/>
${[70, 140, 210].map((d) => `<path d="M${x + d} 84v214" stroke="#ffffff0c" stroke-width="2"/>`).join('')}
${inner}<text x="${x + 14}" y="108" class="room-name">${name} · NV ${level}</text></g>`;
    // distribui os heróis pelas salas: descanso, refeitório, treino
    const spot = heroes.map((h, i) => {
      const r = h.injured || h.energy < 40 ? 0 : h.busy ? 2 : i % 3;
      const x = 100 + r * 290 + ((i * 67) % 210);
      return `<g class="crew" data-action="open-hero" data-id="${h.id}" transform="translate(${x} 296) scale(1.25)"><title>${esc(h.name)}</title>
${figure(h.look)}${h.char ? `<clipPath id="c-${h.id}"><circle cy="-86" r="17"/></clipPath><image href="assets/personagens/${h.char}-rosto.webp" x="-18" y="-105" width="36" height="45" clip-path="url(#c-${h.id})"/><circle cy="-86" r="17" fill="none" stroke="#ff2e3e" stroke-width="1.5"/>` : ''}${h.dilemma !== null ? '<g class="alert"><circle cy="-112" r="9" fill="#ff2e3e"/><text y="-108" text-anchor="middle">!</text></g>' : ''}</g>`;
    }).join('');
    const glow = (k, c) => `<radialGradient id="glow-${k}" cx=".5" cy="0" r="1"><stop offset="0" stop-color="${c}" stop-opacity=".28"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    return `<svg viewBox="0 0 960 380" class="ship"><defs>${glow('r', '#ff2e3e')}${glow('a', '#ffb52e')}${glow('c', '#35d8ff')}
<linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b5668"/><stop offset=".4" stop-color="#2b2734"/><stop offset="1" stop-color="#121017"/></linearGradient></defs>
<path d="M18 190 L60 58 L190 40 L300 14 L420 14 L450 52 L860 58 L948 160 L946 232 L870 330 L90 334 Z" fill="url(#hull)" stroke="#8a8398" stroke-width="3"/>
<path d="M312 28h96l14 22H290z" fill="#35d8ff" opacity=".55"/>
<g class="thrust"><path d="M20 150 L-40 164 L20 178 Z M20 214 L-52 228 L20 244 Z" fill="#35d8ff"/></g>
<path d="M90 334l40 26h90l20-26M640 334l30 26h110l30-26" fill="#17141d" stroke="#56506a" stroke-width="3"/>
${room(50, 'r', 'DORMITÓRIO', rooms.dorm, bunks(rooms.dorm * 2))}${room(340, 'a', 'REFEITÓRIO', rooms.mess, mess)}${room(630, 'c', 'TREINO', rooms.training, gym)}
${spot}</svg>`;
  }

  root.Art = { portrait, figure, radar, planet, ship, esc };
})(this);
