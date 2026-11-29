import{
  parts,snap
}
from './parts.js';
export function input(g){
  let c=g.canvas;
  function pos(e){
    let r=c.getBoundingClientRect();
    return{
      x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*800/r.height
    }
    ;
  }
  c.onpointerdown=e=>{
    if(g.playing)return;
    g.audio.clank();
    g.drag=pos(e);
    if(g.grid){
      g.drag.x=snap(g.drag.x);
      g.drag.y=snap(g.drag.y)
    }
  }
  ;
  c.onpointermove=e=>g.pointer=pos(e);
  c.onpointerup=e=>{
    if(!g.drag||g.playing)return;
    let p=parts[g.tool],end=pos(e);
    if(g.credits<p.cost){
      g.drag=null;
      return;
    }
    g.credits-=p.cost;
    g.spent+=p.cost;
    let a=g.drag;
    let dx=end.x-a.x,dy=end.y-a.y;
    end={
      x:a.x+dx*Math.cos(g.angle)-dy*Math.sin(g.angle),y:a.y+dx*Math.sin(g.angle)+dy*Math.cos(g.angle)
    }
    ;
    if(g.grid){
      end.x=snap(end.x);
      end.y=snap(end.y)
    }
    if(['wood','steel','rope','spring'].includes(g.tool)){
      let near=v=>g.world.nodes.find(n=>Math.hypot(n.x-v.x,n.y-v.y)<18)||g.world.node(v.x,v.y);
      g.world.beam(near(a),near(end),g.tool);
    }
    else g.world.node(end.x,end.y,g.tool,g.tool==='anchor');
    g.drag=null;
  }
  ;
  c.oncontextmenu=e=>{
    e.preventDefault();
    let p=pos(e),n=g.world.nodes.reduce((a,b)=>Math.hypot(b.x-p.x,b.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y)?b:a);
    g.world.nodes=g.world.nodes.filter(x=>x!==n);
    g.world.beams=g.world.beams.filter(b=>b.a!==n&&b.b!==n);
  }
  ;
  window.onkeydown=e=>{
    if(e.code==='Space'){
      e.preventDefault();
      g.playing=!g.playing
    }
    if(e.key.toLowerCase()==='p')g.paused=!g.paused;
    if(e.key.toLowerCase()==='m')g.audio.muted=!g.audio.muted;
    if(e.key.toLowerCase()==='r')g.select(g.level);
    if(e.key.toLowerCase()==='g')g.grid=!g.grid;
    if(e.key.toLowerCase()==='q')g.angle+=Math.PI/12;
    if(e.key.toLowerCase()==='e'){
      for(let n of g.world.nodes.filter(n=>n.type==='tnt')){
        g.world.burst(n.x,n.y,'#ff9a4b');
        for(let p of g.world.nodes){
          let d=Math.hypot(p.x-n.x,p.y-n.y)+10;
          if(!p.fixed){
            p.px-= (p.x-n.x)*20/d;
            p.py-=(p.y-n.y)*20/d
          }
        }
      }
      g.audio.tone(60,.6)
    }
  }
  ;
}
