export function render(g){
  let c=g.ctx;
  c.clearRect(0,0,1280,800);
  let grad=c.createLinearGradient(0,0,0,800);
  grad.addColorStop(0,'#132b39');
  grad.addColorStop(1,'#81908a');
  c.fillStyle=grad;
  c.fillRect(0,0,1280,800);
  for(let i=0;
  i<80;
  i++){
    let x=(i*137)%1280,y=100+(i*53)%510;
    c.strokeStyle='#b9d5cd0c';
    c.beginPath();
    c.moveTo(x,120);
    c.lineTo(x,650);
    c.stroke();
  }
  c.fillStyle='#273d43';
  c.beginPath();
  c.moveTo(0,540);
  for(let i=0;
  i<=16;
  i++)c.lineTo(i*85,390+Math.sin(i*2.1)*65);
  c.lineTo(1280,800);
  c.lineTo(0,800);
  c.fill();
  c.fillStyle='#405552';
  c.fillRect(0,535,310,265);
  c.fillRect(930,500,350,300);
  c.fillStyle='#b69a6b';
  c.fillRect(0,531,310,12);
  c.fillRect(930,496,350,12);
  c.fillStyle='#172c32';
  c.fillRect(310,650,620,150);
  for(let i=0;
  i<34;
  i++){
    c.strokeStyle='#759b9b44';
    c.beginPath();
    c.moveTo(320+i*18,680+(i%4)*17);
    c.lineTo(340+i*18,680+(i%4)*17);
    c.stroke();
  }
  c.strokeStyle='#b3c1ac55';
  c.setLineDash([4,7]);
  c.beginPath();
  c.moveTo(310,585);
  c.lineTo(930,585);
  c.stroke();
  c.setLineDash([]);
  if ((g.level === 1 || g.level === 4) && g.towerHeightLine) {
    c.strokeStyle = '#e8bc7277';
    c.setLineDash([8, 8]);
    c.beginPath();
    c.moveTo(430, g.towerHeightLine);
    c.lineTo(790, g.towerHeightLine);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#e8bc72';
    c.fillText('10 m MARK', 435, g.towerHeightLine - 8);
  }
  c.fillStyle='#c3cfb8';
  c.font='12px monospace';
  c.fillText('←────────── 12.0 m / RAVINE 04 ──────────→',435,605);
  for(let b of g.world.beams){
    if(b.broken)continue;
    let {
      a,b:z
    }
    =b;
    c.lineWidth=b.type==='rope'?3:10;
    c.strokeStyle=b.type==='rope'?'#c9b888':b.stress>.5?'#d8814b':b.stress>.25?'#d2ba69':'#86aa89';
    c.beginPath();
    c.moveTo(a.x,a.y);
    if(b.type==='spring'){
      let dx=z.x-a.x,dy=z.y-a.y,len=Math.hypot(dx,dy)||1;
      for(let j=1;
      j<=24;
      j++){
        let t=j/24,offset=j===24?0:Math.sin(j*Math.PI/2)*7;
        c.lineTo(a.x+dx*t-dy/len*offset,a.y+dy*t+dx/len*offset);
      }
    }
    else c.lineTo(z.x,z.y);
    c.stroke();
    c.lineWidth=1;
    c.strokeStyle='#182a2d88';
    c.beginPath();
    c.moveTo(a.x,a.y-2);
    c.lineTo(z.x,z.y-2);
    c.stroke();
    for(let n of [a,z]){
      c.fillStyle='#253b3e';
      c.beginPath();
      c.arc(n.x,n.y,3,0,7);
      c.fill();
    }
  }
  for(let n of g.world.nodes){
    if(n.type==='joint'){
      if(n.fixed){
        c.fillStyle='#efbd6f';
        c.fillRect(n.x-10,n.y-5,20,13);
      }
      continue;
    }
    c.save();
    c.translate(n.x,n.y);
    if(n.type==='balloon'){
      c.fillStyle='#da825e';
      c.beginPath();
      c.ellipse(0,0,27,36,0,0,7);
      c.fill();
      c.strokeStyle='#f4c991';
      c.stroke();
      c.beginPath();
      c.ellipse(0,0,13,36,0,0,7);
      c.stroke();
    }
    else if(n.type==='crate'||n.type==='tnt'){
      c.fillStyle=n.type==='tnt'?'#c75d48':'#ba8e56';
      c.fillRect(-18,-18,36,36);
      c.strokeStyle='#57452c';
      c.lineWidth=3;
      c.strokeRect(-16,-16,32,32);
      c.beginPath();
      c.moveTo(-16,-16);
      c.lineTo(16,16);
      c.moveTo(16,-16);
      c.lineTo(-16,16);
      c.stroke();
    }
    else{
      c.fillStyle='#16272c';
      c.beginPath();
      c.arc(0,0,n.r,0,7);
      c.fill();
      c.strokeStyle='#dda75c';
      c.lineWidth=4;
      c.stroke();
      c.fillStyle='#d9c395';
      c.fillRect(-5,-5,10,10);
      if(n===g.cart){
        c.fillStyle='#e3b96d';
        c.fillRect(-34,-34,68,19);
        c.fillStyle='#182b30';
        c.fillText('POST',-15,-21);
      }
    }
    c.restore();
  }
  for(let p of g.world.debris){
    c.fillStyle=p.color;
    c.fillRect(p.x,p.y,4,4);
  }
  c.fillStyle='#e8bc72';
  c.font='12px monospace';
  c.fillText('WIND → '+Math.round(g.world.wind)+' km/h',990,438);
  c.strokeStyle='#edc16c';
  c.beginPath();
  c.moveTo(990,450);
  c.lineTo(1080,450);
  c.lineTo(1070,444);
  c.stroke();
  c.fillStyle='#13282ddf';
  c.fillRect(1000,530,250,110);
  c.strokeStyle='#a4b9ab';
  c.strokeRect(1010,540,230,90);
  for(let b of g.world.beams){
    c.beginPath();
    c.moveTo(1010+b.a.x*.17,547+b.a.y*.12);
    c.lineTo(1010+b.b.x*.17,547+b.b.y*.12);
    c.stroke();
  }
  c.fillStyle='#e2c895';
  c.fillText('STRUCTURAL OVERVIEW',1015,555);
  if(g.drag){
    c.strokeStyle='#f4d697';
    c.lineWidth=5;
    c.beginPath();
    c.moveTo(g.drag.x,g.drag.y);
    c.lineTo(g.pointer.x,g.pointer.y);
    c.stroke();
  }
}
