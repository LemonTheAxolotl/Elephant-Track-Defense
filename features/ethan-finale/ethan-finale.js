(function(root){
  'use strict';
  const map=root.GameContent.activeMap;
  if(map.id!=='frozen_expanse')return;
  const finaleDefinition=root.GameContent.waves.finales.find(item=>item.id===root.GameContent.wavesByNumber[map.totalWaves].finaleId);
  const bossDefinition=root.GameContent.indexes.orbs[finaleDefinition.bossId];
  const rampage=bossDefinition.rampage;
  const introDuration=27.6,trackCut=21.6;
  const stage=document.querySelector('#ethanStage'),art=document.querySelector('#ethanSceneArt');
  const speech=document.querySelector('#ethanDialogue'),reveal=document.querySelector('#ethanReveal');
  const hudName=finaleUI.bossHud.querySelector('strong'),hudStatus=finaleUI.bossHud.querySelector('small');
  const reward=OrbProgression.TIERS[10].currencyReward;
  const isEthan=orb=>orb?.bossTypeId===bossDefinition.id;
  const inFinale=()=>state.finale?.kind==='ethan';
  const entrance=()=>{
    // Share the reveal position with the fight to avoid jumping on handoff.
    const [start,next]=path;
    return {x:start.x+(next.x-start.x)*.65,y:start.y+(next.y-start.y)*.65,seg:0};
  };
  let frameTime=-1,shieldArt=null,observer=null,assistant=null;
  const ringsTimeScale=.35;
  function sprite(orb,time){
    return root.captureCutsceneGameplaySprite?.(drawBall,orb,122,3,0,time);
  }
  function drawIntro(){
    if(!inFinale()||state.finale.phase!=='cutscene'||!art||!stage)return;
    const width=stage.clientWidth,height=stage.clientHeight;
    if(!width||!height)return;
    const time=state.finale.cutsceneTime;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const pixelsWide=Math.round(width*dpr),pixelsHigh=Math.round(height*dpr);
    if(frameTime===time&&art.width===pixelsWide&&art.height===pixelsHigh)return;
    frameTime=time;
    if(art.width!==pixelsWide)art.width=pixelsWide;
    if(art.height!==pixelsHigh)art.height=pixelsHigh;
    const out=art.getContext('2d');
    out.setTransform(dpr,0,0,dpr,0,0);
    out.clearRect(0,0,width,height);
    // Keep the whole shot below the controls, including portrait orientation.
    const outdoors=time>=trackCut,quiet=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const cue=(a,b)=>root.CutscenePresentation.ease((time-a)/(b-a));
    const push=quiet||outdoors?0:cue(2.6,5.5)*.28+cue(8.5,11)*.36-cue(14.5,16.2)*.64;
    const scale=Math.min(width/900,Math.max(1,height-65)/500)*(1+push);
    const impact=quiet||outdoors?0:Math.max(0,1-Math.abs(time-16.22)*4)+Math.max(0,1-Math.abs(time-18.65)*4);
    const x=(width-900*scale)/2+push*18+impact*3*Math.sin(time*56);
    const y=(height-500*scale)/2+12-push*45;
    stage.dataset.outdoors=String(outdoors);
    out.save();out.translate(x,y);out.scale(scale,scale);
    let line='',anchor;
    if(outdoors){
      root.EthanArtwork.track(out,time,path,entrance());
    }else{
      const scientist=sprite({tier:8,cinematicRings:true,roll:0,hp:100,maxHp:100},time/FINALE_BASE_RATE*ringsTimeScale+Math.PI/4/1.8);
      if(!shieldArt&&time>=7.35&&root.drawCutsceneIceShield){
        shieldArt=root.captureCutsceneGameplaySprite?.(root.drawCutsceneIceShield,{iceShieldHits:3,iceShieldMaxHits:3},122,2);
      }
      assistant??=sprite({tier:7,roll:0,hp:100,maxHp:100},0);
      observer??=sprite({tier:6,roll:0,hp:100,maxHp:100},0);
      anchor=root.EthanArtwork.lab(out,time,scientist,shieldArt,assistant,observer,quiet);
      if(time>=.52&&time<2.8)line='We only made one. Start with the shield.';
      if(time>=11.55&&time<14.85)line='Cut it off. It’s still growing.';
    }
    out.restore();
    if(speech){
      if(speech.textContent!==line)speech.textContent=line;
      speech.classList.toggle('hidden',!line);
      if(anchor&&line){
        speech.dataset.speakerId='ethan-lead-scientist';
        const center=x+anchor.x*scale,half=speech.offsetWidth/2;
        const left=Math.max(half+12,Math.min(center,width-half-12));
        speech.style.setProperty('--tail',(center-left+half)+'px');
        speech.style.left=left+'px';speech.style.top=(y+anchor.y*scale-6)+'px';
      }
    }
    if(reveal){reveal.classList.toggle('hidden',time<24);reveal.style.opacity=String(cue(24,24.7))}
    art.style.opacity=String(1-.83*(cue(21.14,21.6)-cue(21.6,22.04)));
  }
  function closeIntro(){
    finaleUI.modal?.classList.add('hidden');
    finaleUI.modal?.removeAttribute?.('aria-label');
    finaleUI.modal?.setAttribute?.('aria-labelledby','finaleCutsceneTitle');
    finaleUI.scene?.classList.remove('ethan-scene');
    finaleUI.scene?.removeAttribute?.('data-cutscene-paused');
    stage?.classList.add('hidden');
    setFinaleCutsceneMenuOpen(false);
    finaleCutscenePaused=false;
    updateFinaleCutscenePauseUI();
    setFinaleCutscenePlaybackSpeed(1);
    frameTime=-1;
    shieldArt=null;observer=null;assistant=null;
  }
  function showIntro(replayOnly=false,time=0){
    state.finale={kind:'ethan',phase:'cutscene',cutsceneTime:Math.min(introDuration,Math.max(0,Number(time)||0)),replayOnly};
    state.paused=true;
    finaleCutscenePaused=false;
    updateFinaleCutscenePauseUI();
    setFinaleCutscenePlaybackSpeed(1);
    setFinaleCutsceneMenuOpen(false);
    finaleUI.scene?.classList.remove('dialogue','fusion','reveal');
    finaleUI.scene?.classList.add('ethan-scene');
    finaleUI.modal?.removeAttribute?.('aria-labelledby');
    finaleUI.modal?.setAttribute?.('aria-label','The Failed Trial');
    stage?.classList.remove('hidden');
    finaleUI.modal?.classList.remove('hidden');
    finaleUI.pause?.focus?.({preventScroll:true});
    drawIntro();
    if(!replayOnly)root.saveActiveMapRun?.();
  }
  function begin(){
    if(state.finale?.phase!=='idle'||!state.difficultyLocked)return false;
    settlePendingWaveRewards();
    settlePendingCollections();
    cancelPlacement();
    state.autoCountdown=null;
    showIntro();
    return true;
  }
  function spawn(){
    const maxHp=Math.round(bossDefinition.maxHp*difficultyRule().hpMultiplier);
    state.finale={kind:'ethan',phase:'encounter'};
    state.waveJobs.push({
      wave:map.totalWaves+1,total:1,spawned:1,resolved:0,destroyed:0,
      spawnSequence:[],rewarded:true,completionRewardIssued:true
    });
    const boss={
      ...entrance(),hp:maxHp,maxHp,id:gameRandom(),tier:10,bossTypeId:bossDefinition.id,isBoss:true,
      bossEndpointDamage:bossDefinition.endpointDamage,ghost:false,special:false,reward,roll:0,hit:0,
      targetable:true,state:'active',wave:map.totalWaves+1,difficultyApplied:true,rampageElapsed:null
    };
    state.balls.push(boss);
    state.paused=!!state.manualPaused;
    setCameraX(Math.max(0,boss.x-viewportWorldWidth()*.42));
    setCameraY(Math.max(0,boss.y-viewportWorldHeight()*.45));
    state.shake=0;
    recordOrbEncounter(boss);
    updateBossHealthHud();
    updateUI();
    root.saveActiveMapRun?.();
    return boss;
  }
  const showBase=showFinaleCutscene;
  showFinaleCutscene=function(replayOnly,time){
    if(replayOnly)return showIntro(true,time);
    return showBase(replayOnly,time);
  };
  const endBase=endFinaleCutscene;
  endFinaleCutscene=function(){
    if(!inFinale())return endBase();
    if(state.finale.phase!=='cutscene')return;
    const replay=state.finale.replayOnly;
    closeIntro();
    if(replay){state.finale={kind:'ethan',phase:'complete'};state.paused=!!state.manualPaused}
    else spawn();
  };
  const updateCutsceneBase=updateFinaleCutscene;
  updateFinaleCutscene=function(dt){
    if(!inFinale())return updateCutsceneBase(dt);
    if(state.finale.phase!=='cutscene'||finaleCutscenePaused)return;
    state.finale.cutsceneTime+=Math.max(0,dt)*FINALE_BASE_RATE*finaleCutscenePlaybackSpeed;
    if(state.finale.cutsceneTime>=introDuration)endFinaleCutscene();
    else drawIntro();
  };
  window.addEventListener('resize',drawIntro);
  if(typeof ResizeObserver==='function'&&stage)new ResizeObserver(drawIntro).observe(stage);

  function encounterBoss(){return state.balls.find(isEthan)}
  const updateBase=update;
  update=function(dt){
    const boss=inFinale()&&state.finale.phase==='encounter'&&!state.paused&&state.status==='playing'&&encounterBoss();
    const prior=boss?.rampageElapsed;
    if(boss&&prior===null&&boss.hp<=boss.maxHp*rampage.hpFraction)boss.rampageElapsed=0;
    const result=updateBase(dt);
    if(boss&&Number.isFinite(boss.rampageElapsed)&&boss.targetable){
      const total=rampage.windupSeconds+rampage.burstSeconds;
      boss.rampageElapsed=Math.min(total,boss.rampageElapsed+Math.max(0,dt));
    }
    if(boss&&boss.targetable)updateBossHealthHud();
    return result;
  };
  function rampageStage(boss){
    const elapsed=boss.rampageElapsed;
    if(elapsed===null||elapsed===undefined)return 'idle';
    if(elapsed<rampage.windupSeconds)return 'windup';
    if(elapsed<rampage.windupSeconds+rampage.burstSeconds)return 'burst';
    return 'spent';
  }
  const movementBase=orbMovementSpeed;
  orbMovementSpeed=function(orb){
    const speed=movementBase(orb);
    if(!isEthan(orb))return speed;
    const phase=rampageStage(orb);
    if(phase==='windup')return 0;
    const ethanSpeed=speed*bossDefinition.baseSpeed/CONFIG.BALL_SPEED;
    return phase==='burst'?ethanSpeed*rampage.speedMultiplier:ethanSpeed;
  };
  const damageBase=damageAgainst;
  damageAgainst=function(tower,orb){
    const damage=damageBase(tower,orb);
    return isEthan(orb)&&['flame','flame_burn'].includes(tower.towerType)?damage*bossDefinition.fireDamageMultiplier:damage;
  };
  const hudBase=updateBossHealthHud;
  updateBossHealthHud=function(){
    if(!inFinale()||state.finale.phase!=='encounter')return hudBase();
    const boss=encounterBoss();
    finaleUI.bossHud?.classList.toggle('hidden',!boss||state.status!=='playing');
    if(!boss)return;
    hudName.textContent=bossDefinition.name;
    const phase=rampageStage(boss);
    const status=phase==='windup'?'RAMPAGE INCOMING':phase==='burst'?'RAMPAGE':'FINAL ENCOUNTER';
    if(hudStatus.textContent!==status)hudStatus.textContent=status;
    finaleUI.bossText.textContent=`${Math.ceil(Math.max(0,boss.hp)).toLocaleString()} / ${boss.maxHp.toLocaleString()} HP`;
    finaleUI.bossFill.style.width=`${Math.max(0,100*boss.hp/boss.maxHp)}%`;
  };
  const drawBase=drawBall;
  drawBall=function(orb){
    if(!isEthan(orb))return drawBase(orb);
    const phase=rampageStage(orb),time=state.gameTime;
    const jaw=phase==='windup'?Math.min(1,.35+orb.rampageElapsed/rampage.windupSeconds):phase==='burst'?.85:.16+Math.sin(time*3)*.06;
    root.EthanArtwork.paint(ctx,orb.x,orb.y,{scale:1.07,jaw,time});
  };
  const resolveBase=resolveBall;
  resolveBall=function(orb,destroyed){
    const resolved=orb.waveResolved;
    const result=resolveBase(orb,destroyed);
    if(isEthan(orb)&&!resolved&&inFinale()&&state.finale.phase==='encounter'){
      if(!destroyed){finish('lost');return result}
      state.finale.phase='complete';
      settlePendingCollections();
      finish('won');
      ui.banner.querySelector('p').textContent='Wave 50 cleared and Ethan C. defeated.';
      finaleUI.replay?.classList.remove('hidden');
    }
    return result;
  };
  const finishBase=finish;
  finish=function(kind){
    if(inFinale())closeIntro();
    if(kind==='won'&&inFinale()&&state.finale.phase!=='complete')state.finale={phase:'idle'};
    if(inFinale()||kind==='won')finaleUI.bossHud?.classList.add('hidden');
    return finishBase(kind);
  };
  const resetBase=resetFinalEncounterState;
  resetFinalEncounterState=function(){
    if(inFinale())closeIntro();
    return resetBase();
  };
  const debugBase=debugSetWave;
  debugSetWave=function(number){
    if(inFinale()){resetFinalEncounterState();state.paused=!!state.manualPaused}
    return debugBase(number);
  };
  const snapshotBase=finaleOrbSnapshot;
  finaleOrbSnapshot=function(orb){
    const saved=snapshotBase(orb);
    if(isEthan(orb))Object.assign(saved,{
      rampageElapsed:orb.rampageElapsed,encyclopediaEncountered:orb.encyclopediaEncountered,
      frostSlowLife:orb.frostSlowLife,frostSlowStacks:orb.frostSlowStacks,
      ethanBurns:orb.flameBurns?.map(({towerId,remaining,tickAccumulator,ticks})=>({towerId,remaining,tickAccumulator,ticks}))
    });
    return saved;
  };
  function snapshot(){
    if(!inFinale()||state.finale.replayOnly)return null;
    const {phase,cutsceneTime}=state.finale;
    if(phase==='cutscene'||phase==='encounter')return {phase,cutsceneTime,manualPaused:!!state.manualPaused};
    return null;
  }
  function restore(saved){
    state.manualPaused=!!saved.manualPaused;
    if(saved.phase==='cutscene'){showIntro(false,saved.cutsceneTime);return}
    const boss=encounterBoss();
    if(saved.phase!=='encounter'||!boss){state.paused=state.manualPaused;return}
    state.finale={kind:'ethan',phase:'encounter'};
    boss.flameBurns=(boss.ethanBurns||[]).map(burn=>({...burn,source:state.towers.find(tower=>tower.towerId===burn.towerId)})).filter(burn=>burn.source);
    delete boss.ethanBurns;
    state.paused=state.manualPaused;
    if(state.manualPaused){
      ui.pauseGame.textContent='RESUME';ui.pausedLabel.classList.remove('hidden');
    }
    updateBossHealthHud();
    updateUI();
  }
  const entriesBase=encyclopediaEntries;
  encyclopediaEntries=function(){
    return entriesBase().concat({
      id:bossDefinition.id,category:'boss',tier:null,name:bossDefinition.name,
      description:'A single experimental orb transformed by an overgrowing Ice Shield.',
      introductionWave:'After Wave 50',baseHP:`${bossDefinition.maxHp.toLocaleString()} HP`,
      scaling:'Scales with difficulty',reward,endpointDamage:bossDefinition.endpointDamage,
      baseSpeed:bossDefinition.baseSpeed,speedScaling:'Damaged-orb acceleration',
      abilities:'Braces and rampages once at half health. Takes 5% more Flame Elephant damage.'
    });
  };
  function portrait(preview){
    if(!preview)return;
    const image=document.createElement('canvas');
    image.className='ethan-portrait';image.width=136;image.height=136;
    const out=image.getContext('2d');
    if(!out)return;
    root.EthanArtwork.paint(out,68,66);
    preview.appendChild(image);
  }
  const renderDictionaryBase=renderEncyclopedia;
  renderEncyclopedia=function(){
    renderDictionaryBase();
    portrait(ui.encyclopediaGrid.querySelector(`[data-entry-id="${bossDefinition.id}"]:not(.locked) .orb-preview`));
  };
  const showDetailBase=showEncyclopediaDetail;
  showEncyclopediaDetail=function(id){
    showDetailBase(id);
    if(id===bossDefinition.id&&encyclopediaState(encyclopediaRecord(id))==='discovered')portrait(ui.encyclopediaDetail.querySelector('.orb-preview'));
  };
  root.EthanFinale={begin,snapshot};
  if(state.pendingEthanFinale){
    const saved=state.pendingEthanFinale;
    delete state.pendingEthanFinale;
    restore(saved);
  }
})(globalThis);
