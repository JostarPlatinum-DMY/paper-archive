(() => {
  const dialog = document.createElement('dialog');
  dialog.className = 'desk-arcade'; dialog.setAttribute('aria-labelledby', 'arcade-title');
  dialog.innerHTML = `
    <header class="arcade-top"><div><p>STUDIO BREAK / PLAYABLE DEMO</p><h2 id="arcade-title">夕光跑跑 · Sunset Run</h2></div><button type="button" data-exit aria-label="关闭游戏，返回房间">返回房间 ×</button></header>
    <div class="arcade-bezel"><div class="arcade-screen">
      <canvas width="960" height="420" tabindex="0" aria-label="横版自动跑酷，空格或上方向键跳跃，P 暂停，Esc 返回房间"></canvas>
      <div class="arcade-hud"><div>旅途得分<strong data-score>0000</strong></div><div>个人最佳 <span data-best>0</span><strong data-speed>1.0 ×</strong></div></div>
      <div class="arcade-overlay"><h3></h3><p></p><button type="button" class="arcade-primary"></button></div>
    </div></div>
    <footer class="arcade-bottom"><div><p><b>空格 / ↑ / 点按画面</b> 跳跃 · P 暂停</p><p>跨过书堆、花盆与纸箱，跑得越久，夕光流动得越快。</p><span class="arcade-status" role="status" aria-live="polite">准备出发</span></div><div class="arcade-actions"><button type="button" data-pause>暂停</button><button type="button" class="arcade-jump">跳跃</button></div></footer>`;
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
    overlay.querySelector('p').textContent = state === 'over' ? `本次 ${game.score} 分 · 跨过 ${game.passed} 个障碍` : state === 'paused' ? '已经为你暂停，准备好了再继续。' : '一小段不赶时间的旅途。跳过障碍，感受逐渐加速。';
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
    if (!['running','paused'].includes(game.state)) return;
    game.state = game.state === 'running' ? 'paused' : 'running'; previous = undefined; ui();
  }
  function hero() {
    const x=172, foot=332-game.y;
    const gait = game.state==='running' && !game.y ? Math.sin(game.distance / 14) * 7 : 0;
    ctx.save(); ctx.translate(x,foot);
    box(6,-6,12,6,'#694c37'); box(24,-6,15,6,'#694c37');
    box(8,-31,11,27-gait,'#596c4d'); box(23,-31,11,27+gait,'#738261');
    box(6,-7-gait,14,7,'#674b38'); box(23,-7+gait,16,7,'#674b38');
    box(5,-65,29,36,'#e9d8b8'); box(6,-63,5,30,'#fff0cf'); box(28,-59,6,27,'#c5b18d');
    box(7,-32,26,4,'#5e5137'); box(21,-32,4,3,'#d4b667');
    box(1,-57,8,23+gait/2,'#ead7b3'); box(31,-57,8,23-gait/2,'#ead7b3');
    box(2,-36+gait/2,6,8,'#c9956c'); box(33,-36-gait/2,6,8,'#d4a27a');
    box(14,-72,13,11,'#c9956c'); box(10,-89,26,23,'#d9ab80'); box(34,-80,5,7,'#d9ab80');
    box(8,-94,27,15,'#4f3929'); box(5,-90,9,19,'#4f3929'); box(12,-99,19,10,'#61452e');
    box(19,-97,9,4,'#8a633e'); box(30,-82,3,4,'#3a352c'); box(7,-75,7,7,'#61452e');
    box(13,-63,14,5,'#af7250'); ctx.restore();
  }
  function obstacle(item) {
    const {x,w,h,kind}=item, y=332-h;
    if(kind===0) { // clothbound books
      box(x,y,w,h,'#a76c51'); box(x+4,y+4,w-8,10,'#f0dfb8'); box(x,y+18,w,4,'#6a7a60'); box(x+4,y+25,w-8,14,'#d9bd87'); box(x+7,y+28,w-15,2,'#9f8559');
    } else if(kind===1) {
      box(x+5,y+38,w-10,28,'#ad7959'); box(x+2,y+35,w-4,6,'#cb966e');
      box(x+16,y+5,5,32,'#617652'); box(x+1,y+10,15,12,'#83935c'); box(x+21,y,15,12,'#60764e'); box(x+21,y+19,16,11,'#9aab70');
    } else { box(x,y,w,h,'#c99765'); box(x+3,y+4,w-6,4,'#e2b780'); box(x+21,y,9,h,'#e8c99b'); box(x+5,y+h-11,11,3,'#976a46'); }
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
  dialog.addEventListener('close',()=>{ cancelAnimationFrame(raf); raf=0; game.state='paused'; lastFocus?.focus({preventScroll:true}); });
  primary.addEventListener('click',action); pause.addEventListener('click',togglePause);
  dialog.querySelector('.arcade-jump').addEventListener('pointerdown',e=>{e.preventDefault();action();});
  dialog.querySelector('.arcade-jump').addEventListener('click',e=>{if(e.detail===0) action();});
  canvas.addEventListener('pointerdown',e=>{e.preventDefault();action();});
  dialog.addEventListener('keydown',e=>{
    if(e.code==='Escape') return;
    if(['Space','ArrowUp','KeyW','KeyP'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); if(!e.repeat) e.code==='KeyP'?togglePause():action(); }
  });
  function autoPause() { if(dialog.open && game.state==='running') { game.state='paused'; ui(); } }
  window.addEventListener('blur',autoPause); document.addEventListener('visibilitychange',()=>{if(document.hidden) autoPause();});
  function drawMonitor(painter, time) {
    const phase=reduced?0:time/1000;
    painter.save(); painter.transform(1,-.42,0,.85,548,354);
    painter.fillStyle='#c8d7bc'; painter.fillRect(0,0,104,85);
    painter.fillStyle='#fff0bd'; painter.beginPath(); painter.arc(78,21,10,0,Math.PI*2); painter.fill();
    painter.fillStyle='#9eaf8a'; painter.fillRect(0,49,104,16);
    painter.fillStyle='#b99263'; painter.fillRect(0,65,104,20);
    const hop=Math.max(0,Math.sin(phase*3))*17;
    painter.fillStyle='#eee2c2'; painter.fillRect(22,48-hop,6,12);
    painter.fillStyle='#554432'; painter.fillRect(22,43-hop,7,6);
    painter.fillStyle='#63754f'; painter.fillRect(22,60-hop,3,5); painter.fillRect(27,60-hop,3,5);
    painter.fillStyle='#a87a56'; painter.fillRect(104-(phase*27%130),54,8,11);
    painter.fillStyle='#344f3e'; painter.font='8px monospace'; painter.fillText('SUNSET RUN',9,13);
    painter.fillStyle='#fff7df'; painter.fillRect(39,73,27,9); painter.fillStyle='#45604b'; painter.font='7px monospace'; painter.fillText('PLAY',44,80);
    painter.restore();
  }
  window.studioArcade={open, drawMonitor, get isOpen(){return dialog.open;}};
})();
