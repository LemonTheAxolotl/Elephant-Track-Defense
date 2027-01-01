// Cutscene-only actors and action clock. No gameplay targets, damage, or rewards.
(function(root){
  'use strict';
  const deathDuration=root.GameContent?.config?.DESTRUCTION_CRACK_DURATION??.36;
  const burnInterval=root.GameContent?.indexes?.towers?.flame_elephant?.baseStats?.burnTickInterval??1;
  const SHIELD=Object.freeze({fireAt:.8,flight:.34,impactAt:1.14,shieldGoneAt:1.14,defeatEnd:2.04});
  const SNOW=Object.freeze({fireAt:.65,flight:.34,impactAt:.99,deathAt:.99+burnInterval,orbRemovedAt:.99+burnInterval+deathDuration,defeatEnd:.99+burnInterval+Math.max(.5,deathDuration)});
  function createActors(){return[
    {id:'base-snowcap-one',type:'snowcap',tier:9,x:.72,y:.52,scale:.68,state:'waiting'},
    {id:'base-snowcap-two',type:'snowcap',tier:9,x:.79,y:.45,scale:.68,state:'waiting'},
    {id:'base-snowcap-survivor',type:'snowcap',tier:9,x:.83,y:.61,scale:.68,state:'waiting'},
    {id:'base-iceshield',type:'iceshield',tier:10,x:.91,y:.64,scale:.82,state:'waiting'}
  ]}
  function shieldState(t){return t<SHIELD.fireAt?'iceshieldIdle':t<SHIELD.impactAt?'fireIncoming':t<SHIELD.defeatEnd?'melting':'unshielded'}
  function fireCue(phase,t){
    const targetId=phase==='base-fire-break'?'base-iceshield':phase==='base-snowcap-defeat-one'?'base-snowcap-one':phase==='base-snowcap-defeat-two'?'base-snowcap-two':null;
    if(!targetId)return null;
    const timing=phase==='base-fire-break'?SHIELD:SNOW;
    const ready=Math.max(0,Math.min(1,(t-.3)/(timing.fireAt-.3)));
    const attacking=t>=.3&&t<timing.impactAt+.2;
    return{targetId,...timing,turn:Math.min(1,t/.3),ready,recoil:attacking?.9*ready:0,attack:attacking?1:0};
  }
  function advance(actors,phase,t){
    const get=id=>actors.find(actor=>actor.id===id);
    if(phase==='base-orb-breach'){
      const ends=[[.72,.52],[.79,.45],[.83,.61],[.91,.64]];
      actors.forEach((actor,i)=>{
        const u=Math.max(0,Math.min(1,(t-1.22-i*.35)/.99)),p=u*u*(3-2*u);
        actor.entry=Math.min(1,u*6);
        actor.x=.8375+(ends[i][0]-.8375)*p;
        actor.y=.34+(ends[i][1]-.34)*p;
        actor.state='active';
      });
    }
    if(phase==='base-fire-break'){const actor=get('base-iceshield');actor.state='active';if(t>=SHIELD.impactAt)actor.shieldMelted=true}
    const cue=fireCue(phase,t);
    if(cue&&phase!=='base-fire-break')get(cue.targetId).state=t>=cue.orbRemovedAt?'defeated':t>=cue.deathAt?'dying':t>=cue.impactAt?'burning':'active';
    if(phase==='base-ghost-rescue'){
      // Capture cannot consume, reset, or hide either defeated actor.
      for(const survivor of [get('base-snowcap-survivor'),get('base-iceshield')])survivor.state=t>=3?'captured':t>=1.2?'capturing':'active';
    }
    return actors;
  }
  function complete(actors,phase,t){
    const cue=fireCue(phase,t);
    if(cue)return t>=cue.defeatEnd&&(phase==='base-fire-break'?!!actors.find(a=>a.id===cue.targetId)?.shieldMelted:actors.find(a=>a.id===cue.targetId)?.state==='defeated');
    if(phase==='base-ghost-rescue')return actors.slice(0,2).every(a=>a.state==='defeated')&&actors.slice(2).every(a=>a.state==='captured');
    return true;
  }
  root.IceBaseAction=Object.freeze({SHIELD,SNOW,createActors,shieldState,fireCue,advance,complete});
})(globalThis);
