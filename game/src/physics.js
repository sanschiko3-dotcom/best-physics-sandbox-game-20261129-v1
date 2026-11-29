// Girderwright's little physics sandbox: points, sticks and gravity.
//
// A node is a point with a memory of where it was (Verlet integration: the
// difference between now and then is its velocity). A beam is a stick that
// holds two nodes at the distance they were born with, and complains —
// through its stress — when it is pulled too far. The workshop's gadgets
// (the courier cart, the catapult, the drawbridge, the TNT barrels) are all
// just nodes and beams with a few extra fields hung on them.

const DAMP = 0.994;
const FALL = 0.14;
const RISE = -0.13;
const PASSES = 8;
const EASE = 0.46;
const BLAST_REACH = 280;
const BLAST_PUSH = 28;
const CHAIN_REACH = 150;
const BREAK_REACH = 190;
const TOWER_BREAK_REACH = 320;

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
    this.cart = null;
    this.catapult = null;
    this.drawbridge = null;
    this.onBreak = null;
    this.testMode = false;
  }

  node(x, y, type = 'joint', fixed = false, options = {}) {
    const dot = {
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
    };
    Object.assign(dot, options);
    this.nodes.push(dot);
    return dot;
  }

  beam(a, b, type = 'wood', options = {}) {
    const stick = {
      a,
      b,
      type,
      length: Math.hypot(b.x - a.x, b.y - a.y),
      stress: 0,
      broken: false,
      deck: false,
    };
    Object.assign(stick, options);
    this.beams.push(stick);
    return stick;
  }

  burst(x, y, color = '#d9c18f') {
    for (let i = 0; i < 18; i++) {
      const angle = i * 2.4;
      this.debris.push({
        x,
        y,
        vx: Math.sin(angle) * 3,
        vy: Math.cos(angle) * 3,
        life: 70,
        color,
      });
    }
  }

  releaseCatapult() {
    const rig = this.catapult;
    if (!rig || rig.released) return false;
    rig.released = true;
    const cargo = rig.cargo;
    const arm = rig.arm;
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
    for (const dot of this.nodes) {
      if (dot.type === 'tnt') this.detonate(dot);
    }
  }

  snapBeam(stick) {
    stick.broken = true;
    this.breaks += 1;
    this.partSnapped = true;
  }

  explode(target) {
    if (!target || target.ignited) return;
    target.ignited = true;
    this.exploded = true;
    this.burst(target.x, target.y, '#e07b39');

    for (const dot of this.nodes) {
      if (dot.type !== 'tnt' || dot.ignited) continue;
      const gap = Math.hypot(dot.x - target.x, dot.y - target.y);
      if (gap < CHAIN_REACH) this.tntQueue.push(dot);
    }

    for (const dot of this.nodes) {
      if (dot === target) continue;
      if (dot.tower) dot.py = dot.y - 70;
      if (dot.fixed) continue;
      const dx = dot.x - target.x;
      const dy = dot.y - target.y;
      const gap = Math.hypot(dx, dy);
      if (gap >= BLAST_REACH || gap === 0) continue;
      const push = BLAST_PUSH * (1 - gap / BLAST_REACH);
      dot.px -= (dx / gap) * push;
      dot.py -= (dy / gap) * push + push * 0.7;
    }

    for (const stick of this.beams) {
      if (stick.broken) continue;
      const nearA = Math.hypot(stick.a.x - target.x, stick.a.y - target.y);
      const nearB = Math.hypot(stick.b.x - target.x, stick.b.y - target.y);
      const midX = (stick.a.x + stick.b.x) / 2;
      const midY = (stick.a.y + stick.b.y) / 2;
      const midGap = Math.hypot(midX - target.x, midY - target.y);
      const towerStick = stick.a.tower && stick.b.tower;
      if (nearA < BREAK_REACH || nearB < BREAK_REACH || (towerStick && midGap < TOWER_BREAK_REACH)) {
        this.snapBeam(stick);
      }
    }
  }

  step(dt) {
    while (this.tntQueue.length > 0) {
      this.explode(this.tntQueue.shift());
    }

    const bridge = this.drawbridge;
    if (bridge && bridge.triggered) {
      bridge.progress = Math.min(1, bridge.progress + dt * 0.55);
      for (const [dot, goal] of bridge.targets) {
        dot.x += (goal.x - dot.x) * 0.18;
        dot.y += (goal.y - dot.y) * 0.18;
      }
    }

    for (const dot of this.nodes) {
      if (dot.fixed || dot.kinematic) continue;
      const vx = (dot.x - dot.px) * DAMP;
      const vy = (dot.y - dot.py) * DAMP;
      dot.px = dot.x;
      dot.py = dot.y;
      dot.x += vx + (dot.driveSpeed || 0);
      dot.y += vy + (dot.type === 'balloon' ? RISE : FALL);
    }

    const cart = this.cart;
    if (cart) {
      if (cart.x >= 930) {
        cart.x = 930;
        cart.px = 930;
      }
      if (cart.x < 10) cart.x = 10;
      if (cart.x > 1270) cart.x = 1270;
      const riding = this.beams.some((stick) => {
        if (stick.broken || !stick.deck) return false;
        const lo = Math.min(stick.a.x, stick.b.x) - 20;
        const hi = Math.max(stick.a.x, stick.b.x) + 20;
        return cart.x >= lo && cart.x <= hi;
      });
      if (riding && cart.y > 560) {
        cart.y = 560;
        cart.py = 560;
      }
    }

    for (const dot of this.nodes) {
      if (dot.fixed || dot.kinematic) continue;
      const floorY = dot.tower || dot.type === 'crate' || dot.type === 'tnt'
        ? 645
        : dot.x < 310 ? 511 : dot.x > 930 ? 476 : 645;
      if (dot.y <= floorY) continue;
      const vx = dot.x - dot.px;
      const vy = dot.y - dot.py;
      dot.y = floorY;
      dot.py = floorY + vy * 0.25;
      dot.px = dot.x - vx * 0.9;
    }

    for (let pass = 0; pass < PASSES; pass++) {
      for (const stick of this.beams) {
        if (stick.broken) continue;
        const dx = stick.b.x - stick.a.x;
        const dy = stick.b.y - stick.a.y;
        const dist = Math.hypot(dx, dy);
        if (dist === 0) continue;
        const strain = (dist - stick.length) / stick.length;
        stick.stress = Math.max(Math.abs(strain) * 7, stick.stress * 0.985);
        if (stick.type === 'rope' && strain < 0) continue;
        if (stick.type === 'spring') {
          const pull = strain * 0.9;
          const ux = dx / dist;
          const uy = dy / dist;
          if (!stick.a.fixed && !stick.a.kinematic) {
            stick.a.px -= ux * pull;
            stick.a.py -= uy * pull;
          }
          if (!stick.b.fixed && !stick.b.kinematic) {
            stick.b.px += ux * pull;
            stick.b.py += uy * pull;
          }
        }
        const limit = stick.type === 'steel' ? 0.5 : 0.32;
        if (Math.abs(strain) > limit) {
          this.snapBeam(stick);
          if (this.onBreak) this.onBreak();
          this.burst(stick.a.x, stick.a.y);
          continue;
        }
        const shift = EASE * (dist - stick.length) / dist;
        const ox = dx * shift;
        const oy = dy * shift;
        if (!stick.a.fixed && !stick.a.kinematic) {
          stick.a.x += ox;
          stick.a.y += oy;
        }
        if (!stick.b.fixed && !stick.b.kinematic) {
          stick.b.x -= ox;
          stick.b.y -= oy;
        }
      }
    }

    for (const dot of this.nodes) {
      if (dot.fixed || dot.kinematic || dot.type === 'joint' || dot.type === 'balloon') continue;
      for (const stick of this.beams) {
        if (stick.broken) continue;
        const abx = stick.b.x - stick.a.x;
        const aby = stick.b.y - stick.a.y;
        const len2 = abx * abx + aby * aby;
        if (len2 === 0) continue;
        let t = ((dot.x - stick.a.x) * abx + (dot.y - stick.a.y) * aby) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = stick.a.x + abx * t;
        const cy = stick.a.y + aby * t;
        const ddx = dot.x - cx;
        const ddy = dot.y - cy;
        const gap = Math.hypot(ddx, ddy);
        const clearance = dot.r + 4;
        if (gap >= clearance || gap === 0) continue;
        const push = clearance - gap;
        dot.x += (ddx / gap) * push;
        dot.y += (ddy / gap) * push;
        if (!stick.a.fixed && !stick.a.kinematic) stick.a.y += 0.12;
        if (!stick.b.fixed && !stick.b.kinematic) stick.b.y += 0.12;
      }
    }

    const rig = this.catapult;
    if (rig && rig.released && rig.cargo && rig.cargo.y >= 625) {
      rig.cargo.landed = true;
      rig.cargo.launched = false;
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const speck = this.debris[i];
      speck.life -= 1;
      if (speck.life <= 0) {
        this.debris.splice(i, 1);
        continue;
      }
      speck.x += speck.vx;
      speck.y += speck.vy;
      speck.vy += 0.1;
    }
  }
}
