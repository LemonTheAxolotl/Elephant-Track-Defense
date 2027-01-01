const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const sandbox={};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'ice-base-action.js'),'utf8'),sandbox);
const action=sandbox.IceBaseAction,actors=action.createActors(),original=[...actors];
const snow=()=>actors.filter(actor=>actor.type==='snowcap'&&actor.state!=='defeated');
const shield=actors.find(actor=>actor.type==='iceshield');
assert.equal(new Set(actors.map(actor=>actor.id)).size,4);
for(let i=0;i<actors.length;i++){
  const time=1.22+i*.35;
  action.advance(actors,'base-orb-breach',time);
  assert.equal(actors[i].entry,0);
  assert.equal(actors[i].x,.8375);
  assert.equal(actors[i].y,.34);
  action.advance(actors,'base-orb-breach',time+.2);
  assert.equal(actors[i].entry,1);
  assert(actors.slice(i+1).every(actor=>actor.entry===0),'Later orbs must still be behind the door.');
}
action.advance(actors,'base-orb-breach',3.4);
const staged=actors.map(actor=>({x:actor.x,y:actor.y}));
assert.equal(snow().length,3);
for(const phase of ['base-snowcap-freeze','base-shield-defense']){
  action.advance(actors,phase,5);
  assert.deepEqual(actors.map(actor=>({x:actor.x,y:actor.y})),staged,'Changing dialogue/shot must not move or respawn an orb.');
}
const states=[];
for(let frame=0;frame<=360;frame++){
  const t=frame/100;action.advance(actors,'base-fire-break',t);
  const state=action.shieldState(t);if(states.at(-1)!==state)states.push(state);
  assert.equal(snow().length,3,'Shield destruction must never clean up a Snowcap.');
  assert.equal(action.complete(actors,'base-fire-break',t),t>=action.SHIELD.defeatEnd);
  assert.equal(shield.state,'active','Melting a shield cannot kill its underlying orb.');
}
assert.deepEqual(states,['iceshieldIdle','fireIncoming','melting','unshielded']);
assert.equal(shield.shieldMelted,true);
action.advance(actors,'base-fire-immunity',4);
assert.equal(snow().length,3,'The failed freeze attempt must leave all three attackers visible.');
const counts=[3];
for(const [phase,target,count] of [['base-snowcap-defeat-one',actors[0],2],['base-snowcap-defeat-two',actors[1],1]]){
  for(let frame=0;frame<=250;frame++){
    const t=frame/100;action.advance(actors,phase,t);
    assert.equal(action.complete(actors,phase,t),t>=action.SNOW.defeatEnd);
    if(t<action.SNOW.impactAt)assert.equal(target.state,'active');
    else if(t<action.SNOW.deathAt)assert.equal(target.state,'burning','Gameplay burn starts at impact and kills on its first native burn tick.');
    else if(t<action.SNOW.orbRemovedAt)assert.equal(target.state,'dying','The native destruction animation must finish before removal.');
    else assert.equal(target.state,'defeated');
  }
  counts.push(snow().length);assert.equal(snow().length,count);
}
assert.deepEqual(counts,[3,2,1]);
assert.equal(action.complete(actors,'base-ghost-rescue',0),false);
action.advance(actors,'base-ghost-rescue',1.4);assert.equal(actors[2].state,'capturing');
action.advance(actors,'base-ghost-rescue',3);assert.equal(actors[2].state,'captured');
assert.equal(actors[3].state,'captured','The same surviving prismatic actor must enter the second cell.');
assert.equal(action.complete(actors,'base-ghost-rescue',3),true);
action.advance(actors,'base-heater-success',4);
assert.equal(actors[2].state,'captured');assert.equal(snow().length,1);
assert.equal(actors[3].state,'captured');assert.equal(actors[3].shieldMelted,true);
actors.forEach((actor,i)=>assert.equal(actor,original[i],'Every actor retains its object identity through all shots.'));
const replay=action.createActors();assert(replay.every(actor=>actor.state==='waiting'));assert.equal(replay.length,4);
assert.equal(action.fireCue('base-shield-defense',8),null);
assert.equal(action.fireCue('base-fire-break',.1).attack,0);
assert(action.fireCue('base-fire-break',.5).recoil>0,'The trunk must visibly ready before firing.');
console.log('Elephant Base action tests passed: autonomous attack, complete shield defeat, Snowcap counts 3 → 2 → 1 captured, stable IDs, replay.');
