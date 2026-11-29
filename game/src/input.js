import { parts, snap } from './parts.js';

function pointOnDeck(start, end) {
  return start.y >= 500 && end.y >= 500 &&
    start.x >= 250 && end.x <= 980;
}

export function placePart(g, start, end, type = g.tool) {
  const part = parts[type];
  if (!part || g.credits < part.cost) return false;
  g.credits -= part.cost;
  g.spent += part.cost;
  g.partsPlaced = (g.partsPlaced || 0) + 1;

  const deck = pointOnDeck(start, end);
  const beamTypes = ['wood', 'steel', 'rope', 'spring'];
  if (beamTypes.includes(type)) {
    const nearest = point => g.world.nodes.find(node =>
      Math.hypot(node.x - point.x, node.y - point.y) < 18
    ) || g.world.node(point.x, point.y, 'joint', false, { deck });
    const a = nearest(start);
    const b = nearest(end);
    if (deck) {
      a.deck = true;
      b.deck = true;
    }
    g.world.beam(a, b, type, { deck });
  } else {
    g.world.node(end.x, end.y, type, type === 'anchor', { deck });
  }
  return true;
}

export function startTest(g) {
  g.playing = true;
  g.world.testMode = true;
}

function pointerPosition(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * 1280 / rect.width,
    y: (event.clientY - rect.top) * 800 / rect.height
  };
}

export function input(g) {
  const canvas = g.canvas;

  canvas.onpointerdown = event => {
    const point = pointerPosition(canvas, event);
    if (g.playing) {
      if (g.level === 4) {
        const target = g.world.nodes.find(node =>
          node.type === 'tnt' &&
          Math.hypot(node.x - point.x, node.y - point.y) < 32
        );
        if (target) {
          g.world.detonate(target);
          g.audio.tone(180, .12, 'square');
        }
      }
      return;
    }
    g.audio.clank();
    g.drag = point;
    if (g.grid) {
      g.drag.x = snap(g.drag.x);
      g.drag.y = snap(g.drag.y);
    }
  };

  canvas.onpointermove = event => {
    g.pointer = pointerPosition(canvas, event);
  };

  canvas.onpointerup = event => {
    if (!g.drag || g.playing) return;
    const end = pointerPosition(canvas, event);
    const start = g.drag;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const rotated = {
      x: start.x + dx * Math.cos(g.angle) - dy * Math.sin(g.angle),
      y: start.y + dx * Math.sin(g.angle) + dy * Math.cos(g.angle)
    };
    if (g.grid) {
      rotated.x = snap(rotated.x);
      rotated.y = snap(rotated.y);
    }
    placePart(g, start, rotated);
    g.drag = null;
  };

  canvas.oncontextmenu = event => {
    event.preventDefault();
    const point = pointerPosition(canvas, event);
    const nearest = g.world.nodes.reduce((best, node) =>
      Math.hypot(node.x - point.x, node.y - point.y) <
      Math.hypot(best.x - point.x, best.y - point.y) ? node : best,
      g.world.nodes[0]
    );
    if (!nearest) return;
    g.world.nodes = g.world.nodes.filter(node => node !== nearest);
    g.world.beams = g.world.beams.filter(beam =>
      beam.a !== nearest && beam.b !== nearest
    );
  };

  window.onkeydown = event => {
    if (event.code === 'Space') {
      event.preventDefault();
      if (g.level === 2 && !g.playing) {
        startTest(g);
        g.world.releaseCatapult();
      } else {
        g.playing = !g.playing;
        if (g.playing) g.world.testMode = true;
      }
    }
    if (event.key.toLowerCase() === 'p') g.paused = !g.paused;
    if (event.key.toLowerCase() === 'm') g.audio.muted = !g.audio.muted;
    if (event.key.toLowerCase() === 'r') g.select(g.level);
    if (event.key.toLowerCase() === 'g') g.grid = !g.grid;
    if (event.key.toLowerCase() === 'q') g.angle += Math.PI / 12;
    if (event.key.toLowerCase() === 'e' && g.playing) {
      g.world.detonateAll();
      g.audio.tone(60, .6);
    }
  };

  g.startTest = () => startTest(g);
  g.releaseCatapult = () => {
    startTest(g);
    g.world.releaseCatapult();
  };
}
