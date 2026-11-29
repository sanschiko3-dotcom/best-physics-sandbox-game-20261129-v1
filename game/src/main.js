import{
  World
}
from './physics.js';
import{
  Audio
}
from './audio.js';
import{
  stage
}
from './shots.js';
import{
  render
}
from './render.js';
import{
  input
}
from './input.js';
import{
  setupHUD,hud,results
}
from './hud.js';
import{
  measure,challenges
}
from './challenges.js';
let saved;
try{
  saved=JSON.parse(localStorage.getItem('girderwright')||'{}')
}
catch{
  saved={
  }
}
const params=new URLSearchParams(location.search),shot=params.get('shot');
const g={
  canvas:document.querySelector('canvas'),world:new World(),audio:new Audio(),spent:0,goals:[],bonuses:[],credits:saved.credits??1800,level:0,time:0,playing:false,paused:false,grid:true,tool:'wood',angle:0,pointer:{
    x:0,y:0
  }
  ,medals:saved.medals||{
  }
}
;
g.canvas.width=1280;
g.canvas.height=800;
g.ctx=g.canvas.getContext('2d');
g.select=i=>{
  g.level=i;
  g.world=new World();
  g.world.onBreak = () => g.audio.snap();
  g.time=0;
  g.playing=false;
  g.finished=false;
  g.spent=0;
  g.standing=0;
  g.launchX=null;
  g.landingX=null;
  stage(g,'');
}
;
window.selectLevel=g.select;
g.level=shot==='tower'?1:shot==='catapult'?2:0;
stage(g,shot);
setupHUD(g);
input(g);
if(shot){
  g.time=shot==='start'?24:14;
  g.playing=true;
}
if(shot==='results')results(g);
let last=0,acc=0;
function loop(t){
  let dt=Math.min(.05,(t-last)/1000);
  last=t;
  if(!shot&&g.playing&&!g.paused){
    g.time+=dt;
    g.world.wind=g.braced?2:5+g.time*.5;
    acc+=dt;
    while(acc>1/60){
      g.world.step(1/60);
      acc-=1/60;
    }
    if(measure(g,dt)&&!g.finished){
      g.finished=true;
      let success=true;
      g.credits+=success?challenges[g.level].reward:0;
      g.medals[g.level]=success?'gold':'bronze';
      localStorage.setItem('girderwright',JSON.stringify({
        credits:g.credits,medals:g.medals
      }
      ));
      results(g);
      if(!success)document.querySelector('#result h2').textContent='Structure lost. Try another approach.';
      g.audio.success();
    }
  }
  measure(g,0);
  g.audio.wind(Math.max(0,g.time/60));
  render(g);
  hud(g);
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
window.game = g;
