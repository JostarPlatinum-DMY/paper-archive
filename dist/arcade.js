(() => {
  const dialog = document.createElement('dialog');
  dialog.className = 'desk-arcade'; dialog.setAttribute('aria-labelledby', 'arcade-title');
  dialog.innerHTML = `
    <header class="arcade-top"><div><p>STUDIO BREAK / PLAYABLE DEMO</p><h2 id="arcade-title">夕光跑跑 · Sunset Run</h2></div><button type="button" data-exit aria-label="关闭游戏，返回房间">返回房间 ×</button></header>
    <div class="arcade-bezel"><div class="arcade-screen">
      <canvas width="960" height="420" tabindex="0" aria-label="小猫跑酷，轻点短跳，长按高跳，P 暂停，Esc 返回房间"></canvas>
      <div class="arcade-hud"><div>旅途得分<strong data-score>0000</strong></div><div>个人最佳 <span data-best>0</span><strong data-speed>1.0 ×</strong></div></div>
      <div class="arcade-overlay"><h3></h3><p></p><button type="button" class="arcade-primary"></button></div>
    </div></div>
    <footer class="arcade-bottom"><div><p><b>轻点短跳 / 长按高远跳</b> 跳跃 · P 暂停</p><p>空格 / ↑ / 按住画面或跳跃键 · 留意叠放与连续障碍。</p><span class="arcade-status" role="status" aria-live="polite">准备出发</span></div><div class="arcade-actions"><button type="button" data-pause>暂停</button><button type="button" class="arcade-jump">跳跃</button></div></footer>`;
  document.body.append(dialog);
  const canvas = dialog.querySelector('canvas'), ctx = canvas.getContext('2d');
  const game = new DeskRunner();
  const overlay = dialog.querySelector('.arcade-overlay'), primary = dialog.querySelector('.arcade-primary');
  const status = dialog.querySelector('.arcade-status'), pause = dialog.querySelector('[data-pause]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let best = 0, raf = 0, previous, lastFocus;
  try { best = Number(localStorage.getItem('paper-sunset-best')) || 0; } catch { /* Optional local record. */ }
  const box = (x,y,w,h,color) => { ctx.fillStyle=color; ctx.fillRect(Math.round(x),Math.round(y),w,h); };
  function ui() {
    const state = game.state;
    overlay.hidden = state === 'running';
    overlay.querySelector('h3').textContent = state === 'over' ? '再跑远一点？' : state === 'paused' ? '让夕光等一等' : '把忙碌留在身后';
    overlay.querySelector('p').textContent = state === 'over' ? `本次 ${game.score} 分 · 跨过 ${game.passed} 个障碍` : state === 'paused' ? '已经为你暂停，准备好了再继续。' : '陪小猫穿过夕光。轻点短跳，长按越过高墙与长障碍。';
    primary.textContent = state === 'over' ? '再玩一次' : state === 'paused' ? '继续旅途' : '开始跑跑';
    pause.disabled = state === 'ready' || state === 'over';
    pause.textContent = state === 'paused' ? '继续' : '暂停';
    status.textContent = state === 'running' ? '正在奔跑 · 越跑越快' : state === 'over' ? '本次旅途结束，按空格再来一次' : state === 'paused' ? '已暂停' : '准备出发';
    if (state === 'over' && game.score > best) {
      best = game.score; try { localStorage.setItem('paper-sunset-best', String(best)); } catch { /* Optional local record. */ }
    }
    dialog.querySelector('[data-best]').textContent = best;
  }
  function action() {
    if (game.state === 'running') game.jump();
    else if (game.state === 'paused') { game.state = 'running'; previous = undefined; ui(); }
    else { game.reset(); game.state = 'running'; previous = undefined; ui(); }
    canvas.focus({ preventScroll: true });
  }
  function togglePause() {
    releaseAll();
    if (!['running','paused'].includes(game.state)) return;
    game.state = game.state === 'running' ? 'paused' : 'running'; previous = undefined; ui();
  }
  const catImage=new Image();
  let catAtlas;
  catImage.addEventListener('load',()=>{
    const sheet=document.createElement('canvas');sheet.width=catImage.naturalWidth;sheet.height=catImage.naturalHeight;
    const c=sheet.getContext('2d',{willReadFrequently:true});c.drawImage(catImage,0,0);
    const pixels=c.getImageData(0,0,sheet.width,sheet.height);
    for(let i=3;i<pixels.data.length;i+=4)if(pixels.data[i]<32)pixels.data[i]=0;
    c.putImageData(pixels,0,0);
    const frames=[];
    for(let row=0;row<3;row++)for(let col=0;col<4;col++){
      let x0=sheet.width,y0=sheet.height,x1=0,y1=0;
      for(let y=Math.round(row*sheet.height/3);y<Math.round((row+1)*sheet.height/3);y++)for(let x=Math.round(col*sheet.width/4);x<Math.round((col+1)*sheet.width/4);x++){
        if(pixels.data[(y*sheet.width+x)*4+3]<80)continue;
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
      }
      frames.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1});
    }
    catAtlas={sheet,frames,scale:134/(frames.reduce((sum,f)=>sum+f.w,0)/12)};
  });
  catImage.src='assets/studio/sunset-cat.webp';
  function drawCat(painter,x,foot,pose,scale=1) {
    if(!catAtlas)return;
    const f=catAtlas.frames[pose],k=catAtlas.scale*scale;
    painter.save();painter.imageSmoothingEnabled=true;painter.imageSmoothingQuality='high';
    painter.drawImage(catAtlas.sheet,f.x,f.y,f.w,f.h,x-f.w*k*.62,foot-f.h*k,f.w*k,f.h*k);painter.restore();
  }
  function hero() {
    let pose=8;
    if(game.y>0)pose=game.takeoff>.06?4:game.vy>230?5:game.vy> -180?6:7;
    else if(game.landing>0)pose=9;
    else if(game.state==='running')pose=Math.floor(game.distance/20)%4;
    drawCat(ctx,197,332-game.y,pose);
  }
  function obstacle(item) {
    const {x,w,h,kind}=item,bottom=item.bottom||0,y=332-h,height=h-bottom;
    if(kind===0){
      const colors=['#788967','#b78360','#d8bc85'];
      for(let i=0;i<Math.ceil(height/17);i++){const bh=Math.min(17,height-i*17),by=332-bottom-i*17-bh;box(x,by,w,bh,colors[i%3]);box(x+4,by+3,w-8,Math.max(2,bh-6),'#efe0ba');box(x,by,4,bh,colors[i%3]);}
    }else if(kind===1){
      box(x+4,y+height*.56,w-8,height*.44,'#b88160');box(x+1,y+height*.54,w-2,5,'#d39c70');
      box(x+w*.45,y+8,4,height*.5,'#617652');box(x+2,y+9,w*.43,12,'#83935c');box(x+w*.5,y,w*.45,13,'#60764e');box(x+w*.51,y+21,w*.46,10,'#9aab70');
    }else if(kind===2){box(x,y,w,height,'#c99765');box(x+3,y+4,w-6,4,'#e2b780');box(x+w*.42,y,9,height,'#e8c99b');box(x+5,y+height-11,11,3,'#976a46');
    }else if(kind===3){box(x,y,w,height,'#a8b19b');box(x+3,y+4,w-6,height-7,'#d5dcc5');box(x+w*.5-8,y+9,16,6,'#6b7c67');box(x+4,y+height-5,w-8,3,'#7b8e78');
    }else if(kind===4){box(x,y+6,w,height-6,'#dbc79d');box(x+3,y,w-6,8,'#eee0be');box(x+8,y+14,w-16,13,'#819478');box(x+w,y+12,7,16,'#a68a61');
    }else if(kind===5){box(x,y,w,height,'#c3a375');for(let k=6;k<w;k+=10)box(x+k,y+4,3,height-8,'#a48960');box(x,y,w,5,'#e4c99c');box(x,y+height-6,w,6,'#927453');
    }else {box(x,y,w,height,'#9aa98b');box(x+3,y+4,w-6,height-8,'#c6cdae');box(x+9,y+height*.4,w-18,7,'#7c8d72');}
  }
  function draw() {
    const d=game.distance, parallax=reduced ? 0 : d;
    const sky=ctx.createLinearGradient(0,0,0,332); sky.addColorStop(0,'#b7ccbd'); sky.addColorStop(.65,'#f4d7b4'); sky.addColorStop(1,'#f2c998'); ctx.fillStyle=sky; ctx.fillRect(0,0,960,420);
    ctx.fillStyle='#fff0c4'; ctx.beginPath(); ctx.arc(734,107,48,0,Math.PI*2); ctx.fill();
    for(let layer=0;layer<2;layer++) for(let i=-1;i<14;i++) {
      const spacing=91, x=i*spacing-(parallax*(layer?.17:.07)%spacing), h=42+((i+28)*37%67);
      box(x,272-h+layer*22,66,h+65,layer?'#9ba98a':'#c1bea0');
      if(layer) for(let j=0;j<3;j++) box(x+10+j*17,284-h,6,12,'#d9cfaa');
    }
    // A long sunlit windowsill, with distant slow-moving leaves.
    box(0,282,960,9,'#728b73'); box(0,291,960,41,'#b6c7a5');
    for(let i=0;i<9;i++) { const x=i*150-(parallax*.3%150); box(x,306,24,3,'#d3dcbb'); }
    box(0,332,960,7,'#7d694c'); box(0,339,960,81,'#d3b58a');
    for(let i=-1;i<14;i++) { const x=i*90-(d%90); box(x,343,1,77,'#b6956b'); box(x+9,367,54,2,'#c6a477'); box(x+26,399,36,2,'#e3c79e'); }
    ctx.fillStyle='#53684725'; ctx.beginPath(); ctx.ellipse(192,335,27-game.y*.08,5,0,0,Math.PI*2); ctx.fill();
    game.obstacles.forEach(obstacle); hero();
    if(game.y>0 && !reduced) { box(154,328,6,3,'#eee1b9'); box(140,330,4,2,'#eee1b9'); }
    dialog.querySelector('[data-score]').textContent=String(game.score).padStart(4,'0');
    dialog.querySelector('[data-speed]').textContent=(game.speed/250).toFixed(1)+' ×';
  }
  function loop(now) {
    if(!dialog.open) { raf=0; return; }
    const old=game.state;
    game.advance(previous===undefined?0:(now-previous)/1000); previous=now;
    if(old!==game.state) ui(); draw(); raf=requestAnimationFrame(loop);
  }
  function open() {
    if(dialog.open) return; lastFocus=document.activeElement; game.reset(); ui(); draw();
    dialog.showModal(); previous=undefined; if(!raf) raf=requestAnimationFrame(loop); primary.focus();
    window.dispatchEvent(new Event('studio-arcade-open'));
  }
  dialog.querySelector('[data-exit]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{ cancelAnimationFrame(raf); raf=0; game.state='paused'; releaseAll(); lastFocus?.focus({preventScroll:true}); });
  primary.addEventListener('click',action); pause.addEventListener('click',togglePause);
  const controls=new Set();
  function press(source){if(controls.has(source))return;const first=controls.size===0;controls.add(source);if(first)action();}
  function release(source){controls.delete(source);if(!controls.size)game.release();}
  function releaseAll(){controls.clear();game.release();}
  for(const target of [canvas,dialog.querySelector('.arcade-jump')]){
    target.addEventListener('pointerdown',e=>{e.preventDefault();target.setPointerCapture(e.pointerId);press('pointer'+e.pointerId);});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(type,e=>release('pointer'+e.pointerId));
  }
  dialog.querySelector('.arcade-jump').addEventListener('click',e=>{if(e.detail===0){action();game.release();}});
  dialog.addEventListener('keydown',e=>{
    if(['Space','ArrowUp','KeyW','KeyP'].includes(e.code)){
      e.preventDefault();e.stopPropagation();if(!e.repeat){if(e.code==='KeyP')togglePause();else press(e.code);}
    }
  });
  window.addEventListener('keyup',e=>{if(['Space','ArrowUp','KeyW'].includes(e.code))release(e.code);});
  function autoPause() { releaseAll(); if(dialog.open && game.state==='running') { game.state='paused'; ui(); } }
  window.addEventListener('blur',autoPause); document.addEventListener('visibilitychange',()=>{if(document.hidden) autoPause();});
  function drawMonitor(painter, time) {
    const phase=reduced?0:time/1000;
    painter.save(); painter.transform(1,-.42,0,.85,548,354);
    painter.fillStyle='#c8d7bc'; painter.fillRect(0,0,104,85);
    painter.fillStyle='#fff0bd'; painter.beginPath(); painter.arc(78,21,10,0,Math.PI*2); painter.fill();
    painter.fillStyle='#9eaf8a'; painter.fillRect(0,49,104,16);
    painter.fillStyle='#b99263'; painter.fillRect(0,65,104,20);
    const hop=Math.max(0,Math.sin(phase*3))*17;
    drawCat(painter,28,65-hop,Math.floor(phase*8)%4,.16);
    painter.fillStyle='#a87a56'; painter.fillRect(104-(phase*27%130),54,8,11);
    painter.fillStyle='#344f3e'; painter.font='8px monospace'; painter.fillText('SUNSET RUN',9,13);
    painter.fillStyle='#fff7df'; painter.fillRect(39,73,27,9); painter.fillStyle='#45604b'; painter.font='7px monospace'; painter.fillText('PLAY',44,80);
    painter.restore();
  }
  window.studioArcade={open, drawMonitor, get isOpen(){return dialog.open;}};
})();
