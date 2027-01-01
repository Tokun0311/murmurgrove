import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const script=read('src/layouts/Base.astro').match(/<script>\s*(\/\/ Subtle luminous cursor path[\s\S]*?)<\/script>/)[1];

function setup() {
  let now=0, id=0;
  const frames = new Map(), timers=new Map(), handlers=new Map(), paints=[], clears=[];
  const media={matches:true,addEventListener(){}}, motion={matches:false,addEventListener(){}};
  const iframe={contentWindow:{},getBoundingClientRect:()=>({left:0,top:0,width:1280,height:800}),addEventListener(){}};
  const ctx={clearRect:(...args)=>clears.push(args),setTransform(){},beginPath(){},moveTo(){},lineTo(){},
    stroke(){paints.push(['stroke',this.strokeStyle,this.lineWidth,this.shadowColor,this.shadowBlur])},
    arc(x,y,r){paints.push(['arc',x,y,r])},fill(){},
    createRadialGradient(x,y,_,x2,y2,r){paints.push(['gradient',x,y,x2,y2,r]);return {addColorStop:(...a)=>paints.push(['stop',...a])}}};
  const canvas={setAttribute(){},getContext(){return ctx}};
  const doc={hidden:false,createElement:()=>canvas,body:{appendChild(){}},getElementById:()=>iframe,
    addEventListener:(k,v)=>handlers.set('doc:'+k,v)};
  const win={innerWidth:1280,innerHeight:800,devicePixelRatio:2,matchMedia:q=>q.includes('reduced')?motion:media,
    addEventListener:(k,v)=>handlers.set(k,v),setTimeout:(fn,delay)=>{timers.set(++id,{fn,delay});return id},
    clearTimeout:key=>timers.delete(key)};
  vm.runInNewContext(stripTypeScriptTypes(script),{window:win,document:doc,performance:{now:()=>now},
    requestAnimationFrame:fn=>{frames.set(++id,fn);return id},cancelAnimationFrame:key=>frames.delete(key)});
  const step=t=>{now=t; const batch=[...frames];frames.clear();for(const [,fn] of batch)fn(t)};
  const move=(t,x,y)=>{now=t;handlers.get('pointermove')({clientX:x,clientY:y})};
  const bridge=(t,x,y)=>{now=t;win.murmurgroveCursorSample(iframe.contentWindow,x,y)};
  return {step,move,bridge,frames,timers,handlers,paints,clears,canvas};
}
test('same green light recipe and full resolution, including iframe samples',()=>{
  const s=setup();
  assert.deepEqual([s.canvas.width,s.canvas.height],[2560,1600]);
  s.move(20,100,100);s.bridge(40,120,120);s.step(50);
  const alpha=1-10/580;
  assert.deepEqual(s.paints[0],['stroke','rgba(107,234,117,'+(alpha*.18).toFixed(3)+')',9*alpha+2,'#70ee88',12]);
  assert.deepEqual(s.paints[1],['stroke','rgba(79,221,106,'+(alpha*.58).toFixed(3)+')',Math.max(.5,1.35*alpha),'#70ee88',5]);
  assert.deepEqual(s.paints[2],['gradient',120,120,120,120,13]);
  assert.deepEqual(s.paints.slice(3,6),[['stop',0,'rgba(47,189,87,0.650)'],['stop',.27,'rgba(93,239,125,0.380)'],['stop',1,'rgba(93,239,125,0)']]);
  s.step(70);
  assert.ok(s.clears[0][2] < 1280 && s.clears[0][3]<800);
  s.step(650);
  assert.equal(s.frames.size,0);assert.equal(s.timers.size,1);
  const pending=[...s.timers.values()][0];assert.equal(pending.delay,990);
  pending.fn();s.step(1840);assert.ok(s.frames.size>0);
  s.step(2500);assert.equal(s.frames.size,0);
  s.handlers.get('blur')();assert.equal(s.frames.size,0);
});
test('shared original cursor and unmodified visual parameters apply on home and inner pages',()=>{
  const css=read('src/styles/global.css'),html=read('public/murmurgrove/organism/index.html'),homepage=read('src/pages/index.astro');
  assert.match(css,/html, body, body \* \{ cursor:none !important; \}/);
  assert.match(html,/html\.embedded,html\.embedded body,html\.embedded body \*\{cursor:none!important\}/);
  assert.doesNotMatch(css+html+homepage,/home-luminous-v1|home-light-trail\.mjs/);
  assert.match(script,/lifetime = 580/);assert.match(script,/now - lastMove >= 12/);assert.match(script,/points.length > 48/);
  assert.match(html,/host\.murmurgroveCursorSample\(window,e\.clientX,e\.clientY\)/);
  assert.doesNotMatch(homepage,/new PointerEvent/);
  assert.match(homepage,/murmurgrove:first-painted-frame/);
});
