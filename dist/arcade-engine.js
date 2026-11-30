/* Fixed-step feline movement and physically checked obstacle clusters. */
(function (global) {
  const DT=1/120, BODY={left:173,right:221,height:40};
  function vertical(body,dt) {
    const boosting=body.holding && body.holdTime<.28 && body.vy>0;
    body.y+=body.vy*dt;
    body.vy-=(boosting?600:1800)*dt;
    body.holdTime+=dt;
    if(body.y<0){body.y=0;body.vy=0;}
  }
  function hit(y,item) {
    return item.x+item.w-5>BODY.left && item.x+5<BODY.right && y+8<item.h && y+BODY.height> (item.bottom||0)+5;
  }
  function feasible(parts,speed) {
    const solutions=[];
    for(let lead=.16;lead<=.46;lead+=.02){
      const cat={y:0,vy:610,holding:true,holdTime:0};
      let distance=0,clear=true,v=speed;
      for(let t=0;t<1.5;t+=DT){
        vertical(cat,DT); v=Math.min(580,v+2.8*DT); distance+=v*DT;
        if(parts.some(p=>hit(cat.y,{...p,x:BODY.right+speed*lead+p.offset-distance}))){clear=false;break;}
      }
      if(clear)solutions.push(lead);
    }
    return solutions.length>=4?{lead:solutions[Math.floor(solutions.length/2)],window:solutions.at(-1)-solutions[0]}:null;
  }
  class DeskRunner {
    constructor(random=Math.random){this.random=random;this.reset();}
    reset(){
      this.time=0;this.distance=0;this.speed=250;this.y=0;this.vy=0;this.holdTime=0;this.holding=false;
      this.obstacles=[];this.next=1.25;this.buffer=0;this.accumulator=0;this.state='ready';this.passed=0;
      this.landing=0;this.takeoff=0;this.group=0;
    }
    jump(){if(this.state==='running'){this.buffer=.13;this.holding=true;}}
    release(){this.holding=false;if(this.vy>520)this.vy=520;}
    makePattern(){
      const r=()=>this.random(),kind=Math.min(6,Math.floor(r()*7));
      const tier=Math.min(1,this.time/50);
      let parts;
      switch(kind){
        case 0:parts=[{offset:0,w:38+r()*32,h:32+r()*24,kind:0}];break;
        case 1:parts=[{offset:0,w:36,h:62+r()*12,kind:1}];break;
        case 2:parts=[{offset:0,w:55+r()*45,h:34+r()*18,kind:2}];break;
        case 3:parts=[{offset:0,w:40,h:38,kind:2},{offset:5,w:32,h:72+tier*32,bottom:38,kind:0}];break;
        case 4:parts=[{offset:0,w:32,h:38,kind:0},{offset:54+r()*12,w:36,h:48,kind:4}];break;
        case 5:parts=[{offset:0,w:44,h:44,kind:3},{offset:64,w:34,h:58,kind:1}];break;
        default:parts=[{offset:0,w:62+r()*35,h:36,kind:5},{offset:14,w:38,h:72+tier*35,bottom:36,kind:6}];
      }
      // Check the whole cluster, including stacks and close pairs, against the actual jump physics.
      const arrival=Math.min(580,Math.sqrt(this.speed*this.speed+2*2.8*779));
      let solution=feasible(parts,arrival);
      if(!solution){parts=[{offset:0,w:38,h:34,kind:0}];solution=feasible(parts,arrival);}
      return {parts,solution,width:Math.max(...parts.map(p=>p.offset+p.w))};
    }
    advance(elapsed){
      if(this.state!=='running')return;
      this.accumulator+=Math.min(Math.max(elapsed,0),.1);
      while(this.accumulator>=DT&&this.state==='running'){this.step(DT);this.accumulator-=DT;}
    }
    step(dt){
      this.time+=dt;this.speed=Math.min(580,250+this.time*2.8);this.distance+=this.speed*dt;
      this.landing=Math.max(0,this.landing-dt);this.takeoff=Math.max(0,this.takeoff-dt);
      if(this.buffer>0&&this.y===0){this.vy=this.holding?610:520;this.holdTime=0;this.buffer=0;this.takeoff=.1;}
      this.buffer=Math.max(0,this.buffer-dt);
      const airborne=this.y>0;
      vertical(this,dt);
      if(airborne&&this.y===0)this.landing=.12;
      this.next-=dt;
      if(this.next<=0){
        const cluster=this.makePattern(),id=++this.group;
        for(const p of cluster.parts)this.obstacles.push({...p,x:1000+p.offset,group:id,lead:cluster.solution.lead,scored:false});
        // Even the longest held jump has time to land and accept a new input before the next cluster.
        this.next=cluster.width/this.speed+1.18+this.random()*.38;
      }
      for(const item of this.obstacles){
        item.x-=this.speed*dt;
        if(!item.scored&&item.x+item.w<BODY.left){item.scored=true;this.passed++;}
        if(hit(this.y,item))this.state='over';
      }
      this.obstacles=this.obstacles.filter(item=>item.x+item.w>-30);
    }
    get score(){return Math.floor(this.distance/25);}
  }
  DeskRunner.feasible=feasible;DeskRunner.body=BODY;
  if(typeof module!=='undefined'&&module.exports)module.exports=DeskRunner;else global.DeskRunner=DeskRunner;
})(globalThis);

