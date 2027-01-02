// Version 1.0.26: the car goes forwards and backwards in every race, by touch, by keys and with easy driving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { garage } from './thunder-shift-page.mjs';

const read = async (run, code) => JSON.parse(await run(`JSON.stringify(${code})`));
const setup = `tick=()=>{};globalThis.hold=(...ids)=>{touches.clear();ids.forEach((id,i)=>touches.set(i+1,{id,x:0,y:0,dist:0}))};globalThis.go=(ids,T)=>{hold(...ids);for(let i=0;i<T*60&&state==='race';i++){update(1/60);time+=1/60}};globalThis.names=()=>{drawHUD();return hits.map(h=>h.id)};
  globalThis.begin_=(route,mode,helper)=>{Object.assign(cfg,{autoGfx:false,quality:0,traffic:false,mode,route,sky:0,helper,auto:false,pedal:true,laps:1});build();launch();countTime=0;state='race';usingKeys=false}`;

test('by touch: brake, backwards, stand, forwards again', async t => {
  const { run, errors } = await garage(t, { width: 844, height: 390 });
  const r = await read(run, `(()=>{${setup};begin_(0,0,0);rivals=[];go(['gas'],3);go([],.1);const fast=me.speed,a=names();go(['drift'],3);const s=me.s;go(['drift'],2);const back=s-me.s,b=names(),rv=me.rv;
    paintWorld();go([],3);const at=me.s,c=names();go([],2);const still=abs(me.s-at);go(['gas'],3);go([],.1);return {fast,a,back,b,rv,c,still,on:me.s-at,left:me.rv,d:names()}})()`);
  assert.ok(r.fast > 20 && !r.a.includes('gas') && r.a.includes('power'), JSON.stringify(r)); assert.ok(r.back > 10 && r.rv > 8 && r.rv <= 13, JSON.stringify(r));
  for (const l of [r.b, r.c]) assert.ok(l.includes('gas') && l.includes('drift'), 'Forward is offered ' + l);
  assert.ok(r.still < .1, 'it stays where it was left'); assert.ok(r.on > 20 && r.left === 0); assert.ok(!r.d.includes('gas')); assert.deepEqual(errors, []);
});

test('by keys S then W, with easy driving too, on every circuit and in a police run', { timeout: 90000 }, async t => {
  const { run, errors } = await garage(t);
  const r = await read(run, `(()=>{${setup};const o=[];for(const [route,mode,helper] of [[0,0,0],[1,0,1],[2,2,2],[3,3,0],[1,1,0]]){begin_(route,mode,helper);if(mode===0||mode===3)rivals=[];me.s=300;const k=(c,T)=>{keys.clear();if(c)keys.add(c);for(let i=0;i<T*60&&state==='race';i++){update(1/60);time+=1/60}};k('KeyW',2);k('KeyS',5);const s=me.s;k('KeyS',2);const b=s-me.s;const q=me.s;k('KeyW',3);keys.clear();o.push([b,me.s-q,abs(me.x)<9,state])}return o})()`);
  for (const q of r) { assert.ok(q[0] > 15, 'back ' + JSON.stringify(r)); assert.ok(q[1] > 15, 'on ' + JSON.stringify(r)); assert.ok(q[2] && q[3] === 'race'); } assert.deepEqual(errors, []);
});

test('backwards: a rival behind stops the car, the line cannot be counted twice, and the wall holds', async t => {
  const { run, errors } = await garage(t);
  const r = await read(run, `(()=>{${setup};begin_(0,0,0);cfg.laps=3;distanceGoal=length*3;const o=rivals[0];rivals=[o];const real=aiMove;aiMove=()=>{};me.s=200;me.speed=0;o.s=190;o.x=me.x;o.speed=0;go(['drift'],4);const gap=me.s-o.s;rivals=[];
    me.s=length-5;me.lap=1;me.speed=20;me.rv=0;go(['gas'],1);const one=me.lap;go(['drift'],8);const before=me.s<length,again=me.lap;go(['gas'],5);const two=[me.lap,lapHistory.length,me.s>length];
    me.s=400;me.speed=0;go(['drift','right'],6);const wall=abs(me.x);me.s=3;me.speed=0;go(['drift'],8);paintWorld();drawHUD();aiMove=real;return {gap,one,before,again,two,wall,s:me.s,lap:me.lap,state}})()`);
  assert.ok(r.gap > 4.5 && r.gap < 11, JSON.stringify(r)); assert.deepEqual([r.one, r.before, r.again, r.two], [2, true, 2, [2, 1, true]], JSON.stringify(r)); assert.ok(r.wall < 9.5 && r.s < -20 && r.state === 'race', JSON.stringify(r)); assert.deepEqual(errors, []);
});
