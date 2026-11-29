// The workshop's panels: the parts shelf, the three field decisions, the
// live readouts that refresh every frame, and the contract report card.
//
// setupHUD builds the shelf and the decision cards once. hud repaints the
// readouts every frame. results opens the report card when a contract ends.

import { parts } from './parts.js';
import { challenges } from './challenges.js';

// The three calls the foreman offers mid-build. Each one has a paid way and
// a free way; paying spends credits, and either choice settles the matter
// and takes the card off the board.
const DECISIONS = [
  {
    title: 'Steel reinforcement',
    cost: 120,
    paidLabel: 'Reinforce with steel',
    freeLabel: 'Keep wood',
    apply(g) {
      for (const beam of g.world.beams) beam.type = 'steel';
    },
  },
  {
    title: 'Wind bracing',
    cost: 90,
    paidLabel: 'Brace against the wind',
    freeLabel: 'Risk the gusts',
    apply(g) {
      g.braced = true;
    },
  },
  {
    title: 'Balloon assist',
    cost: 55,
    paidLabel: 'Add a balloon',
    freeLabel: 'Trust gravity',
    apply(g) {
      g.world.node(650, 250, 'balloon');
    },
  },
];

function el(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function setupHUD(g) {
  const shelf = document.querySelector('#tools');
  shelf.innerHTML = '';
  for (const [key, part] of Object.entries(parts)) {
    const button = el('button', `${part.name} · ${part.cost} cr`);
    button.addEventListener('click', () => {
      g.tool = key;
      for (const other of shelf.querySelectorAll('button')) other.classList.remove('active');
      button.classList.add('active');
    });
    if (key === g.tool) button.classList.add('active');
    shelf.appendChild(button);
  }
  const testButton = el('button', 'TEST / BUILD');
  testButton.addEventListener('click', () => g.startTest());
  shelf.appendChild(testButton);

  const board = document.querySelector('#decisions');
  board.innerHTML = '';
  for (const decision of DECISIONS) {
    const card = el('div');
    const heading = el('small', decision.title);
    const buy = el('button', `${decision.paidLabel} — ${decision.cost} cr`);
    buy.addEventListener('click', () => {
      if (g.credits < decision.cost) return;
      g.credits -= decision.cost;
      g.spent += decision.cost;
      decision.apply(g);
      card.remove();
    });
    const pass = el('button', decision.freeLabel);
    pass.addEventListener('click', () => card.remove());
    card.append(heading, buy, pass);
    board.appendChild(card);
  }
}

export function hud(g) {
  const challenge = challenges[g.level];
  const world = g.world;

  const worst = world.beams.reduce((top, beam) => Math.max(top, beam.stress || 0), 0);
  const partCount = world.beams.length + world.nodes.filter((dot) => dot.type !== 'joint').length;
  const streak = 1 + Math.floor(g.time / 10);
  const stats = document.querySelector('#stats');
  stats.innerHTML =
    `<h2>${g.playing ? 'LIVE TEST' : 'BUILD MODE'}</h2>` +
    `<div>${g.credits} cr</div>` +
    `<div>time ${(g.time || 0).toFixed(1)}s · score ${g.score ?? 0}</div>` +
    `<div>${(g.measurement ?? 0).toFixed(1)} ${challenge.unit}</div>` +
    `<div>${partCount} parts · streak ${streak}</div>` +
    `<div>max stress ${Math.min(99, Math.round(worst * 100))}%</div>`;

  const stormLeft = Math.max(0, 60 - g.time);
  const goals = document.querySelector('#goals');
  goals.innerHTML =
    `<h2>CONTRACT ${g.level + 1} — ${challenge.name}</h2>` +
    '<ul>' +
    challenge.goals.map((goal, i) =>
      `<li>${g.goals && g.goals[i] ? '✓' : '○'} ${goal}</li>`).join('') +
    '</ul>' +
    `<div>Bonus: ` +
    challenge.bonus.map((extra, i) =>
      `${g.bonuses && g.bonuses[i] ? '✓' : '○'} ${extra}`).join(' · ') +
    `</div>` +
    `<div>Storm in ${stormLeft.toFixed(0)}s</div>` +
    `<div>Medals: bronze ${challenge.medals.bronze} · silver ${challenge.medals.silver} · gold ${challenge.medals.gold} ${challenge.unit}</div>` +
    `<div>Reward: ${challenge.reward} cr</div>`;

  const radio = document.querySelector('#radio');
  radio.innerHTML = `<small>FIELD RADIO</small><div>${challenge.brief}</div>`;

  const degrees = Math.round((g.angle * 180) / Math.PI);
  const controls = document.querySelector('#controls');
  controls.innerHTML =
    `<div>Angle ${degrees}°</div>` +
    `<div>Drag to build · right-click deletes · G grid · Q rotate · SPACE test · P pause · R reset · M sound on/off</div>` +
    '<div>' +
    [0, 1, 2, 3, 4, 5].map((i) => `<button data-level="${i}">${i + 1}</button>`).join('') +
    '</div>';
  for (const button of controls.querySelectorAll('button')) {
    button.addEventListener('click', () => window.selectLevel(Number(button.dataset.level)));
  }
}

export function results(g) {
  const result = g.challengeResult || {};
  const challenge = challenges[g.level];
  const medal = result.medal || g.medals[g.level] || 'none';
  const stars = medal === 'gold'
    ? '★★★'
    : medal === 'silver'
      ? '★★☆'
      : medal === 'bronze'
        ? '★☆☆'
        : '☆☆☆';
  const panel = document.querySelector('#result');
  panel.style.display = 'block';
  panel.innerHTML =
    `<div class="medals">${stars}</div>` +
    `<h2>${challenge.name}</h2>` +
    `<div>Medal: ${medal}</div>` +
    `<div>${(result.measurement ?? g.measurement ?? 0).toFixed(1)} ${challenge.unit}</div>` +
    `<div>${g.score ?? 0} points</div>` +
    `<div>Paid: ${result.creditsPaid ?? 0} cr</div>` +
    `<button id="next-contract">NEXT CONTRACT</button>` +
    `<button id="back-workshop">RETURN TO WORKSHOP</button>`;
  panel.querySelector('#next-contract').addEventListener('click', () => {
    panel.style.display = 'none';
    g.select((g.level + 1) % 6);
  });
  panel.querySelector('#back-workshop').addEventListener('click', () => {
    panel.style.display = 'none';
    g.select(g.level);
  });
}
