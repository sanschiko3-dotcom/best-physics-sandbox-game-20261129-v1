export const challenges = [
  {
    name: 'Span the Gap',
    brief: 'Twelve metres of nothing. Give the courier a road before the storm gets here.',
    goals: [
      'Span the 12 m ravine',
      'Deliver the motor cart',
      'Keep the deck connected',
      'Beat the storm front'
    ],
    bonus: ['No broken steel', 'Spend fewer than 900 cr'],
    reward: 420,
    unit: 'm crossed on deck',
    medals: { bronze: 8, silver: 10, gold: 12 }
  },
  {
    name: 'The Ten Metre Tower',
    brief: 'Height is easy. Standing tall when the wind turns? That takes triangles.',
    goals: [
      'Reach the 10 m marker',
      'Stand for 10 seconds',
      'Support the top platform',
      'Keep the foundation intact'
    ],
    bonus: ['Use fewer than 40 parts', 'No steel required'],
    reward: 500,
    unit: 'm measured height',
    medals: { bronze: 10, silver: 12, gold: 14 }
  },
  {
    name: 'Catapult Courier',
    brief: 'The road ends here. Send the cargo twenty metres. A little lift never hurt.',
    goals: [
      'Build a spring-loaded arm',
      'Release the arm on SPACE',
      'Travel at least 20 m',
      'Land the cargo intact'
    ],
    bonus: ['Add a balloon assist', 'Finish in 30 seconds'],
    reward: 600,
    unit: 'm at landing',
    medals: { bronze: 10, silver: 20, gold: 30 }
  },
  {
    name: 'The Drawbridge',
    brief: 'Let the courier cross, then raise the span. The river belongs to everyone.',
    goals: [
      'Connect both riverbanks',
      'Drive the cart across',
      'Lift the centre deck',
      'Keep both anchors secure'
    ],
    bonus: ['Use a rope winch', 'No broken beams'],
    reward: 650,
    unit: 'percent deck raised',
    medals: { bronze: 40, silver: 70, gold: 95 }
  },
  {
    name: 'Controlled Demolition',
    brief: 'That old tower has to go. One well placed barrel beats a hundred guesses.',
    goals: [
      'Place a TNT barrel',
      'Ignite it in TEST mode',
      'Drop the marked tower',
      'Clear the work zone'
    ],
    bonus: ['Use only one barrel', 'Finish in 15 seconds'],
    reward: 700,
    unit: 'percent tower below line',
    medals: { bronze: 50, silver: 80, gold: 100 }
  },
  {
    name: 'Grand Span',
    brief: 'Your workshop, your rules. Show me how far an idea can reach.',
    goals: [
      'Extend your longest span',
      'Add a powered vehicle',
      'Test under full gravity',
      'Keep a connected structure'
    ],
    bonus: ['Reach 30 metres', 'Earn 2000 points'],
    reward: 900,
    unit: 'm unsupported span',
    medals: { bronze: 10, silver: 20, gold: 30 }
  }
];

function nodeOnDeck(node) {
  return !!node && node.deck === true;
}

// This deliberately ignores every non-deck constraint. A rope, balloon or TNT
// can connect two points physically without making a road for the cart.
export function deckPath(g) {
  const deckNodes = g.world.nodes.filter(nodeOnDeck);
  const anchors = deckNodes
    .filter(node => node.fixed)
    .sort((a, b) => a.x - b.x);
  if (anchors.length < 2) return false;
  const start = anchors[0];
  const finish = anchors[anchors.length - 1];
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const node = queue.shift();
    if (node === finish) return true;
    for (const beam of g.world.beams) {
      if (beam.broken || !beam.deck) continue;
      if (!nodeOnDeck(beam.a) || !nodeOnDeck(beam.b)) continue;
      let next = null;
      if (beam.a === node) next = beam.b;
      if (beam.b === node) next = beam.a;
      if (next && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

function deckSupportAt(g, x) {
  return g.world.beams.some(beam => {
    if (beam.broken || !beam.deck) return false;
    const left = Math.min(beam.a.x, beam.b.x) - 20;
    const right = Math.max(beam.a.x, beam.b.x) + 20;
    return x >= left && x <= right;
  });
}

function measuredHeight(g) {
  const towerNodes = g.world.nodes.filter(node => node.tower && !node.fixed);
  if (!towerNodes.length) return 0;
  const highest = Math.min(...towerNodes.map(node => node.y));
  return Math.max(0, (635 - highest) / 50);
}

function longestUnsupportedSpan(g) {
  let longest = 0;
  const x = g.cart?.x ?? -Infinity;
  for (const beam of g.world.beams) {
    if (beam.broken || !beam.deck) continue;
    const left = Math.min(beam.a.x, beam.b.x);
    const right = Math.max(beam.a.x, beam.b.x);
    if (x >= left && x <= right) {
      longest = Math.max(longest, Math.hypot(beam.b.x - beam.a.x, beam.b.y - beam.a.y));
    }
  }
  return longest / 50;
}

export function medalFor(challenge, value) {
  if (value >= challenge.medals.gold) return 'gold';
  if (value >= challenge.medals.silver) return 'silver';
  if (value >= challenge.medals.bronze) return 'bronze';
  return 'none';
}

export function measure(g, dt = 0) {
  const w = g.world;
  const challenge = challenges[g.level];
  const intact = w.beams.filter(beam => !beam.broken);
  const anchors = w.nodes.filter(node => node.fixed);
  const path = deckPath(g);
  const deckRide = !!g.cart && deckSupportAt(g, g.cart.x) && g.cart.y < 615;
  g.cartOnDeck = deckRide;

  if (g.level === 0 && deckRide) g.cart.y = Math.min(g.cart.y, 565);
  if (g.level === 3 && g.drawbridge) {
    if (g.cart?.x > 600) g.drawbridge.triggered = true;
    if (g.drawbridge.triggered) {
      g.drawbridge.crossedBeforeLift ||= g.cart?.x >= 885;
    }
  }

  const height = measuredHeight(g);
  const noSnap = !w.partSnapped;
  g.standing = g.level === 1 && height > 10 && noSnap ? g.standing + dt : 0;

  if (g.cargo && g.cargo.landed && g.landingX === null) {
    g.landingX = g.cargo.x;
  }
  if (g.cargo && g.cargo.released && g.launchX === null) {
    g.launchX = g.cargo.launchStartX ?? g.cargo.x;
  }
  const distance = g.launchX === null || g.landingX === null
    ? 0
    : Math.max(0, (g.landingX - g.launchX) / 30);

  const towerNodes = w.nodes.filter(node => node.tower && !node.fixed);
  const tntNodes = w.nodes.filter(node => node.type === 'tnt');
  const fallen = towerNodes.filter(node => node.y > (g.towerHeightLine ?? 520)).length;
  const demolitionValue = towerNodes.length ? (fallen / towerNodes.length) * 100 : 0;
  const lift = g.drawbridge ? g.drawbridge.progress * 100 : 0;
  const span = longestUnsupportedSpan(g);

  let value = 0;
  if (g.level === 0) value = g.cart ? Math.max(0, (g.cart.x - 310) / 50) : 0;
  if (g.level === 1) value = height;
  if (g.level === 2) value = distance;
  if (g.level === 3) value = lift;
  if (g.level === 4) value = demolitionValue;
  if (g.level === 5) value = span;
  g.measurement = Number.isFinite(value) ? value : 0;
  g.medal = medalFor(challenge, g.measurement);
  g.longestSpan = span;
  g.score = g.level === 5 ? Math.round(span * 100) : Math.round(g.measurement * 100);

  const goals = [
    [
      g.cart?.x >= 930 && deckRide,
      g.cart?.x >= 930 && deckRide,
      path,
      g.time < 60
    ],
    [
      height >= 10,
      g.standing >= 10,
      height >= 10 && intact.some(beam => beam.a.tower && beam.b.tower),
      anchors.length >= 2 && noSnap
    ],
    [
      w.beams.some(beam => beam.type === 'spring' && beam.catapultArm),
      !!g.cargo?.released,
      distance >= 20,
      !!g.cargo?.landed && !g.cargo.broken
    ],
    [
      !!g.drawbridge?.connected,
      !!g.drawbridge?.crossedBeforeLift,
      lift >= 70,
      anchors.length >= 2 && anchors.every(anchor => anchor.fixed)
    ],
    [
      tntNodes.length > 0,
      !!w.exploded,
      demolitionValue >= 80,
      towerNodes.length > 0 && demolitionValue >= 100
    ],
    [
      span >= 10,
      !!w.nodes.find(node => node.type === 'motor'),
      g.time > 0,
      path
    ]
  ];
  const bonuses = [
    [
      w.beams.filter(beam => beam.broken && beam.type === 'steel').length === 0,
      g.spent < 900
    ],
    [
      w.nodes.length + intact.length < 40,
      !w.beams.some(beam => beam.type === 'steel')
    ],
    [
      w.nodes.some(node => node.type === 'balloon'),
      distance >= 20 && g.time <= 30
    ],
    [
      w.beams.some(beam => beam.type === 'rope'),
      w.breaks === 0
    ],
    [
      tntNodes.length === 1,
      demolitionValue >= 100 && g.time <= 15
    ],
    [
      span >= 30,
      g.score >= 2000
    ]
  ];
  g.goals = goals[g.level];
  g.bonuses = bonuses[g.level];
  return g.goals.every(Boolean);
}
