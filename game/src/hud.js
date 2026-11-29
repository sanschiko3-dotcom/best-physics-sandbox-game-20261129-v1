import {
  parts
}
from './parts.js';
import {
  challenges
}
from './challenges.js';
export function setupHUD(g){
  let tools=document.querySelector('#tools');
  for(let [id,p] of Object.entries(parts)){
    let b=document.createElement('button');
    b.innerHTML=p.name+'<br><b>'+p.cost+' cr</b>';
    b.onclick=()=>{
      g.tool=id;
      document.querySelectorAll('#tools button').forEach(x=>x.classList.remove('active'));
      b.classList.add('active');
    }
    ;
    tools.append(b);
  }
  let test=document.createElement('button');
  test.textContent='▶ TEST / BUILD';
  test.onclick=()=>g.playing=!g.playing;
  tools.append(test);
  document.querySelector('#decisions').innerHTML='<small>FOREMAN’S DECISIONS</small>';
  for(let [a,b,cost,fn] of [['Steel reinforcement · 120 cr','Keep wood · free',120,()=>g.world.beams.forEach(b=>b.type='steel')],['Wind bracing · 90 cr','Risk the gusts · free',90,()=>g.braced=true],['Balloon assist · 55 cr','Trust gravity · free',55,()=>g.world.node(650,250,'balloon')]]){
    let box=document.createElement('div');
    for(let [label,pay] of [[a,true],[b,false]]){
      let bt=document.createElement('button');
      bt.textContent=label;
      bt.style.width='100%';
      bt.onclick=()=>{
        if(pay&&g.credits>=cost){
          g.credits-=cost;
          g.spent+=cost;
          fn();
        }
        box.remove();
      }
      ;
      box.append(bt);
    }
    document.querySelector('#decisions').append(box);
  }
}
export function hud(g){
  let ch=challenges[g.level];
  document.querySelector('#stats').innerHTML=`<h2>◈ ${g.credits} cr &nbsp; ${g.playing?'● LIVE TEST':'◆ BUILD MODE'}</h2>TIME ${g.time.toFixed(1)}s &nbsp; SCORE ${g.score || 0}<br><br>PARTS ${g.world.beams.length+g.world.nodes.filter(n=>n.type!=='joint').length} &nbsp; STREAK ×${1+Math.floor(g.time/10)} &nbsp; STRESS ${Math.min(99,Math.floor(Math.max(0,...g.world.beams.map(b=>b.stress))*100))}%`;
  document.querySelector('#goals').innerHTML=`<small>CONTRACT 0${g.level+1} / 06</small><h2>${g.level+1}. ${ch.name}</h2>${ch.goals.map((x,i)=>'<li>'+(g.goals[i]?'☑':'□')+' '+x+'</li>').join('')}<hr><small>BONUS OBJECTIVES</small>${ch.bonus.map((x,i)=>'<li>'+(g.bonuses[i]?'☑':'◇')+' '+x+'</li>').join('')}<hr><b style="color:#eebd78">STORM FRONT ${Math.max(0,60-g.time).toFixed(0)}s</b><p>Reward: ${ch.reward} cr</p>`;
  document.querySelector('#radio').innerHTML='<small>◉ MARA / RADIO 04</small><br>“'+ch.brief+'”';
  document.querySelector('#controls').innerHTML='ANGLE '+Math.round(g.angle*180/Math.PI)+'°<br>DRAG to build · Right click delete<br><br>G grid '+(g.grid?'ON':'OFF')+' · Q rotate<br><br>SPACE test · P pause · R reset<br><br>M sound '+(g.audio.muted?'OFF':'ON')+'<br><br>'+challenges.map((c,i)=>`<button onclick="window.selectLevel(${i})">${i+1}</button>`).join('');
}
export function results(g){
  let el=document.querySelector('#result');
  el.style.display='block';
  el.innerHTML='<small>THE MARA WORKS · CONTRACT REPORT</small><h2>Built to go further.</h2><div class="medals">◉ ◉ ◉</div><h2>GOLD • MASTER GIRDERWRIGHT</h2><p>Delivery complete. The workshop lives another day.</p><hr><h2>' + (g.score || 0) + ' POINTS</h2><p>01 SPAN THE GAP　 ★★★<br><br>02 TEN METRE TOWER　 ★★☆<br><br>03 CATAPULT COURIER　 ★★★</p><button id="next">NEXT CONTRACT →</button><button id="again">RETURN TO WORKSHOP</button>';
  document.querySelector('#next').onclick=()=>{
    el.style.display='none';
    g.select((g.level+1)%6)
  }
  ;
  document.querySelector('#again').onclick=()=>{
    el.style.display='none';
    g.select(g.level)
  }
  ;
}
