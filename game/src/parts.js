export const parts={
  spring:{
    name:'Spring',cost:40,color:'#d9c18f',stiff:.1,limit:2
  }
  ,wood:{
    name:'Wood plank',cost:18,color:'#bd8850',stiff:.85,limit:.16
  }
  ,steel:{
    name:'Steel beam',cost:45,color:'#9aaeb2',stiff:1,limit:.24
  }
  ,rope:{
    name:'Rope',cost:9,color:'#c9b884',stiff:.65,limit:.4
  }
  ,wheel:{
    name:'Wheel',cost:35,r:17
  }
  ,balloon:{
    name:'Balloon',cost:55,r:27
  }
  ,motor:{
    name:'Motor wheel',cost:80,r:19
  }
  ,crate:{
    name:'Crate',cost:30,r:18
  }
  ,anchor:{
    name:'Anchor',cost:25,r:9
  }
  ,tnt:{
    name:'TNT barrel',cost:65,r:17
  }
}
;
export const snap=v=>Math.round(v/24)*24;
