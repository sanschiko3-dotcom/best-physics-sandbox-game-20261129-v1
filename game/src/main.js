import { World } from './physics.js';
import { Audio } from './audio.js';
import { stage } from './shots.js';
import { render } from './render.js';
import { input, placePart } from './input.js';
import { setupHUD, hud, results } from './hud.js';
import { challenges, measure } from './challenges.js';

let saved;
try {
  saved = JSON.parse(localStorage.getItem('girderwright') || '{}');
} catch {
  saved = {};
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';
const selftestErrors = [];
if (selftest) {
  window.addEventListener('error', event => {
    selftestErrors.push(event.error?.message || event.message || 'error');
  });
}

const g = {
  canvas: document.querySelector('canvas'),
  world: new World(),
  audio: new Audio(),
  spent: 0,
  partsPlaced: 0,
  goals: [],
  bonuses: [],
  credits: saved.credits ?? 1800,
  level: 0,
  time: 0,
  playing: false,
  paused: false,
  grid: true,
  tool: 'wood',
  angle: 0,
  pointer: { x: 0, y: 0 },
  launchX: null,
  landingX: null,
  standing: 0,
  medals: saved.medals || {}
};

g.canvas.width = 1280;
g.canvas.height = 800;
g.ctx = g.canvas.getContext('2d');

g.select = level => {
  g.level = level;
  g.world = new World();
  g.world.onBreak = () => g.audio.snap();
  g.time = 0;
  g.playing = false;
  g.finished = false;
  g.spent = 0;
  g.partsPlaced = 0;
  g.launchX = null;
  g.landingX = null;
  g.standing = 0;
  g.challengeResult = null;
  stage(g, '');
};

window.selectLevel = g.select;
g.level = shot === 'tower' ? 1 : shot === 'catapult' ? 2 : 0;
const shotName = shot === 'start' || shot === 'tower' || shot === 'catapult'
  ? shot
  : '';
stage(g, shotName);
setupHUD(g);
input(g);

if (shot) {
  g.time = shot === 'start' ? 24 : 14;
  g.playing = true;
}
if (shot === 'results') results(g);

function finishChallenge() {
  const challenge = challenges[g.level];
  const medal = g.medal;
  const multiplier = medal === 'gold' ? 1 : medal === 'silver' ? .75 : .5;
  const paid = medal === 'none' ? 0 : Math.floor(challenge.reward * multiplier);
  g.challengeResult = {
    level: g.level,
    medal,
    measurement: g.measurement,
    unit: challenge.unit,
    creditsPaid: paid
  };
  g.credits += paid;
  g.medals[g.level] = medal;
  localStorage.setItem('girderwright', JSON.stringify({
    credits: g.credits,
    medals: g.medals
  }));
  g.finished = true;
  results(g);
  g.audio.success();
}

function runSelfTest() {
  g.selftest = true;
  try {
    placePart(g, { x: 300, y: 585 }, { x: 500, y: 585 }, 'wood');
    placePart(g, { x: 500, y: 585 }, { x: 700, y: 585 }, 'wood');
    placePart(g, { x: 700, y: 585 }, { x: 930, y: 585 }, 'wood');
    g.startTest();
    for (let step = 0; step < 600; step++) {
      g.time += 1 / 60;
      g.world.step(1 / 60);
      measure(g, 1 / 60);
    }
  } catch (error) {
    selftestErrors.push(error.message || String(error));
  } finally {
    g.playing = false;
    const result = {
      partsPlaced: g.partsPlaced,
      creditsSpent: g.spent,
      credits: g.credits,
      cartX: Number(g.cart?.x?.toFixed(2) || 0),
      errors: selftestErrors
    };
    window.__SELFTEST__ = result;
    document.title = [
      'SELFTEST',
      'parts=' + result.partsPlaced,
      'spent=' + result.creditsSpent,
      'credits=' + result.credits,
      'cartX=' + result.cartX,
      'errors=' + result.errors.length
    ].join(' ');
  }
}

let last = 0;
let accumulator = 0;
function loop(timestamp) {
  const dt = Math.min(.05, (timestamp - last) / 1000);
  last = timestamp;
  if (!shot && g.playing && !g.paused && !g.selftest) {
    g.time += dt;
    g.world.wind = g.braced ? 2 : 5 + g.time * .5;
    accumulator += dt;
    while (accumulator > 1 / 60) {
      g.world.step(1 / 60);
      accumulator -= 1 / 60;
    }
    if (measure(g, dt) && !g.finished) finishChallenge();
  }
  measure(g, 0);
  g.audio.wind(Math.max(0, g.time / 60));
  render(g);
  hud(g);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.game = g;
if (selftest) runSelfTest();
