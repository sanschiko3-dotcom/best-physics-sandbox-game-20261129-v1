function addDeckNode(world, x, y, fixed = false) {
  return world.node(x, y, 'joint', fixed, { deck: true });
}

function addCart(world, x, y) {
  const cart = world.node(x, y, 'motor', false, { driveSpeed: 1.1 });
  cart.r = 20;
  world.cart = cart;
  return cart;
}

function addGenericBase(world) {
  const base = [];
  for (let i = 0; i < 11; i++) {
    base.push(addDeckNode(world, 300 + i * 62, 440, i === 0 || i === 10));
  }
  for (let i = 0; i < 10; i++) {
    world.beam(base[i], base[i + 1], 'steel', { deck: true });
    const top = world.node(331 + i * 62, 350 - Math.sin(i / 10 * Math.PI) * 80);
    world.beam(base[i], top);
    world.beam(top, base[i + 1]);
    if (i) world.beam(world.nodes[world.nodes.indexOf(top) - 1], top, 'rope');
  }
  for (let i = 0; i < 3; i++) {
    const motor = world.node(340 + i * 34, 414, 'motor', false, { driveSpeed: 0 });
    world.beam(motor, base[0], 'rope').broken = true;
  }
  return addCart(world, 405, 408);
}

function addTower(world) {
  const left = world.node(490, 635, 'joint', true, { tower: true });
  const right = world.node(730, 635, 'joint', true, { tower: true });
  let previous = [left, right];
  for (let level = 1; level <= 10; level++) {
    const y = 635 - level * 54;
    const current = [
      world.node(490 + level * 9, y, 'joint', false, { tower: true }),
      world.node(730 - level * 9, y, 'joint', false, { tower: true })
    ];
    world.beam(previous[0], current[0], 'steel');
    world.beam(previous[1], current[1], 'steel');
    world.beam(current[0], current[1]);
    world.beam(previous[0], current[1]);
    world.beam(previous[1], current[0]);
    previous = current;
  }
  world.node(610, 85, 'crate');
}

function addCatapult(world, g) {
  const base = world.node(420, 610, 'joint', true);
  const pivot = world.node(565, 480);
  const arm = world.node(740, 580);
  world.beam(base, pivot, 'steel');
  world.beam(pivot, arm, 'steel');
  world.beam(base, arm, 'rope');
  const spring = world.beam(base, arm, 'spring', { catapultArm: true });
  const cargo = world.node(460, 410, 'crate');
  cargo.r = 18;
  world.catapult = { arm, spring, cargo, released: false };
  g.cargo = cargo;
}

function addDrawbridge(world, g) {
  const left = addDeckNode(world, 300, 535, true);
  const right = addDeckNode(world, 930, 500, true);
  const near = addDeckNode(world, 500, 535);
  const far = addDeckNode(world, 730, 535);
  const deckLeft = world.beam(left, near, 'wood', { deck: true });
  const centre = world.beam(near, far, 'wood', { deck: true });
  const deckRight = world.beam(far, right, 'wood', { deck: true });
  near.kinematic = true;
  far.kinematic = true;
  const leverPivot = world.node(790, 530, 'joint', true);
  const lever = world.node(840, 430, 'lever', false);
  world.beam(leverPivot, lever, 'steel');
  world.beam(lever, near, 'spring', { liftMechanism: true });
  world.beam(lever, far, 'rope', { liftMechanism: true });
  world.drawbridge = {
    left,
    right,
    centre,
    deckLeft,
    deckRight,
    connected: true,
    triggered: false,
    crossedBeforeLift: false,
    progress: 0,
    targets: [
      [near, { x: near.x, y: 400 }],
      [far, { x: far.x, y: 400 }]
    ]
  };
  g.drawbridge = world.drawbridge;
  addCart(world, 340, 500);
}

export function stage(g, name = '') {
  const world = g.world;
  g.cargo = null;
  g.cart = null;
  g.launchX = null;
  g.landingX = null;
  g.standing = 0;
  g.measurement = 0;
  g.medal = 'none';
  g.towerHeightLine = 520;

  if (name === 'start') {
    g.cart = addGenericBase(world);
    const base = world.nodes.filter(node => node.deck);
    base[6].y += 28;
    base[7].y += 14;
    world.beams[18].broken = true;
    world.burst(700, 450);
    g.cart.x = 645;
    g.cart.px = 645;
    return;
  }

  if (g.level === 0) {
    addDeckNode(world, 300, 585, true);
    addDeckNode(world, 930, 585, true);
    g.cart = addCart(world, 340, 560);
    return;
  }

  if (g.level === 1) {
    addTower(world);
    g.towerHeightLine = 135;
    return;
  }

  if (g.level === 2) {
    addCatapult(world, g);
    return;
  }

  if (g.level === 3) {
    addDrawbridge(world, g);
    g.cart = world.cart;
    return;
  }

  if (g.level === 4) {
    addTower(world);
    g.towerHeightLine = 520;
    for (const node of world.nodes) {
      if (node.tower) node.tower = true;
    }
    return;
  }

  if (g.level === 5) {
    addDeckNode(world, 300, 585, true);
    addDeckNode(world, 930, 585, true);
    g.cart = addCart(world, 340, 560);
  }
}
