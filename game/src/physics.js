export class World{
  constructor(){
    this.nodes=[];
    this.beams=[];
    this.debris=[];
    this.wind=0;
    this.breaks=0;
  }
  node(x,y,type='joint',fixed=false){
    let n={
      x,y,px:x,py:y,type,fixed,r: type==='joint'?4:18
    }
    ;
    this.nodes.push(n);
    return n;
  }
  beam(a,b,type='wood'){
    let c={
      a,b,type,length:Math.hypot(a.x-b.x,a.y-b.y),stress:0,broken:false
    }
    ;
    this.beams.push(c);
    return c;
  }
  burst(x,y,color='#e0af69'){
    for(let i=0;
    i<18;
    i++){
      let a=i*2.4;
      this.debris.push({
        x,y,vx:Math.sin(a)*3,vy:Math.cos(a)*3,life:70,color
      }
      );
    }
  }
  step(dt){
    for(let n of this.nodes){
      if(n.fixed)continue;
      let vx=(n.x-n.px)*.994,vy=(n.y-n.py)*.994;
      n.px=n.x;
      n.py=n.y;
      n.x+=vx+this.wind*.025;
      n.y+=vy+(n.type==='balloon'?-.13:.14);
      if(n.type==='motor')n.x+=.12;
      if(n.y > ((n.x < 310) ? 511 : (n.x > 930) ? 476 : 645)){
        n.y = n.x < 310 ? 511 : n.x > 930 ? 476 : 645;
        n.py=n.y+vy*.25;
        n.px=n.x-vx*.9;
      }
      if(n.x<10||n.x>1270)n.x=Math.max(10,Math.min(1270,n.x));
    }
    for(let k=0;
    k<8;
    k++)for(let b of this.beams){
      if(b.broken)continue;
      let dx=b.b.x-b.a.x,dy=b.b.y-b.a.y,d=Math.hypot(dx,dy)||1;
      let strain=(d-b.length)/b.length;
      b.stress=Math.max(Math.abs(strain)*7,b.stress*.985);
      if(b.type==='rope'&&strain<0)continue;
      if(b.type==='spring'){
        let force=strain*.9;
        if(!b.a.fixed){
          b.a.x+=dx/d*force;
          b.a.y+=dy/d*force;
        }
        if(!b.b.fixed){
          b.b.x-=dx/d*force;
          b.b.y-=dy/d*force;
        }
        continue;
      }
      if(Math.abs(strain)>(b.type==='steel'?.5:.32)){
        b.broken=true;
        this.breaks++;
        this.onBreak?.(b);
        this.burst(b.a.x,b.a.y);
        continue;
      }
      let f=(d-b.length)/d*.46;
      let ax=dx*f,ay=dy*f;
      if(!b.a.fixed){
        b.a.x+=ax;
        b.a.y+=ay
      }
      if(!b.b.fixed){
        b.b.x-=ax;
        b.b.y-=ay
      }
    }
    for(let n of this.nodes){
      if(n.fixed||n.type==='joint'||n.type==='balloon')continue;
      for(let b of this.beams){
        if(b.broken||b.a===n||b.b===n)continue;
        let dx=b.b.x-b.a.x,dy=b.b.y-b.a.y,t=Math.max(0,Math.min(1,((n.x-b.a.x)*dx+(n.y-b.a.y)*dy)/(dx*dx+dy*dy)));
        let x=b.a.x+dx*t,y=b.a.y+dy*t,d=Math.hypot(n.x-x,n.y-y);
        if(d<n.r+4&&d>0){
          let f=(n.r+4-d)/d;
          n.x+=(n.x-x)*f;
          n.y+=(n.y-y)*f;
          if(!b.a.fixed)b.a.y+=.12;
          if(!b.b.fixed)b.b.y+=.12;
        }
      }
    }
    this.debris=this.debris.filter(p=>--p.life>0);
    for(let p of this.debris){
      p.x+=p.vx;
      p.y+=p.vy;
      p.vy+=.1;
    }
  }
}
