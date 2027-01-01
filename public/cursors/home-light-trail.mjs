// Decorative Home trail only. The CSS cursor is the actual pointer.
// Low-DPI surface, dirty bounds, no per-segment shadows, no idle rendering.
const enabled = matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
const canvas = document.createElement('canvas');
canvas.id = 'cursor-light-trail';
canvas.setAttribute('aria-hidden', 'true');
const ctx = canvas.getContext('2d');
if (ctx) {
  document.body.append(canvas);
  const lifetime = 360, interval = 33, maxPoints = 13;
  let points = [], frame = 0, lastSample = -Infinity, lastDraw = -Infinity, dirty = null;

  function clear() {
    if (dirty) ctx.clearRect(dirty.x, dirty.y, dirty.w, dirty.h);
    dirty = null;
  }
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; points = []; lastSample = -Infinity; lastDraw = -Infinity;
    clear();
  }
  function resize() {
    reset();
    canvas.width = Math.max(1, innerWidth);
    canvas.height = Math.max(1, innerHeight);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  function draw(now) {
    frame = 0;
    if (!enabled.matches || document.hidden) { reset(); return; }
    if (now - lastDraw < interval) { frame = requestAnimationFrame(draw); return; }
    lastDraw = now;
    clear();
    points = points.filter(p => now - p.t < lifetime);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i];
      if (Math.hypot(b.x-a.x,b.y-a.y)>110) continue;
      const alpha = Math.max(0, 1-(now-a.t)/lifetime);
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y);
      ctx.strokeStyle = 'rgba(107,234,117,'+(alpha*.17)+')';
      ctx.lineWidth = 7*alpha+2; ctx.stroke();
      ctx.strokeStyle = 'rgba(79,221,106,'+(alpha*.48)+')';
      ctx.lineWidth = Math.max(.5,1.35*alpha); ctx.stroke();
      minX=Math.min(minX,a.x,b.x); maxX=Math.max(maxX,a.x,b.x);
      minY=Math.min(minY,a.y,b.y); maxY=Math.max(maxY,a.y,b.y);
    }
    if (minX !== Infinity) dirty={x:Math.floor(minX)-6,y:Math.floor(minY)-6,w:Math.ceil(maxX)-Math.floor(minX)+12,h:Math.ceil(maxY)-Math.floor(minY)+12};
    if (points.length>1) frame=requestAnimationFrame(draw);
  }
  function sample(x,y) {
    if (!enabled.matches || document.hidden || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const now=performance.now();
    if (now-lastSample<interval) return;
    lastSample=now;
    points=points.filter(p=>now-p.t<lifetime);
    points.push({x,y,t:now});
    if(points.length>maxPoints) points.shift();
    if(points.length>1 && !frame) frame=requestAnimationFrame(draw);
  }
  resize();
  addEventListener('resize',resize,{passive:true});
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')sample(e.clientX,e.clientY);},{passive:true});
  addEventListener('murmurgrove:home-trail-sample',e=>sample(e.detail?.x,e.detail?.y));
  addEventListener('blur',reset);
  document.addEventListener('visibilitychange',reset);
  enabled.addEventListener('change',reset);
}
