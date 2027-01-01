import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('home trail samples at a bounded rate, fades and stops; native head is independent', () => {
  let now=0, id=0, strokes=0, clears=0;
  const listeners=new Map(), callbacks=new Map();
  const media={matches:true,addEventListener:(type,fn)=>listeners.set('media:'+type,fn)};
  const ctx={clearRect(){clears++},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes++}};
  const canvas={setAttribute(){},getContext(){return ctx}};
  const document={hidden:false,body:{append(){}},createElement(){return canvas},
    addEventListener:(type,fn)=>listeners.set('document:'+type,fn)};
  vm.runInNewContext(readFileSync(new URL('../public/cursors/home-light-trail.mjs',import.meta.url),'utf8'),{
    document, matchMedia:()=>media, innerWidth:1280, innerHeight:800,performance:{now:()=>now},
    addEventListener:(type,fn)=>listeners.set(type,fn),
    requestAnimationFrame:fn=>{callbacks.set(++id,fn);return id},
    cancelAnimationFrame:key=>callbacks.delete(key)
  });
  assert.deepEqual([canvas.width,canvas.height],[1280,800]);
  const move=(x,y)=>listeners.get('pointermove')({pointerType:'mouse',clientX:x,clientY:y});
  const step=at=>{now=at;const batch=[...callbacks];callbacks.clear();for(const [,fn] of batch)fn(now)};
  move(10,10); assert.equal(callbacks.size,0);
  now=5; move(11,11); assert.equal(callbacks.size,0);
  now=34; move(30,30); assert.equal(callbacks.size,1);
  step(50); assert.equal(strokes,2); assert.equal(callbacks.size,1);
  for(let t=67;t<=500;t+=17)step(t);
  assert.ok(clears>0); assert.equal(callbacks.size,0);
  media.matches=false; listeners.get('media:change')();
  now=600;move(40,40);now=640;move(50,50);assert.equal(callbacks.size,0);
  media.matches=true;listeners.get('media:change')();
  now=700;listeners.get('murmurgrove:home-trail-sample')({detail:{x:50,y:50}});
  now=735;listeners.get('murmurgrove:home-trail-sample')({detail:{x:70,y:70}});
  assert.equal(callbacks.size,1);listeners.get('blur')();assert.equal(callbacks.size,0);
});

test('home and embedded viewer use the same native cursor, archive legacy remains', () => {
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
  const css=read('src/styles/global.css'), html=read('public/murmurgrove/organism/index.html'),
      home=read('src/pages/index.astro'), layout=read('src/layouts/Base.astro');
  assert.match(css,/html:has\(\.grove-home\)[\s\S]*home-luminous-v1\.png/);
  assert.match(html,/html\.embedded[\s\S]*home-luminous-v1\.png/);
  assert.match(layout,/!document\.querySelector\('\.grove-home'\)/);
  assert.match(home,/CustomEvent\('murmurgrove:home-trail-sample'/);
  assert.doesNotMatch(home,/new PointerEvent/);
  assert.match(html,/now - lastSample < 33/);
  assert.match(home,/murmurgrove:first-painted-frame/);
});
