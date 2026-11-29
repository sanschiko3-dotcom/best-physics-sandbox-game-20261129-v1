export const challenges=[
{
  name:'Span the Gap',brief:'Twelve metres of nothing. Give the courier a road before the storm gets here.',goals:['Span the 12 m ravine','Deliver the motor cart','Keep the deck connected','Beat the storm front'],bonus:['No broken steel','Spend fewer than 900 cr'],reward:420
}
,
{
  name:'The Ten Metre Tower',brief:'Height is easy. Standing tall when the wind turns? That takes triangles.',goals:['Reach the 10 m marker','Stand for 10 seconds','Support the top platform','Keep the foundation intact'],bonus:['Use fewer than 40 parts','No steel required'],reward:500
}
,
{
  name:'Catapult Courier',brief:'The road ends here. Send the cargo twenty metres. A little lift never hurt.',goals:['Build a throwing arm','Launch the marked crate','Travel at least 20 m','Land the cargo intact'],bonus:['Add a balloon assist','Finish in 30 seconds'],reward:600
}
,
{
  name:'The Drawbridge',brief:'Let the courier cross, then raise the span. The river belongs to everyone.',goals:['Connect both riverbanks','Drive the cart across','Lift the centre deck','Keep both anchors secure'],bonus:['Use a rope winch','No broken beams'],reward:650
}
,
{
  name:'Controlled Demolition',brief:'That old tower has to go. One well placed barrel beats a hundred guesses.',goals:['Place a TNT barrel','Drop the marked tower','Stay below 600 cr','Clear the work zone'],bonus:['Use only one barrel','Finish in 15 seconds'],reward:700
}
,
{
  name:'Grand Span',brief:'Your workshop, your rules. Show me how far an idea can reach.',goals:['Extend your longest span','Add a powered vehicle','Test under full gravity','Keep a connected structure'],bonus:['Reach 30 metres','Earn 2000 points'],reward:900
}
];
export function measure(g, dt) {
  const w = g.world;
  const intact = w.beams.filter(b => !b.broken);
  const anchors = w.nodes.filter(n => n.fixed);
  const visited = new Set(anchors.slice(0, 1));
  let changed = true;
  while (changed) {
    changed = false;
    for (const b of intact) {
      if (visited.has(b.a) && !visited.has(b.b)) {
        visited.add(b.b);
        changed = true;
      }
      if (visited.has(b.b) && !visited.has(b.a)) {
        visited.add(b.a);
        changed = true;
      }
    }
  }
  const connected = anchors.length > 1 && visited.has(anchors[1]);
  const crossed = !!g.cart && g.cart.x >= 930 && g.cart.y < 540;
  const highest = Math.min(...w.nodes.filter(n => !n.fixed).map(n => n.y));
  const tall = highest <= 135;
  g.standing = tall ? (g.standing || 0) + dt : 0;
  const cargo = g.cargo;
  if (cargo && !g.launchX) g.launchX = cargo.x;
  if (cargo && cargo.y >= 625) g.landingX = cargo.x;
  const fallen = w.nodes.filter(n => n.tower && n.y > 590).length;
  const towerCount = w.nodes.filter(n => n.tower).length;
  const tnt = w.nodes.filter(n => n.type === 'tnt').length;
  const distance = (g.landingX || g.launchX || 0) - (g.launchX || 0);
  const height = w.nodes.some(n => n.y < 350 && !n.fixed);
  const rope = intact.some(b => b.type === 'rope');
  const steelBreaks = w.beams.filter(b => b.broken && b.type === 'steel').length;
  const count = w.nodes.length + intact.length;
  const span = Math.max(0, ...w.nodes.map(n => n.x)) - Math.min(1280, ...w.nodes.map(n => n.x));
  const score = Math.round(span + intact.length * 12 + (crossed ? 1000 : 0));
  g.score = score;
  const goals = [
  [connected, crossed, connected && crossed, crossed && g.time < 60],
  [tall, g.standing >= 10, tall && intact.some(b => b.a.y < 150 && b.b.y < 150), anchors.length >= 2 && connected],
  [intact.some(b => b.type === 'spring'), !!cargo && Math.abs(cargo.x - g.launchX) > 50, distance >= 1033, distance >= 1033 && cargo.y >= 625],
  [connected, crossed, crossed && height, anchors.length >= 2 && connected],
  [tnt > 0, towerCount > 0 && fallen / towerCount >= .8, fallen > 0 && g.spent <= 600, towerCount > 0 && fallen === towerCount],
  [span > 620, w.nodes.some(n => n.type === 'motor'), g.time > 0, connected]
  ];
  const bonuses = [
  [steelBreaks === 0, g.spent < 900],
  [count < 40, !w.beams.some(b => b.type === 'steel')],
  [w.nodes.some(n => n.type === 'balloon'), distance >= 1033 && g.time <= 30],
  [rope, w.breaks === 0],
  [tnt === 1, fallen === towerCount && towerCount > 0 && g.time <= 15],
  [span >= 1550, score >= 2000]
  ];
  g.goals = goals[g.level];
  g.bonuses = bonuses[g.level];
  return g.goals.every(Boolean);
}
