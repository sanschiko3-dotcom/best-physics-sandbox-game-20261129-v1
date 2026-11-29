export class World {
  constructor() {
    this.nodes = [];
    this.beams = [];
    this.debris = [];
    this.wind = 0;
    this.breaks = 0;
    this.exploded = false;
    this.tntQueue = [];
    this.partSnapped = false;
  }

  node(x, y, type = 'joint', fixed = false, options = {}) {
    const node = {
      x,
      y,
      px: x,
      py: y,
      type,
      fixed,
      kinematic: false,
      deck: false,
      tower: false,
      r: type === 'joint' ? 4 : 18,
      ...options
    };
    this.nodes.push(node);
    return node;
  }

  beam(a, b, type = 'wood', options = {}) {
    const beam = {
      a,
      b,
      type,
      length: Math.hypot(a.x - b.x, a.y - b.y),
      stress: 0,
      broken: false,
      deck: false,
      ...options
    };
    this.beams.push(beam);
    return beam;
  }

  burst(x, y, color = '#e0af69') {
    for (let i = 0; i < 18; i++) {
      const angle = i * 2.4;
      this.debris.push({
        x,
        y,
        vx: Math.sin(angle) * 3,
        vy: Math.cos(angle) * 3,
        life: 70,
        color
      });
    }
  }

  releaseCatapult() {
    if (!this.catapult || this.catapult.released) return false;
    this.catapult.released = true;
    const { cargo, arm } = this.catapult;
    cargo.released = true;
    cargo.launched = true;
    cargo.launchStartX = cargo.x;
    cargo.px = cargo.x - 13;
    cargo.py = cargo.y + 8;
    arm.px = arm.x - 8;
    arm.py = arm.y + 4;
    return true;
  }

  detonate(target) {
    if (!target || target.type !== 'tnt' || target.ignited) return false;
    this.tntQueue.push(target);
    return true;
  }

  detonateAll() {
    for (const node of this.nodes) {
      if (node.type === 'tnt') this.detonate(node);
    }
  }

  explode(target) {
    target.ignited = true;
    this.exploded = true;
    this.burst(target.x, target.y, '#ff9a4b');
    for (const node of this.nodes) {
      const dx = node.x - target.x;
      const dy = node.y - target.y;
      const distance = Math.hypot(dx, dy);
      if (node.type === 'tnt' && !node.ignited && distance < 150) {
        this.tntQueue.push(node);
      }
      if (!node.fixed && node.tower) node.py = node.y - 70;
      if (node.fixed || distance > 280) continue;
      const strength = Math.max(0, 28 * (1 - distance / 280));
      const direction = distance || 1;
      node.px = node.x - dx / direction * strength;
      node.py = node.y - dy / direction * strength - strength * 0.7;
    }
    for (const beam of this.beams) {
      if (beam.broken) continue;
      const nearA = Math.hypot(beam.a.x - target.x, beam.a.y - target.y) < 190;
      const nearB = Math.hypot(beam.b.x - target.x, beam.b.y - target.y) < 190;
      const towerBeam = beam.a.tower || beam.b.tower;
      if (nearA || nearB || towerBeam || (towerBeam &&
          Math.hypot((beam.a.x + beam.b.x) / 2 - target.x,
            (beam.a.y + beam.b.y) / 2 - target.y) < 320)) {
        beam.broken = true;
        this.breaks++;
        this.partSnapped = true;
      }
    }
  }

  step(dt) {
    while (this.tntQueue.length) this.explode(this.tntQueue.shift());

    if (this.drawbridge?.triggered) {
      this.drawbridge.progress = Math.min(1, this.drawbridge.progress + dt * 0.55);
      const progress = this.drawbridge.progress;
      for (const [node, target] of this.drawbridge.targets) {
        node.x += (target.x - node.x) * 0.18;
        node.y += (target.y - node.y) * 0.18;
      }
    }

    for (const node of this.nodes) {
      if (node.fixed || node.kinematic) continue;
      const vx = (node.x - node.px) * 0.994;
      const vy = (node.y - node.py) * 0.994;
      node.px = node.x;
      node.py = node.y;
      node.x += vx + (node.driveSpeed || 0);
      node.y += vy + (node.type === 'balloon' ? -0.13 : 0.14);
      if (node === this.cart && node.x >= 930) {
        node.x = 930;
        node.px = 930;
      }
      if (node.x < 10 || node.x > 1270) {
        node.x = Math.max(10, Math.min(1270, node.x));
      }
      if (node === this.cart) {
        const deckUnderCart = this.beams.some(beam => {
          if (beam.broken || !beam.deck) return false;
          const left = Math.min(beam.a.x, beam.b.x) - 20;
          const right = Math.max(beam.a.x, beam.b.x) + 20;
          return node.x >= left && node.x <= right;
        });
        if (deckUnderCart && node.y > 560) {
          node.y = 560;
          node.py = 560;
        }
      }
      const floor = node.tower || node.type === 'crate' || node.type === 'tnt'
        ? 645
        : node.x < 310 ? 511 : node.x > 930 ? 476 : 645;
      if (node.y > floor) {
        node.y = floor;
        node.py = node.y + vy * 0.25;
        node.px = node.x - vx * 0.9;
      }
    }

    for (let iteration = 0; iteration < 8; iteration++) {
      for (const beam of this.beams) {
        if (beam.broken) continue;
        const dx = beam.b.x - beam.a.x;
        const dy = beam.b.y - beam.a.y;
        const distance = Math.hypot(dx, dy) || 1;
        const strain = (distance - beam.length) / beam.length;
        beam.stress = Math.max(Math.abs(strain) * 7, beam.stress * 0.985);
        if (beam.type === 'rope' && strain < 0) continue;
        if (beam.type === 'spring') {
          const force = strain * 0.9;
          if (!beam.a.fixed && !beam.a.kinematic) {
            beam.a.x += dx / distance * force;
            beam.a.y += dy / distance * force;
          }
          if (!beam.b.fixed && !beam.b.kinematic) {
            beam.b.x -= dx / distance * force;
            beam.b.y -= dy / distance * force;
          }
          continue;
        }
        const limit = beam.type === 'steel' ? 0.5 : 0.32;
        if (Math.abs(strain) > limit) {
          beam.broken = true;
          this.breaks++;
          this.partSnapped = true;
          this.onBreak?.(beam);
          this.burst(beam.a.x, beam.a.y);
          continue;
        }
        const force = (distance - beam.length) / distance * 0.46;
        const ax = dx * force;
        const ay = dy * force;
        if (!beam.a.fixed && !beam.a.kinematic) {
          beam.a.x += ax;
          beam.a.y += ay;
        }
        if (!beam.b.fixed && !beam.b.kinematic) {
          beam.b.x -= ax;
          beam.b.y -= ay;
        }
      }
    }

    for (const node of this.nodes) {
      if (node.fixed || node.kinematic || node.type === 'joint' ||
          node.type === 'balloon') continue;
      for (const beam of this.beams) {
        if (beam.broken || beam.a === node || beam.b === node) continue;
        const dx = beam.b.x - beam.a.x;
        const dy = beam.b.y - beam.a.y;
        const denominator = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1,
          ((node.x - beam.a.x) * dx + (node.y - beam.a.y) * dy) / denominator));
        const x = beam.a.x + dx * t;
        const y = beam.a.y + dy * t;
        const distance = Math.hypot(node.x - x, node.y - y);
        if (distance < node.r + 4 && distance > 0) {
          const force = (node.r + 4 - distance) / distance;
          node.x += (node.x - x) * force;
          node.y += (node.y - y) * force;
          if (!beam.a.fixed && !beam.a.kinematic) beam.a.y += 0.12;
          if (!beam.b.fixed && !beam.b.kinematic) beam.b.y += 0.12;
        }
      }
    }

    if (this.catapult?.released && this.catapult.cargo.y >= 625) {
      this.catapult.cargo.landed = true;
      this.catapult.cargo.launched = false;
    }

    this.debris = this.debris.filter(piece => --piece.life > 0);
    for (const piece of this.debris) {
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.vy += 0.1;
    }
  }
}
