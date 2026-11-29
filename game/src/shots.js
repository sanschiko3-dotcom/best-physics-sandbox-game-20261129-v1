export function stage(g,name){
  let w=g.world;
  const node=(x,y,t='joint',f=false)=>w.node(x,y,t,f);
  const beam=(a,b,t='wood')=>w.beam(a,b,t);
  let base=[];
  for(let i=0;
  i<11;
  i++)base.push(node(300+i*62,440,'joint',i===0||i===10));
  for(let i=0;
  i<10;
  i++){
    beam(base[i],base[i+1],'steel');
    let top=node(331+i*62,350-Math.sin(i/10*Math.PI)*80);
    beam(base[i],top);
    beam(top,base[i+1]);
    if(i)beam(w.nodes[w.nodes.indexOf(top)-1],top,'rope');
  }
  for(let i=0;
  i<3;
  i++){
    let a=node(340+i*34,414,'motor');
    beam(a,base[0],'rope').broken=true;
  }
  g.cart=node(405,408,'motor');
  g.cart.r=20;
  if(name==='start'){
    base[6].y+=28;
    base[7].y+=14;
    w.beams[18].broken=true;
    w.burst(700,450);
    g.cart.x=645;
    g.cart.px=645;
  }
  if(name==='tower'||g.level===1||g.level===4){
    w.nodes=[];
    w.beams=[];
    let prev=[node(490,635,'joint',true),node(730,635,'joint',true)];
    for(let j=1;
    j<=7;
    j++){
      let cur=[node(490+j*9,635-j*61),node(730-j*9,635-j*61)];
      beam(prev[0],cur[0],'steel');
      beam(prev[1],cur[1],'steel');
      beam(cur[0],cur[1]);
      beam(prev[0],cur[1]);
      beam(prev[1],cur[0]);
      prev=cur;
    }
    node(610,175,'crate');
    g.cart=null;
  }
  if(name==='catapult'||g.level===2){
    let a=node(420,610,'joint',true),b=node(565,480),c=node(740,580);
    beam(a,b,'steel');
    beam(b,c,'steel');
    beam(a,c,'rope');
    let balloon=node(835,270,'balloon');
    beam(balloon,c,'rope');
    g.cargo=node(745,260,'crate');
    g.cargo.px=740;
    g.cargo.py=263;
  }
  if(g.level===4)w.nodes.filter(n=>!n.fixed).forEach(n=>n.tower=true);
  w.beams.forEach((b,i)=>b.stress=(i%9)/12);
}
