import { parts } from './parts.js';
import { challenges } from './challenges.js';

export function setupHUD(g) {
  const tools = document.querySelector('#tools');
  for (const [id, part] of Object.entries(parts)) {
    const button = document.createElement('button');
    button.innerHTML = part.name + '<br><b>' + part.cost + ' cr</b>';
    button.onclick = () => {
      g.tool = id;
      document.querySelectorAll('#tools button').forEach(item =>
        item.classList.remove('active')
      );
      button.classList.add('active');
    };
    tools.append(button);
  }

  const test = document.createElement('button');
  test.textContent = '▶ TEST / BUILD';
  test.onclick = () => {
    if (g.level === 2) {
      g.startTest();
    } else {
      g.startTest();
    }
  };
  tools.append(test);

  document.querySelector('#decisions').innerHTML =
    '<small>FOREMAN’S DECISIONS</small>';
  const decisions = [
    [
      'Steel reinforcement · 120 cr',
      'Keep wood · free',
      120,
      () => g.world.beams.forEach(beam => { beam.type = 'steel'; })
    ],
    [
      'Wind bracing · 90 cr',
      'Risk the gusts · free',
      90,
      () => { g.braced = true; }
    ],
    [
      'Balloon assist · 55 cr',
      'Trust gravity · free',
      55,
      () => g.world.node(650, 250, 'balloon')
    ]
  ];
  for (const [paidLabel, freeLabel, cost, action] of decisions) {
    const box = document.createElement('div');
    for (const [label, paid] of [[paidLabel, true], [freeLabel, false]]) {
      const button = document.createElement('button');
      button.textContent = label;
      button.style.width = '100%';
      button.onclick = () => {
        if (paid && g.credits >= cost) {
          g.credits -= cost;
          g.spent += cost;
          action();
        }
        box.remove();
      };
      box.append(button);
    }
    document.querySelector('#decisions').append(box);
  }
}

function medalMark(medal) {
  if (medal === 'gold') return '★★★';
  if (medal === 'silver') return '★★☆';
  if (medal === 'bronze') return '★☆☆';
  return '☆☆☆';
}

export function hud(g) {
  const challenge = challenges[g.level];
  const measurement = Number.isFinite(g.measurement) ? g.measurement : 0;
  const stress = Math.min(
    99,
    Math.floor(Math.max(0, ...g.world.beams.map(beam => beam.stress)) * 100)
  );
  document.querySelector('#stats').innerHTML =
    '<h2>◈ ' + g.credits + ' cr &nbsp; ' +
    (g.playing ? '● LIVE TEST' : '◆ BUILD MODE') +
    '</h2>' +
    'TIME ' + g.time.toFixed(1) + 's &nbsp; SCORE ' + (g.score || 0) +
    '<br>MEASURED ' + measurement.toFixed(1) + ' ' + challenge.unit +
    '<br><br>PARTS ' +
    (g.world.beams.length + g.world.nodes.filter(node => node.type !== 'joint').length) +
    ' &nbsp; STREAK ×' + (1 + Math.floor(g.time / 10)) +
    ' &nbsp; STRESS ' + stress + '%';

  const goalRows = challenge.goals.map((goal, index) =>
    '<li>' + (g.goals[index] ? '☑' : '□') + ' ' + goal + '</li>'
  ).join('');
  const bonusRows = challenge.bonus.map((bonus, index) =>
    '<li>' + (g.bonuses[index] ? '☑' : '◇') + ' ' + bonus + '</li>'
  ).join('');
  document.querySelector('#goals').innerHTML =
    '<small>CONTRACT 0' + (g.level + 1) + ' / 06</small>' +
    '<h2>' + (g.level + 1) + '. ' + challenge.name + '</h2>' +
    goalRows +
    '<hr><small>BONUS OBJECTIVES</small>' +
    bonusRows +
    '<hr><b style="color:#eebd78">STORM FRONT ' +
    Math.max(0, 60 - g.time).toFixed(0) + 's</b>' +
    '<p>Medals: ' + challenge.medals.bronze + ' / ' +
    challenge.medals.silver + ' / ' + challenge.medals.gold +
    ' ' + challenge.unit + '</p>' +
    '<p>Reward: ' + challenge.reward + ' cr</p>';

  document.querySelector('#radio').innerHTML =
    '<small>◉ MARA / RADIO 04</small><br>“' + challenge.brief + '”';
  const levelButtons = challenges.map((item, index) =>
    '<button onclick="window.selectLevel(' + index + ')">' + (index + 1) +
    '</button>'
  ).join('');
  document.querySelector('#controls').innerHTML =
    'ANGLE ' + Math.round(g.angle * 180 / Math.PI) +
    '°<br>DRAG to build · Right click delete<br><br>G grid ' +
    (g.grid ? 'ON' : 'OFF') +
    ' · Q rotate<br><br>SPACE test · P pause · R reset<br><br>M sound ' +
    (g.audio.muted ? 'OFF' : 'ON') + '<br><br>' + levelButtons;
}

export function results(g) {
  const element = document.querySelector('#result');
  const challenge = challenges[g.level];
  const result = g.challengeResult;
  const medal = result?.medal || g.medals[g.level] || 'none';
  const paid = result?.creditsPaid || 0;
  const measurement = result?.measurement ?? g.measurement ?? 0;
  element.style.display = 'block';
  element.innerHTML =
    '<small>THE MARA WORKS · CONTRACT REPORT</small>' +
    '<h2>' + challenge.name + '</h2>' +
    '<div class="medals">' + medalMark(medal) + '</div>' +
    '<h2>' + medal.toUpperCase() + ' MEDAL</h2>' +
    '<p>Measured ' + Number(measurement).toFixed(1) + ' ' +
    challenge.unit + '.</p>' +
    '<hr><h2>' + (g.score || 0) + ' POINTS</h2>' +
    '<p>Credits paid for this challenge: ' + paid + ' cr</p>' +
    '<button id="next">NEXT CONTRACT →</button>' +
    '<button id="again">RETURN TO WORKSHOP</button>';
  document.querySelector('#next').onclick = () => {
    element.style.display = 'none';
    g.select((g.level + 1) % 6);
  };
  document.querySelector('#again').onclick = () => {
    element.style.display = 'none';
    g.select(g.level);
  };
}
