(function(root){
  'use strict';
  const MAP_ID='frozen_expanse',VIEW_KEY='elephant-track-ice-opening-viewed-v1';
  const ICE_OPENING_SCENES=Object.freeze([
    {id:'arrival',duration:4.5},
    {id:'lab-reveal',duration:3.4,dialogue:'Elephants are stronger. We need a solution.',followupDialogue:'Begin testing the cold-serum.'},
    {id:'failed-one',duration:4.1,dialogue:'First sample was a failure. We need to try again.'},
    {id:'failed-two',duration:3.7,dialogue:'Another failure.'},
    {id:'failed-three',duration:4.2,dialogue:'The reaction is not constant, only more testing will give us a clear answer.'},
    {id:'shield-create',duration:4.3,dialogue:'Perfect. Shield of living ice.'},
    {id:'snow-create',duration:4.3,dialogue:'And this one freezes them in place.'},
    {id:'freeze-intro',duration:3.1,dialogue:"Now let's see what the elephants can do against them."},
    {id:'freeze-test',duration:4.2,dialogue:'Frozen. Exactly as we wanted.'},
    {id:'freeze-result',duration:3.1},
    {id:'shield-hit-one',duration:2.7},
    {id:'shield-hit-two',duration:3.4,dialogue:'The shield can be broken... but it will slow them.'},
    {id:'formula-refinement',duration:3.5,dialogue:'The first results were unstable. The formula needs to be precise.'},
    {id:'refinement-batch-one-prep',duration:2.2,dialogue:'A refined dose. Test the new samples.'},
    {id:'refinement-one-a',duration:3.7,dialogue:'Still unstable.'},
    {id:'refinement-one-b',duration:3.5},
    {id:'refinement-one-c',duration:3.5},
    {id:'refinement-transition',duration:2.4},
    {id:'refinement-batch-two-prep',duration:2.2},
    {id:'refinement-two-a',duration:3.5},
    {id:'refinement-two-b',duration:3.7,dialogue:'Some are responding. The serum is getting closer.'},
    {id:'refinement-two-c',duration:3.5},
    {id:'final-refinement',duration:3.4,dialogue:'One final refinement.'},
    {id:'refinement-final-prep',duration:2.2},
    {id:'refinement-final-a',duration:3.5},
    {id:'refinement-final-b',duration:3.5},
    {id:'refinement-final-c',duration:4.2,dialogue:'Stable results. The solution works.'},
    {id:'fade-to-elephant-base',duration:1.35},
    {id:'base-team-entry',duration:4.1,dialogue:'Bring the test subject over.'},
    {id:'base-serum-injection',duration:4.2,dialogue:'One dose. Watch closely.'},
    {id:'base-fire-result',duration:2.5,dialogue:'Good. The change held.'},
    {id:'base-north-motion',duration:2.8,dialogue:'Something just forced the door.'},
    {id:'base-orb-breach',duration:3.4},
    {id:'base-snowcap-freeze',duration:3.7,dialogue:'Get back. That cold is spreading.'},
    {id:'base-shield-defense',duration:3.3,dialogue:'Water won’t get through that shell.'},
    {id:'base-fire-break',duration:3.6,dialogue:'That did it. The shield is gone.'},
    {id:'base-fire-immunity',duration:3.6,dialogue:'It didn’t freeze the fire unit.'},
    {id:'base-snowcap-defeat-one',duration:2.5},
    {id:'base-snowcap-defeat-two',duration:2.5},
    {id:'base-ghost-rescue',duration:3.8,dialogue:'I’ve got the survivors. Secure them both.'},
    {id:'base-heater-one',duration:2.6,dialogue:'The heater failed.'},
    {id:'base-heater-two',duration:2.3,dialogue:'Reset it.'},
    {id:'base-heater-three',duration:2.6,dialogue:'Again.'},
    {id:'base-heater-success',duration:4,dialogue:'There. Don’t let it stop.'},
    {id:'fade',duration:1.5}
  ]);
  root.ICE_OPENING_SCENES=ICE_OPENING_SCENES;
  const modal=document.querySelector('#iceOpeningCutscene'),scene=document.querySelector('#iceOpeningScene'),speech=document.querySelector('.ice-scientist-speech'),characterCanvas=document.querySelector('#iceOpeningCharacters'),injectionCanvas=document.querySelector('#iceOpeningInjection'),skip=document.querySelector('#skipIceOpeningCutscene'),pauseButton=document.querySelector('#pauseIceOpeningCutscene'),cutsceneMenu=document.querySelector('#iceCutsceneControls'),cutsceneMenuToggle=document.querySelector('#iceCutsceneMenuToggle'),cutsceneMenuPanel=document.querySelector('#iceCutsceneMenu'),cutsceneSpeedButtons=[...(document.querySelectorAll?.('[data-cutscene-speed]')||[])],mapSelectionModal=document.querySelector('#mapSelectionModal'),difficultyModal=document.querySelector('#difficultyModal'),replayNotice=document.querySelector('#iceOpeningReplayNotice');
  const backgroundCanvas=document.querySelector('#iceOpeningBackground');
  let characterFrameCanvas=null,injectionFrameCanvas=null,backgroundFrameCanvas=null;
  function prepareFrame(frame,rect,ratio){
    const w=Math.max(1,Math.round(rect.width*ratio)),h=Math.max(1,Math.round(rect.height*ratio));if(frame.width!==w)frame.width=w;if(frame.height!==h)frame.height=h;
    const output=frame.getContext('2d');if(!output)throw new Error('Cutscene canvas context is unavailable');
    output.setTransform(ratio,0,0,ratio,0,0);output.clearRect(0,0,rect.width,rect.height);return output;
  }
  function commitFrame(target,frame){
    if(!target||!frame)return;
    if(target.width!==frame.width)target.width=frame.width;if(target.height!==frame.height)target.height=frame.height;
    const output=target.getContext('2d');output.save();output.setTransform(1,0,0,1,0,0);
    output.globalAlpha=1;output.filter='none';output.clearRect(0,0,target.width,target.height);output.drawImage(frame,0,0);output.restore();
  }
  function clearOwnedCanvases(){
    for(const target of [backgroundCanvas,characterCanvas,injectionCanvas])if(target?.getContext){const output=target.getContext('2d');output?.save();output?.setTransform(1,0,0,1,0,0);output?.clearRect(0,0,target.width,target.height);output?.restore()}
    if(scene)delete scene.dataset.renderPending;
  }
  // Render the scientist at close-up resolution so its gameplay art stays crisp.
  const PLATINUM_CUTSCENE_SCALE=5.6848;
  // Feed drawTierEffects 0.35× cinematic time for a roughly 10-second ring turn.
  const SCIENTIST_RING_TIME_SCALE=.35;
  const INJECTION_COMPLETE_AT=2.15;
  // Delay the first line until the exterior has cleared and the speaker is visible.
  const DIALOGUE_CUES=Object.freeze({'lab-reveal':1.05,'failed-one':4.1,'failed-two':4.1,'failed-three':4.2,'shield-create':2.85,'snow-create':2.85,'formula-refinement':1.2,'refinement-batch-one-prep':1.15,'refinement-one-a':3.55,'refinement-two-b':2.8,'final-refinement':1.1,'refinement-final-c':3,'freeze-intro':.25,'freeze-test':1.28,'shield-hit-two':3,'base-team-entry':1.6,'base-serum-injection':.7,'base-fire-result':.8,'base-north-motion':1.1,'base-snowcap-freeze':.12,'base-shield-defense':1.75,'base-fire-break':3.55,'base-fire-immunity':2.1,'base-ghost-rescue':1.9,'base-heater-one':1.15,'base-heater-two':.45,'base-heater-three':.25,'base-heater-success':1.45});
  // Match gameplay effect timing while giving the results longer holds.
  const OUTDOOR_TEST_TIMING=Object.freeze({snow:{prepareAt:.7,impactAt:1.28,frozenHold:2},shield:{windupDuration:.3,projectileDuration:.42,firstImpactAt:.9,crackHold:1.25,secondImpactAt:.9,postBreakHold:2}});
  const OUTDOOR_PHASE_IDS=Object.freeze(['freeze-intro','freeze-test','freeze-result','shield-hit-one','shield-hit-two']);
  const ELEPHANT_BASE_PHASE_IDS=Object.freeze(['base-team-entry','base-serum-injection','base-fire-result','base-north-motion','base-orb-breach','base-snowcap-freeze','base-shield-defense','base-fire-break','base-fire-immunity','base-snowcap-defeat-one','base-snowcap-defeat-two','base-ghost-rescue','base-heater-one','base-heater-two','base-heater-three','base-heater-success']);
  const TRIAL_SUBJECT_IDS=Object.freeze(['failed-one','failed-two','failed-three','tier-ten','tier-nine']);
  const REFINEMENT_SUBJECTS=Object.freeze([
    {id:'refinement-one-a',tier:2,batch:1,slot:0},{id:'refinement-one-b',tier:3,batch:1,slot:1},{id:'refinement-one-c',tier:4,batch:1,slot:2},
    {id:'refinement-two-a',tier:3,batch:2,slot:0},{id:'refinement-two-b',tier:4,batch:2,slot:1},{id:'refinement-two-c',tier:5,batch:2,slot:2},
    {id:'refinement-final-a',tier:4,batch:3,slot:0},{id:'refinement-final-b',tier:5,batch:3,slot:1},{id:'refinement-final-c',tier:6,batch:3,slot:2}
  ]);
  const REFINEMENT_SUBJECT_IDS=Object.freeze(REFINEMENT_SUBJECTS.map(subject=>subject.id));
  const SCIENTIST_ORB_ENTITY=Object.freeze({id:'scientistOrbEntity',tier:8,kind:'scientist'});
  const GHOST_SCOUT_CUTSCENE_ACTOR=Object.freeze({id:'ghostScoutScientistEntity',kind:'elephant',towerType:'eyewear',cutsceneOnly:true});
  // Use distance-based timing so wider shots do not speed up the Ghost Scout.
  const GHOST_SCOUT_CUTSCENE_WALK_SPEED=245;
  const BASE_TEST_ELEPHANT_SCALE=1.05,BASE_FREEZE_RATE=1.2;
  function baseFreezeProgress(elapsed,index){return Math.max(0,Math.min(1,(elapsed*BASE_FREEZE_RATE-index*.25)/1.2))}
  function baseSerumTrayLayout(rect){return{x:rect.width*.56+50,y:rect.height*.705,width:Math.max(60,Math.min(100,rect.width*.09)),height:9}}
  function scientistCarryPose(rect,elapsed,ghost){
    const route=ghostScoutInjectionRoute(rect,elapsed),position=route.position;
    const tip=root.FlameArtwork.trunkTip({...ghost,x:75,y:75},runtime.cinematicTime);
    return{x:position.x+(tip.x-75)*.94+10*route.injectionTravel,y:position.y+(tip.y-75)*.94};
  }
  const GHOST_SCOUT_INJECTION_PAUSES=Object.freeze({tray:.5,subject:.4,result:.6,work:.4});
  function easedProgress(value){const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t)}
  function routeDistance(a,b){return Math.hypot(b.x-a.x,b.y-a.y)}
  function routePoint(a,b,progress){const t=easedProgress(progress);return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}}
  function ghostScoutInjectionRoute(rect,elapsed){
    const start={x:rect.width*.20,y:rect.height*.67},tray={x:rect.width*.52,y:rect.height*.67},subject={x:rect.width*.56,y:rect.height*.65},toTray=routeDistance(start,tray)/GHOST_SCOUT_CUTSCENE_WALK_SPEED,toSubject=routeDistance(tray,subject)/GHOST_SCOUT_CUTSCENE_WALK_SPEED,toWork=routeDistance(subject,start)/GHOST_SCOUT_CUTSCENE_WALK_SPEED;
    const trayPauseEnd=toTray+GHOST_SCOUT_INJECTION_PAUSES.tray,subjectArrival=trayPauseEnd+toSubject,subjectPauseEnd=subjectArrival+GHOST_SCOUT_INJECTION_PAUSES.subject,injectionDuration=.8,injectionEnd=subjectPauseEnd+injectionDuration,resultPauseEnd=injectionEnd+GHOST_SCOUT_INJECTION_PAUSES.result,workArrival=resultPauseEnd+toWork,completeAt=workArrival+GHOST_SCOUT_INJECTION_PAUSES.work;
    let position=start,walking=false;
    if(elapsed<toTray){position=routePoint(start,tray,elapsed/toTray);walking=true}
    else if(elapsed<subjectArrival){position=elapsed<trayPauseEnd?tray:routePoint(tray,subject,(elapsed-trayPauseEnd)/toSubject);walking=elapsed>=trayPauseEnd}
    else if(elapsed<resultPauseEnd)position=subject;
    else if(elapsed<workArrival){position=routePoint(subject,start,(elapsed-resultPauseEnd)/toWork);walking=true}
    return{position,walking,trayArrivalAt:toTray,takeSyringeAt:trayPauseEnd,subjectArrivalAt:subjectArrival,injectionStartAt:subjectPauseEnd,injectionEndAt:injectionEnd,resultPauseEndAt:resultPauseEnd,transformationStartsAt:resultPauseEnd+.24,transformationSwapAt:resultPauseEnd+.64,completeAt,syringeVisible:elapsed>=trayPauseEnd&&elapsed<injectionEnd+.35,injectionProgress:Math.max(0,Math.min(1,(elapsed-subjectPauseEnd)/injectionDuration)),injectionTravel:Math.max(0,Math.min(1,(elapsed-subjectPauseEnd)/.32))*(1-easedProgress((elapsed-injectionEnd)/.35)),complete:elapsed>=completeAt};
  }
  function elephantBaseGhostPosition(rect,phase,elapsed){
    const entryProgress=easedProgress((elapsed-.7)/1.6);
    if(phase==='base-team-entry')return{x:rect.width*(.13+.07*entryProgress),y:rect.height*(.78-.11*easedProgress((elapsed-1.4)/1.2))};
    if(phase==='base-serum-injection')return ghostScoutInjectionRoute(rect,elapsed).position;
    if(phase==='base-ghost-rescue'){
      const reach={x:rect.width*.76,y:rect.height*.66},work=root.CutscenePresentation.baseProps(rect).work;
      return elapsed<2.35?routePoint({x:rect.width*.20,y:rect.height*.66},reach,(elapsed-.2)/1.35):routePoint(reach,work,(elapsed-2.35)/1.2);
    } 
    if(phase.startsWith('base-heater')||phase==='fade')return root.CutscenePresentation.baseProps(rect).work;
    return{x:rect.width*.20,y:rect.height*.67};
  }
  // Keep the cinematic clock out of run saves and independent of gameplay speed.
  const runtime={active:false,paused:false,replay:false,index:0,elapsed:0,cinematicTime:0,playbackSpeed:1,previousPaused:false,returnState:null,cutsceneState:null,lastError:null,dialogue:null,trialSubjects:{},refinementSubjects:{},survivorMetrics:null,usedSyringeIds:new Set(),baseActors:root.IceBaseAction.createActors()};
  const CUTSCENE_PLAYBACK_SPEEDS=Object.freeze([1,1.5,2]);
  const CUTSCENE_BASELINE_SPEED=1.5;
  runtime.scientistRingTime=0;
  function effectiveCutsceneSpeed(){return CUTSCENE_BASELINE_SPEED*runtime.playbackSpeed}
  let cutsceneAnimationObserver=null;
  function activeCutsceneAnimations(){
    try{return scene?.getAnimations?.({subtree:true})||[]}catch(error){runtime.lastAnimationError=error;return[]}
  }
  // Change playback rate in place so rings, fades, and injections keep their current frame.
  function syncCutsceneAnimationPlaybackRate(){
    for(const animation of activeCutsceneAnimations()){
      try{animation.playbackRate=effectiveCutsceneSpeed();if(runtime.paused)animation.pause?.();else if(animation.playState==='paused')animation.play?.()}catch(error){runtime.lastAnimationError=error}
    }
  }
  function observeCutsceneAnimations(){
    if(cutsceneAnimationObserver||!scene||typeof MutationObserver!=='function')return;
    cutsceneAnimationObserver=new MutationObserver(()=>syncCutsceneAnimationPlaybackRate());
    cutsceneAnimationObserver.observe(scene,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','data-phase','data-dialogue','data-outdoor-test','data-elephant-base']});
  }
  function updateCutscenePlaybackSpeedUI(){
    for(const button of cutsceneSpeedButtons){const speed=Number(button.dataset.cutsceneSpeed),active=speed===runtime.playbackSpeed;button.classList.toggle?.('active',active);button.setAttribute?.('aria-pressed',String(active))}
    scene?.setAttribute?.('data-playback-speed',String(runtime.playbackSpeed));
    scene?.style?.setProperty?.('--cutscene-playback-speed',String(runtime.playbackSpeed));
    syncCutsceneAnimationPlaybackRate();
  }
  function setCutscenePlaybackSpeed(speed){const value=Number(speed);if(!CUTSCENE_PLAYBACK_SPEEDS.includes(value))return false;runtime.playbackSpeed=value;root.cutscenePlaybackSpeed=value;updateCutscenePlaybackSpeedUI();return true}
  function updateCutscenePauseUI(){if(!pauseButton)return;pauseButton.textContent=runtime.paused?'RESUME':'PAUSE';pauseButton.setAttribute?.('aria-pressed',String(runtime.paused))}
  function setCutscenePaused(paused){if(!runtime.active)return false;runtime.paused=!!paused;updateCutscenePauseUI();scene?.setAttribute?.('data-cutscene-paused',String(runtime.paused));syncCutsceneAnimationPlaybackRate();return runtime.paused}
  function setCutsceneMenuOpen(open){
    const expanded=!!open;
    cutsceneMenu?.classList.toggle?.('open',expanded);
    if(cutsceneMenuToggle){cutsceneMenuToggle.textContent=expanded?'<':'>';cutsceneMenuToggle.setAttribute?.('aria-expanded',String(expanded));cutsceneMenuToggle.setAttribute?.('aria-label',expanded?'Close cutscene controls':'Open cutscene controls')}
    cutsceneMenuPanel?.setAttribute?.('aria-hidden',String(!expanded));
    positionCutsceneDialogue();
  }
  function hasViewed(){try{return localStorage.getItem(VIEW_KEY)==='viewed'}catch{return false}}
  function markViewed(){try{localStorage.setItem(VIEW_KEY,'viewed')}catch{}}
  const actorBounds=new Map();
  let actionBounds=[];
  function recordSpeaker(id,sprite,x,y,scale=1){
    if(sprite&&root.CutscenePresentation){
      const presentation=root.CutscenePresentation;
      // A rotating ring uses a stable circular envelope, so its tail does not
      // bob with the projected ellipse or the glow's antialiased edge.
      const radius=id===SCIENTIST_ORB_ENTITY.id?Math.ceil(126*scale):Math.ceil(presentation.visibleBounds(sprite).radius*scale);
      const bounds=id===SCIENTIST_ORB_ENTITY.id?presentation.rect(x-radius,y-radius,radius*2,radius*2):presentation.paintedBounds(sprite,x,y,scale);
      actorBounds.set(id,{id,bounds});
    }
  }
  function dialogueActorId(phase){return isElephantBasePhase(phase)?GHOST_SCOUT_CUTSCENE_ACTOR.id:SCIENTIST_ORB_ENTITY.id}
  function setCutsceneDialogueText(text,label=''){
    if(!speech)return;
    speech.dataset.dialogue=text||'';
    const speakerLabel=speech.querySelector?.('.ice-speech-speaker'),speechText=speech.querySelector?.('.ice-speech-text');
    if(speakerLabel)speakerLabel.textContent=label;
    if(speechText)speechText.textContent=text||'';
  }
  function positionCutsceneDialogue(){
    if(!scene||!speech||!runtime.active||!speech.dataset.dialogue)return;
    const phase=scene.dataset.phase,actorId=phaseDialogueLines(ICE_OPENING_SCENES[runtime.index])[runtime.dialogue?.line||0]?.speakerId;
    const actor=actorBounds.get(actorId);
    // Fail on a missing speaker instead of leaving dialogue detached from its actor.
    if(!actor){speech.style.visibility='hidden';runtime.lastDialogueError='Missing speaker: '+actorId;return}
    speech.style.visibility='visible';
    root.CutscenePresentation.place(scene,speech,{...actor,actionBounds,frameBounds:isOutdoorTestPhase(phase)?root.CutscenePresentation.outdoorLayout(cutsceneViewportRect()).bounds:(phase==='base-ghost-rescue'||phase.startsWith('base-heater'))?root.CutscenePresentation.baseProps(cutsceneViewportRect())[phase==='base-ghost-rescue'?'captureBounds':'bounds']:null},[pauseButton,cutsceneMenu,cutsceneMenuPanel],phase+':'+runtime.dialogue?.line);
    const label=speech.querySelector?.('.ice-speech-speaker');
    if(label)label.textContent=isElephantBasePhase(phase)?(phase==='base-ghost-rescue'?'GHOST SCOUT':'SCIENTIST ELEPHANT'):'SCIENTIST';
  }
  function sceneNodeBounds(node){return root.CutscenePresentation?.localBounds(node,scene.querySelector?.(':scope > .cutscene-camera')||scene)||node?.getBoundingClientRect?.()}
  function clearPhaseDialogue(){runtime.dialogue=null;if(speech)delete speech._cutscenePlacement;if(scene){scene.dataset.dialogue='';const camera=scene.querySelector?.(':scope > .cutscene-camera');if(camera)camera.style.transform='none'}setCutsceneDialogueText('')}
  function lockSurvivorTransforms(){
    if(!scene)return;
    for(const selector of ['.survivor-nine','.survivor-ten','.tier-nine-orb','.tier-ten-orb'])for(const node of scene.querySelectorAll?.(selector)||[]){node.style.transform='translate(0, 0) scale(1) rotate(0deg)';node.style.animation='none';node.style.transition='none';node.style.filter='none'}
  }
  function restoreCutsceneVisualVisibility(){
    if(!scene)return;
    for(const node of [characterCanvas,injectionCanvas,...(scene.querySelectorAll?.('.ice-chambers,.ice-chambers .ice-chamber,.ice-chambers .ice-chamber i,.ice-survivor-chambers,.ice-survivor-chambers .ice-chamber')||[])])if(node){node.style.opacity='1';node.style.visibility='visible';node.style.transform=node.matches?.('.ice-chamber')?'translate(0, 0) scale(1) rotate(0deg)':'';if(node===characterCanvas||node===injectionCanvas)node.style.display='block'}
  }
  function subjectDataKey(id){return`subject${id.replace(/(^|-)([a-z])/g,(_,prefix,letter)=>letter.toUpperCase())}`}
  function resetTrialSubjects(){runtime.trialSubjects=Object.fromEntries(TRIAL_SUBJECT_IDS.map(id=>[id,'untested']));runtime.survivorMetrics=null;if(scene)for(const id of TRIAL_SUBJECT_IDS)scene.dataset[subjectDataKey(id)]='untested';lockSurvivorTransforms()}
  function resetRefinementSubjects(){runtime.refinementSubjects=Object.fromEntries(REFINEMENT_SUBJECT_IDS.map(id=>[id,'untested']));if(scene)for(const id of REFINEMENT_SUBJECT_IDS)scene.dataset[subjectDataKey(id)]='untested'}
  function setTrialSubjectState(id,value){if(!TRIAL_SUBJECT_IDS.includes(id)||runtime.trialSubjects[id]===value)return;runtime.trialSubjects[id]=value;if(scene)scene.dataset[subjectDataKey(id)]=value}
  function setRefinementSubjectState(id,value){if(!REFINEMENT_SUBJECT_IDS.includes(id)||runtime.refinementSubjects[id]===value)return;runtime.refinementSubjects[id]=value;if(scene)scene.dataset[subjectDataKey(id)]=value}
  function updateTrialSubjectStates(phase){const subject=phase==='shield-create'?'tier-ten':phase==='snow-create'?'tier-nine':phase;if(!TRIAL_SUBJECT_IDS.includes(subject))return;if(runtime.trialSubjects[subject]==='untested')setTrialSubjectState(subject,'testing');if(runtime.elapsed<INJECTION_COMPLETE_AT)return;if(subject.startsWith('failed-')){if(runtime.elapsed>=4)setTrialSubjectState(subject,'failed');return}setTrialSubjectState(subject,subject==='tier-ten'?'survivedIceShield':'survivedSnowCap')}
  function updateRefinementSubjectStates(phase){const data=REFINEMENT_INJECTION_PHASES[phase];if(!data)return;const subject=data.subject;if(runtime.refinementSubjects[subject]==='untested')setRefinementSubjectState(subject,'testing');/* The syringe has visibly withdrawn before any sample reacts. */if(runtime.elapsed<2.85)return;if(data.result==='failed'){if(runtime.elapsed>=3.2)setRefinementSubjectState(subject,'failed');return}setRefinementSubjectState(subject,data.result)}
  function outdoorResultHoldComplete(phase){if(phase==='freeze-test')return runtime.elapsed>=OUTDOOR_TEST_TIMING.snow.impactAt+OUTDOOR_TEST_TIMING.snow.frozenHold;if(phase==='shield-hit-one')return runtime.elapsed>=OUTDOOR_TEST_TIMING.shield.firstImpactAt+OUTDOOR_TEST_TIMING.shield.crackHold;if(phase==='shield-hit-two')return runtime.elapsed>=OUTDOOR_TEST_TIMING.shield.secondImpactAt+OUTDOOR_TEST_TIMING.shield.postBreakHold;return true}
  function setPhase(index){runtime.renderReady=false;runtime.index=index;runtime.elapsed=0;clearPhaseDialogue();if(scene){const phase=ICE_OPENING_SCENES[index]||{},outdoors=isOutdoorTestPhase(phase.id),elephantBase=isElephantBasePhase(phase.id);scene.dataset.phase=phase.id||'fade';scene.dataset.location=phase.id==='arrival'?'exterior':outdoors?'outdoor':elephantBase?'elephant-base':'laboratory';scene.dataset.refinementBatch=String(refinementBatchForPhase(phase.id)||'');scene.dataset.outdoorTest=outdoors?'true':'false';scene.dataset.elephantBase=elephantBase?'true':'false';if(!elephantBase)delete scene.dataset.iceshieldState;const outdoorLayer=scene.querySelector?.('.ice-outdoor-test');if(outdoorLayer){outdoorLayer.style.opacity=outdoors?'1':'';outdoorLayer.style.visibility=outdoors?'visible':''}delete scene.dataset.injectionComplete;delete scene.dataset.activeSyringeId;runtime.pickup=null}restoreCutsceneVisualVisibility();lockSurvivorTransforms();drawOpeningCharacters()}
  function dialogueReadDuration(text){return Math.max(2.5,Math.min(5.4,String(text||'').length/25))}
  function cutsceneViewportRect(){return root.CutscenePresentation?.viewport(scene)||{left:0,top:0,width:Math.max(1,scene?.offsetWidth||1100),height:650}}
  function baseStage(v,phase){
    if(phase==='fade'||phase==='base-ghost-rescue'||phase?.startsWith('base-heater'))return v;
    const width=Math.max(v.width,980);
    return {width,height:Math.max(520,Math.min(800,v.height*width/v.width))};
  }
  function baseSerumInjectionComplete(){return ghostScoutInjectionRoute(baseStage(cutsceneViewportRect()),runtime.elapsed).complete}
  function phaseDialogueLines(phase){if(!phase?.dialogue)return[];const cue=phase.id==='freeze-test'?OUTDOOR_TEST_TIMING.snow.impactAt:phase.id==='base-serum-injection'?ghostScoutInjectionRoute(baseStage(cutsceneViewportRect()),runtime.elapsed).trayArrivalAt:(DIALOGUE_CUES[phase.id]??0),lines=[{text:phase.dialogue,cue,speakerId:dialogueActorId(phase.id)}];if(phase.followupDialogue)lines.push({text:phase.followupDialogue,cue:0,speakerId:dialogueActorId(phase.id)});return lines}
  function updatePhaseDialogue(phase){const lines=phaseDialogueLines(phase);if(!lines.length)return true;let current=runtime.dialogue;if(!current){current=runtime.dialogue={phase:runtime.index,line:0,startedAt:null,complete:false}}const line=lines[current.line];if(current.startedAt===null){if(runtime.elapsed<line.cue)return false;current.startedAt=runtime.elapsed;current.duration=dialogueReadDuration(line.text);if(scene)scene.dataset.dialogue=line.text;setCutsceneDialogueText(line.text);positionCutsceneDialogue();return false}if(runtime.elapsed-current.startedAt<current.duration)return false;if(current.line<lines.length-1){current.line++;current.startedAt=null;if(scene)scene.dataset.dialogue='';setCutsceneDialogueText('');return false}current.complete=true;if(scene)scene.dataset.dialogue='';setCutsceneDialogueText('');return true}
  // Capture live renderers so the cinematic inherits gameplay artwork changes.
  // Each frame borrows its own scratch surfaces. Callers outside the opening retain their sprites.
  const surfaces=[];
  let nextSurface=-1;
  function acquireSprite(side){
    let sprite;
    if(nextSurface<0)sprite=document.createElement('canvas');
    else sprite=surfaces[nextSurface++]??=document.createElement('canvas');
    if(sprite.width!==side||sprite.height!==side)sprite.width=sprite.height=side;
    else {
      const out=sprite.getContext('2d',{willReadFrequently:true});
      if(out.reset)out.reset();else {out.setTransform(1,0,0,1,0,0);out.clearRect(0,0,side,side)}
      delete sprite.visibleBounds;
    }
    return sprite;
  }
  // Native painters use the shared context. Redirect it synchronously, never read back the game board.
  function captureGameplaySprite(drawSprite,subject,size=150,renderScale=1,ringRotation=0,renderTime=null){
    if(typeof ctx==='undefined'||!ctx?.getImageData||!canvas)return null;
    const scale=Math.max(1,renderScale),side=Math.ceil((subject.kind==='scientist'?58:size)*scale),center=side/(2*scale);
    const previous=ctx,previousGameTime=state.gameTime,sprite=acquireSprite(side);
    try{
      ctx=sprite.getContext('2d',{willReadFrequently:true});
      if(Number.isFinite(renderTime))state.gameTime=renderTime;
      else if(ringRotation)state.gameTime=ringRotation/1.8;
      ctx.setTransform(scale,0,0,scale,0,0);
      drawSprite({...subject,cinematicStride:true,x:center,y:center});
      return sprite;
    }catch(error){runtime.lastRenderError=error;return null}
    finally{state.gameTime=previousGameTime;ctx=previous}
  }
  function captureGameplayBackdrop(width,height){
    if(typeof ctx==='undefined'||!ctx?.getImageData||!canvas||typeof drawFrozenGround!=='function')return null;
    const w=Math.max(1,Math.min(Math.ceil(width),canvas.width)),h=Math.max(1,Math.min(Math.ceil(height),canvas.height)),saved=ctx.getImageData(0,0,w,h),sprite=document.createElement('canvas');
    try{ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);drawFrozenGround();sprite.width=w;sprite.height=h;sprite.getContext('2d').putImageData(ctx.getImageData(0,0,w,h),0,0);return sprite}catch(error){runtime.lastRenderError=error;return null}finally{ctx.putImageData(saved,0,0);ctx.restore()}
  }
  const INJECTION_PHASES=Object.freeze({
    'failed-one':{x:.742,y:.43,supplyIndex:0},'failed-two':{x:.83,y:.43,supplyIndex:1},'failed-three':{x:.918,y:.43,supplyIndex:2},
    'shield-create':{x:.34,y:.33,supplyIndex:3},'snow-create':{x:.46,y:.33,supplyIndex:4}
  });
  // Keep trial and refinement subjects independent so batch cleanup cannot affect both.
  const REFINEMENT_INJECTION_PHASES=Object.freeze({
    'refinement-one-a':{subject:'refinement-one-a',supplyIndex:0,result:'failed'},'refinement-one-b':{subject:'refinement-one-b',supplyIndex:1,result:'failed'},'refinement-one-c':{subject:'refinement-one-c',supplyIndex:2,result:'failed'},
    'refinement-two-a':{subject:'refinement-two-a',supplyIndex:3,result:'failed'},'refinement-two-b':{subject:'refinement-two-b',supplyIndex:4,result:'survivedSnowCap'},'refinement-two-c':{subject:'refinement-two-c',supplyIndex:5,result:'survivedIceShield'},
    'refinement-final-a':{subject:'refinement-final-a',supplyIndex:6,result:'survivedSnowCap'},'refinement-final-b':{subject:'refinement-final-b',supplyIndex:7,result:'survivedIceShield'},'refinement-final-c':{subject:'refinement-final-c',supplyIndex:8,result:'survivedSnowCap'}
  });
  function injectionPhaseData(phase){return INJECTION_PHASES[phase]||REFINEMENT_INJECTION_PHASES[phase]||null}
  function selectCutsceneSyringe(phase){
    const data=injectionPhaseData(phase);if(!data||!scene)return;
    const refinement=!!REFINEMENT_INJECTION_PHASES[phase],id=`${refinement?'refinement':'lab'}-syringe-${data.supplyIndex+1}`;
    const slot=sceneNodeBounds(scene.querySelector?.('[data-syringe-id="'+id+'"]'));
    if(slot)runtime.pickup={x:slot.left+slot.width/2,y:slot.top+slot.height/2};
    runtime.usedSyringeIds.add(id);
    scene.dataset.activeSyringeId=id;
    // Vacate the slot on pickup so the in-hand syringe is never shown twice.
    if(refinement)scene.dataset.refinementSyringesUsed=String(data.supplyIndex+1);
    else scene.dataset.syringesUsed=String(data.supplyIndex+1);
  }
  function refinementBatchForPhase(phase){if(['refinement-batch-one-prep','refinement-one-a','refinement-one-b','refinement-one-c'].includes(phase))return 1;if(['refinement-batch-two-prep','refinement-two-a','refinement-two-b','refinement-two-c'].includes(phase))return 2;if(['refinement-final-prep','refinement-final-a','refinement-final-b','refinement-final-c','fade-to-elephant-base'].includes(phase))return 3;return 0}
  // Keep the last batch visible through the fade to avoid flashing the original chambers.
  function isRefinementPhase(phase){return phase==='formula-refinement'||phase==='refinement-transition'||phase==='final-refinement'||refinementBatchForPhase(phase)>0}
  const easeInOut=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  function syncSurvivorChamberDimensions(rect){
    const originals=scene?.querySelectorAll?.('.ice-chambers .ice-chamber'),firstChamber=originals?.[0],secondChamber=originals?.[1],bounds=sceneNodeBounds(firstChamber),secondBounds=sceneNodeBounds(secondChamber);
    if(bounds?.width&&bounds?.height){
      const viewportChanged=!runtime.survivorMetrics||runtime.survivorMetrics.viewportWidth!==rect.width||runtime.survivorMetrics.viewportHeight!==rect.height;
      if(viewportChanged){
        const centerGap=secondBounds?.width?secondBounds.left+secondBounds.width/2-(bounds.left+bounds.width/2):bounds.width;
        // Capture a scale from the fixed chamber geometry, never from an
        // animated .chamber-orb bounding box.  A failed orb may transform,
        // but Tier 9 and Tier 10 keep this base scale for the whole playback.
        runtime.survivorMetrics={viewportWidth:rect.width,viewportHeight:rect.height,width:bounds.width,height:bounds.height,centerGap,orbDiameter:bounds.width*.56};
      }
      const metrics=runtime.survivorMetrics;scene.style.setProperty('--survivor-chamber-width',`${metrics.width}px`);scene.style.setProperty('--survivor-chamber-height',`${metrics.height}px`);scene.style.setProperty('--original-chamber-center-gap',`${metrics.centerGap}px`);return metrics;
    }
    return runtime.survivorMetrics||{width:rect.width*.078,height:rect.height*.36,orbDiameter:rect.width*.078*.56};
  }
  function injectionTargetPosition(rect,phase){const targetData=injectionPhaseData(phase);if(!targetData)return null;const refinement=REFINEMENT_INJECTION_PHASES[phase],refinementSubject=refinement&&REFINEMENT_SUBJECTS.find(subject=>subject.id===refinement.subject),survivor=(phase==='shield-create'?'survivor-ten':phase==='snow-create'?'survivor-nine':null),chamber=refinement?scene?.querySelector?.(`.ice-chambers .ice-chamber:nth-child(${refinementSubject.slot+1})`):survivor?scene?.querySelector?.(`.${survivor}`):scene?.querySelector?.(`.ice-chambers .ice-chamber:nth-child(${targetData.supplyIndex+1})`),stand=chamber?.querySelector?.('i'),bounds=sceneNodeBounds(chamber),standBounds=sceneNodeBounds(stand),originalOrb=sceneNodeBounds(scene?.querySelector?.('.ice-chambers .chamber-orb')),orbDiameter=runtime.survivorMetrics?.orbDiameter||originalOrb?.width;if(bounds?.width&&standBounds?.top&&orbDiameter)return{x:bounds.left+bounds.width/2,y:standBounds.top-orbDiameter/2-2};return{x:rect.width*(targetData.x||.5),y:rect.height*(targetData.y||.48)}}
  function injectionProgress(phase){return injectionPhaseData(phase)?Math.max(0,runtime.elapsed):null}
  function injectionTablePosition(rect,phase){return isRefinementPhase(phase)?{x:rect.width*.195,y:rect.height*.605}:{x:rect.width*.49,y:rect.height*.57}}
  function refinementScientistMoveState(phase,elapsed){
    if(!REFINEMENT_INJECTION_PHASES[phase])return'idleAtCenter';
    if(elapsed<.45)return'movingToSyringes';
    if(elapsed<.65)return'collectingSyringe';
    if(elapsed<1.1)return'movingToChamber';
    if(elapsed<2.15)return'injecting';
    if(elapsed<2.85)return'observingResult';
    if(elapsed<3.4)return'returningToCenter';
    return'idleAtCenter';
  }
  function labAction(rect,phase,elapsed){
    const target=injectionTargetPosition(rect,phase),idle={x:rect.width*.54,y:rect.height*.41};
    if(!target)return {position:idle};
    const data=injectionPhaseData(phase),slotId=(REFINEMENT_INJECTION_PHASES[phase]?'refinement':'lab')+'-syringe-'+(data.supplyIndex+1);
    const slot=!runtime.pickup&&sceneNodeBounds(scene.querySelector?.('[data-syringe-id="'+slotId+'"]'));
    const home=runtime.pickup||(slot?{x:slot.left+slot.width/2,y:slot.top+slot.height/2}:injectionTablePosition(rect,phase));
    const side=target.x>idle.x?1:-1,radius=Math.min(94,rect.width*.103,rect.height*.15);
    const table={x:home.x,y:home.y-radius-12};
    const angle=REFINEMENT_INJECTION_PHASES[phase]?-1.23:side===1?-.74:-2.40,dir={x:Math.cos(angle),y:Math.sin(angle)};
    const gap=radius+68,near={x:target.x-dir.x*gap,y:target.y-dir.y*gap};
    const position=elapsed<.45?routePoint(idle,table,elapsed/.45):elapsed<.65?table:
      elapsed<1.25?routePoint(table,near,(elapsed-.65)/.6):elapsed<2.48?near:routePoint(near,idle,(elapsed-2.48)/.92);
    const press=elapsed<1.85?easedProgress((elapsed-1.35)/.5):1;
    const reach=gap-43-(runtime.survivorMetrics?.orbDiameter||36)/2+9*easedProgress((elapsed-1.22)/.18)-26*easedProgress((elapsed-1.87)/.26);
    const lift=easedProgress((elapsed-.45)/.8);
    // Sweep around the ring silhouette instead of crossing the scientist's face.
    const start=Math.PI/2,end=side<0?angle+Math.PI*2:angle;
    const bearing=start+(end-start)*lift,extension=(radius+12)*(1-lift)+reach*lift;
    return {position,angle:bearing,press,x:position.x+Math.cos(bearing)*extension,y:position.y+Math.sin(bearing)*extension};
  }
  function scientistPosition(rect,phase,elapsed){return labAction(rect,phase,elapsed).position}
  function syringe(out,x,y,angle,p,fire=false){
    out.save();out.translate(x,y);out.rotate(angle);
    const fluid=out.createLinearGradient(-24,0,19,0);
    fluid.addColorStop(0,fire?'#ffd34b':'#b9ffff');fluid.addColorStop(.55,fire?'#ff7c2a':'#5bd9ff');fluid.addColorStop(1,fire?'#e13722':'#158bc9');
    out.fillStyle='#233f4c';out.fillRect(22,-1.6,21,3.2);out.fillStyle='#ecfbff';out.fillRect(23,-1,20,1.4);
    out.fillStyle='#80a2b2';out.fillRect(19,-4,10,8);
    out.fillStyle='#c2deeb';out.strokeStyle='#173344';out.lineWidth=2;
    out.beginPath();out.roundRect(-27,-8,50,16,4);out.fill();out.stroke();
    const piston=-23+41*p;
    out.fillStyle=fluid;out.fillRect(piston,-5,18-piston,10);
    out.fillStyle='#315666';out.fillRect(piston-2,-6,3,12);out.fillRect(-28,-11,3,22);
    out.fillStyle='#f2fdff';out.fillRect(-22,-5,40,1.6);out.fillRect(-42+14*p,-1.5,18+27*p,3);out.fillRect(-44+14*p,-7,3,14);
    for(let i=-16;i<19;i+=7)out.fillRect(i,2,1,4);
    out.restore();
  }
  function drawOpeningInjection(rect,ratio,phase){
    if(!injectionCanvas?.getContext)return;
    const elapsed=injectionProgress(phase);
    if(elapsed===null||elapsed<.45||elapsed>=2.15)return;
    const out=injectionFrameCanvas.getContext('2d'),pose=labAction(rect,phase,elapsed);
    injectionCanvas.style.zIndex='26';characterCanvas.style.zIndex='18';
    out.save();out.globalAlpha=1-easedProgress((elapsed-2.02)/.13);
    syringe(out,pose.x,pose.y,pose.angle,pose.press);out.restore();
  }
  function isOutdoorTestPhase(phase){return OUTDOOR_PHASE_IDS.includes(phase)}
  function isElephantBasePhase(phase){return phase==='fade'||ELEPHANT_BASE_PHASE_IDS.includes(phase)}
  function drawExpanse(out,rect,arrival){
    const {width:w,height:h}=rect,quiet=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    out.save();
    if(arrival&&!quiet){const zoom=1+.14*easedProgress(runtime.elapsed/4.5);out.translate(w*.5*(1-zoom),h*.54*(1-zoom));out.scale(zoom,zoom)}
    root.CutscenePresentation.landscape?.(out,w,h,quiet?0:runtime.cinematicTime);
    if(arrival){
      out.translate(w/2,h*.64);const scale=Math.min(w/780,h/520);out.scale(scale,scale);
      out.fillStyle='#668ca0';out.beginPath();out.ellipse(0,13,310,26,0,0,7);out.fill();
      out.fillStyle='#243e50';out.fillRect(-218,-154,436,162);
      for(const sign of [-1,1]){
        out.save();out.scale(sign,1);
        for(let i=0;i<3;i++){
          const x=78+55*i;
          out.fillStyle='#4a7184';out.fillRect(x,-142,49,142);
          out.fillStyle='#a9c9d5';out.fillRect(x,-142,5,140);
          for(let j=0;j<4;j++){out.fillStyle='#1c3444';out.fillRect(x+12,-85+j*10,30,5)}
        }
        out.fillStyle='#19313f';out.fillRect(65,-169,13,177);out.fillStyle='#ffcb79';out.fillRect(68,-105,5,26);
        out.fillStyle='#ebfaff';out.beginPath();out.moveTo(0,-195);out.lineTo(98,-192);out.lineTo(252,-151);out.lineTo(239,-132);out.lineTo(64,-150);out.lineTo(0,-143);out.fill();out.restore();
      }
      out.fillStyle='#0b2130';out.fillRect(-60,-111,120,119);
      out.fillStyle='#b9dfeb';out.font='bold 13px system-ui';out.textAlign='center';out.fillText('ORB BASE',0,-123);
      for(const sign of [-1,1]){out.fillStyle='#49667a';out.fillRect(sign*59,-108,-sign*58*(1-easedProgress((runtime.elapsed-3)/1.45)),114)}
      out.fillStyle='#e3f3f8';for(const x of [-206,192]){out.beginPath();out.ellipse(x,4,127,21,0,0,7);out.fill()}
    }
    out.restore();
  }
  function drawOutdoorRecorder(out,scientist,elapsed){
    // Recording is deliberately non-diegetic: a brief platinum-ring pulse and
    // tiny fading data sparks, never a card, tablet, panel, or floating box.
    if(elapsed>1||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;const pulse=.35*(1-elapsed);out.save();out.globalCompositeOperation='destination-over';out.globalAlpha=pulse;out.strokeStyle='#dffcff';out.shadowColor='#8eeeff';out.shadowBlur=8;out.lineWidth=1.8;out.beginPath();out.arc(scientist.x,scientist.y-2,44,-.22,.58);out.stroke();out.globalCompositeOperation='source-over';out.fillStyle='#dffcff';out.shadowBlur=5;
    for(let index=0;index<4;index++){const phase=(elapsed*.9+index*.23)%1,angle=-.75+index*.52,x=scientist.x+Math.cos(angle)*(45+phase*12),y=scientist.y-14+Math.sin(angle)*(28+phase*7);out.globalAlpha=(1-phase)*.65;out.fillRect(x-1.5,y-1.5,3,3)}out.restore();
  }
  function drawOutdoorWaterAttack(out,elephant,target,elapsed,impactAt){
    const {projectileDuration}=OUTDOOR_TEST_TIMING.shield,fireAt=impactAt-projectileDuration,progress=Math.max(0,Math.min(1,(elapsed-fireAt)/projectileDuration));if(!progress||progress>=1||typeof drawSpray!=='function')return;
    const sign=target.x>=elephant.x?1:-1,tip=root.FlameArtwork.trunkTip({x:75,y:75,attack:1,recoil:.9,facing:sign},runtime.cinematicTime),start={x:elephant.x+(tip.x-75)*1.1,y:elephant.y+(tip.y-75)*1.1},distance=Math.hypot(target.x-start.x,target.y-start.y)*progress,frameSize=Math.ceil(distance+48),spray=captureGameplaySprite(drawSpray,{x1:24,y1:frameSize/2,x2:frameSize-24,y2:frameSize/2,life:.28*(1-progress*.45),max:.28,seed:17},frameSize);
    if(!spray)return;const angle=Math.atan2(target.y-start.y,target.x-start.x);out.save();out.translate(start.x+distance*Math.cos(angle)/2,start.y+distance*Math.sin(angle)/2);out.rotate(angle);out.drawImage(spray,-spray.width/2,-spray.height/2);out.restore();
  }
  function drawOutdoorTestEffects(out,phase,elapsed,snow,shield,elephant){out.save();if(phase==='freeze-test'){const {prepareAt,impactAt}=OUTDOOR_TEST_TIMING.snow,progress=Math.max(0,Math.min(1,(elapsed-prepareAt)/(impactAt-prepareAt)));if(progress>0&&progress<1)root.drawCutsceneFreezeBolt?.(out,snow,elephant,progress)}if(phase==='shield-hit-one')drawOutdoorWaterAttack(out,elephant,shield,elapsed,OUTDOOR_TEST_TIMING.shield.firstImpactAt);if(phase==='shield-hit-two')drawOutdoorWaterAttack(out,elephant,shield,elapsed,OUTDOOR_TEST_TIMING.shield.secondImpactAt);out.restore()}
  function drawElephantBaseBlastDoor(out,rect,phase,elapsed){
    const x=rect.width*.735,y=rect.height*.145,w=rect.width*.205,h=rect.height*.405,frame=10,center=x+w/2;
    const isBreachPhase=phase==='base-orb-breach',remainsBroken=phase==='fade'||ELEPHANT_BASE_PHASE_IDS.indexOf(phase)>ELEPHANT_BASE_PHASE_IDS.indexOf('base-orb-breach'),alert=phase==='base-north-motion'||isBreachPhase||remainsBroken,breach=remainsBroken?1:isBreachPhase?Math.max(0,Math.min(1,(elapsed-.35)/1.55)):0,frost=remainsBroken?1:isBreachPhase?Math.max(.35,breach):phase==='base-north-motion'?Math.max(0,Math.min(1,elapsed/1.2)):0,shake=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:phase==='base-north-motion'?Math.sin(elapsed*22)*(1+frost*2):isBreachPhase?(1-breach)*Math.sin(elapsed*25)*3:0;
    const panelY=y+frame+8,panelH=h-frame*2-16,gap=3+breach*w*.20,leftX=x+frame-shake-breach*w*.10,rightX=center+gap/2+shake+breach*w*.10,leftW=center-gap/2-leftX,rightW=x+w-frame-rightX;
    out.save();
    out.fillStyle='#08151d';out.fillRect(x-7,y-7,w+14,h+14);out.fillStyle='#274652';out.fillRect(x,y,w,h);out.fillStyle='#0d1d26';out.fillRect(x+frame,y+frame,w-frame*2,h-frame*2);out.fillStyle='#3f6876';out.fillRect(x-4,y-10,w+8,13);out.fillStyle='#19313b';out.fillRect(x-1,y-5,w+2,7);out.fillStyle='#75c8d8';out.globalAlpha=.7;out.fillRect(x+18,y-5,w-36,2);out.globalAlpha=1;
    if(breach>0){const corridor=out.createLinearGradient(center-w*.12,y,center+w*.12,y);corridor.addColorStop(0,'#0a1820');corridor.addColorStop(.5,'#234653');corridor.addColorStop(1,'#0a1820');out.fillStyle=corridor;out.fillRect(center-w*.15,y+frame, w*.30,h-frame*2);out.fillStyle='#7ebdcb';out.globalAlpha=.23;for(let row=0;row<4;row++)out.fillRect(center-w*.13,y+h*.42+row*13,w*.26-row*10,2);out.globalAlpha=1}
    function panel(px,pw,side){if(pw<=2)return;const gradient=out.createLinearGradient(px,panelY,px+pw,panelY);gradient.addColorStop(0,side<0?'#172c36':'#365966');gradient.addColorStop(.5,'#294955');gradient.addColorStop(1,side<0?'#365966':'#172c36');out.fillStyle=gradient;out.fillRect(px,panelY,pw,panelH);out.fillStyle='#11232d';out.fillRect(px+5,panelY+6,pw-10,panelH-12);out.fillStyle='#2f5260';out.fillRect(px+8,panelY+10,pw-16,panelH-20);out.strokeStyle='#6a95a1';out.lineWidth=2;out.strokeRect(px+8,panelY+10,pw-16,panelH-20);out.strokeStyle='#183540';out.lineWidth=3;for(let row=1;row<4;row++){out.beginPath();out.moveTo(px+10,panelY+row*panelH/4);out.lineTo(px+pw-10,panelY+row*panelH/4);out.stroke()}out.fillStyle='#9bc1c9';for(let row=0;row<3;row++)for(const inset of [13,pw-17])out.fillRect(px+inset,panelY+18+row*panelH/4,4,4);if(breach>0){out.strokeStyle='#94dbe5';out.globalAlpha=.55*frost;out.lineWidth=3;out.beginPath();out.moveTo(side<0?px+pw-11:px+11,panelY+18);out.lineTo(side<0?px+pw-22:px+22,panelY+panelH*.44);out.lineTo(side<0?px+pw-14:px+14,panelY+panelH*.72);out.stroke();out.globalAlpha=1}}
    panel(leftX,leftW,-1);panel(rightX,rightW,1);
    if(breach>.22){
      out.fillStyle='#0d1d26';const leftEdge=leftX+leftW,rightEdge=rightX;
      for(const offset of [panelH*.22,panelH*.48,panelH*.73]){out.beginPath();out.moveTo(leftEdge,panelY+offset-11);out.lineTo(leftEdge-12,panelY+offset);out.lineTo(leftEdge,panelY+offset+10);out.closePath();out.fill();out.beginPath();out.moveTo(rightEdge,panelY+offset-9);out.lineTo(rightEdge+11,panelY+offset+2);out.lineTo(rightEdge,panelY+offset+12);out.closePath();out.fill()}
      out.fillStyle='#172b34';out.globalAlpha=.8;out.beginPath();out.moveTo(leftX+leftW*.30,panelY+panelH*.38);out.lineTo(leftX+leftW*.58,panelY+panelH*.34);out.lineTo(leftX+leftW*.54,panelY+panelH*.48);out.lineTo(leftX+leftW*.27,panelY+panelH*.52);out.closePath();out.fill();out.beginPath();out.moveTo(rightX+rightW*.43,panelY+panelH*.60);out.lineTo(rightX+rightW*.75,panelY+panelH*.54);out.lineTo(rightX+rightW*.71,panelY+panelH*.69);out.lineTo(rightX+rightW*.39,panelY+panelH*.73);out.closePath();out.fill();out.globalAlpha=1;
    }
    if(breach<.08){out.fillStyle='#08151d';out.fillRect(center-2,y+frame,4,h-frame*2);out.fillStyle='#7eb5c0';out.globalAlpha=.55;out.fillRect(center-1,y+frame+10,2,h-frame*2-20);out.globalAlpha=1}
    if(frost>0){
      out.save();out.strokeStyle='#a7dbe8';out.lineWidth=1.5;
      for(let i=0;i<12;i++){
        const reach=easedProgress(frost*2-i/12),sign=i%2?1:-1;
        const px=center+sign*breach*w*.2,py=panelY+panelH*(i+1)/13;
        out.beginPath();out.moveTo(px,py);out.lineTo(px+sign*14*reach,py-9*reach);out.lineTo(px+sign*(20+i%4*5)*reach,py-6*reach);
        out.moveTo(px+sign*11*reach,py-7*reach);out.lineTo(px+sign*14*reach,py-16*reach);out.stroke();
      }
      out.restore();out.strokeStyle='#9eeaf4';out.shadowColor='#6dddeb';out.shadowBlur=8*frost;out.globalAlpha=.7*frost;out.lineWidth=3;for(const [sx,sy,ex,ey] of [[x+frame,y+32,center-5,y+40],[x+w-frame,y+66,center+8,y+78],[center-4,y+28,center+4,y+h-30]]){out.beginPath();out.moveTo(sx,sy);out.lineTo(ex,ey);out.stroke()}out.globalAlpha=1;out.shadowBlur=0}
    if(breach>.22){out.fillStyle='#263f49';out.strokeStyle='#81aeb9';out.lineWidth=2;for(const [dx,dy,flip] of [[-w*.13,h*.84,-1],[w*.09,h*.89,1],[-w*.03,h*.93,-1]]){out.beginPath();out.moveTo(center+dx,y+dy);out.lineTo(center+dx+flip*13,y+dy+4);out.lineTo(center+dx+flip*5,y+dy+13);out.closePath();out.fill();out.stroke()}}
    const consoleX=x-w*.055,consoleY=y+h*.46;out.fillStyle='#0a1921';out.fillRect(consoleX,consoleY,w*.045,h*.18);out.strokeStyle='#5d8a98';out.lineWidth=2;out.strokeRect(consoleX,consoleY,w*.045,h*.18);out.fillStyle=alert?(Math.sin(elapsed*12)>0?'#ff6545':'#7b2928'):'#e1b447';out.shadowColor=alert?'#ff4f3e':'#f2c85a';out.shadowBlur=alert?8:4;out.fillRect(consoleX+w*.014,consoleY+h*.035,w*.017,h*.026);out.shadowBlur=0;out.fillStyle='#42717d';out.fillRect(consoleX+w*.01,consoleY+h*.09,w*.025,3);out.restore();
  }
  function drawElephantBaseEnvironment(out,rect,phase,elapsed){
    const wall=out.createLinearGradient(0,0,0,rect.height*.66);wall.addColorStop(0,'#102933');wall.addColorStop(.56,'#173843');wall.addColorStop(1,'#0a1b24');out.fillStyle=wall;out.fillRect(0,0,rect.width,rect.height*.66);
    out.fillStyle='#07141b';out.fillRect(0,rect.height*.64,rect.width,rect.height*.36);out.fillStyle='#1d3b46';out.fillRect(0,rect.height*.66,rect.width,rect.height*.34);
    out.strokeStyle='#365866';out.lineWidth=2;for(let x=0;x<=rect.width;x+=rect.width*.125){out.beginPath();out.moveTo(x,0);out.lineTo(x,rect.height*.66);out.stroke()}for(let y=rect.height*.68;y<rect.height;y+=rect.height*.12){out.beginPath();out.moveTo(0,y);out.lineTo(rect.width,y);out.stroke()}
    out.fillStyle='#0b1d27';for(const x of [rect.width*.06,rect.width*.88]){out.fillRect(x,0,rect.width*.06,rect.height*.66);out.fillStyle='#477386';out.fillRect(x+rect.width*.012,0,rect.width*.012,rect.height*.66);out.fillStyle='#0b1d27'}
    out.fillStyle='#101f28';out.fillRect(rect.width*.13,rect.height*.22,rect.width*.09,rect.height*.075);out.strokeStyle='#6ea7b8';out.lineWidth=2;out.strokeRect(rect.width*.13,rect.height*.22,rect.width*.09,rect.height*.075);out.fillStyle='#54d9f0';for(let i=0;i<3;i++)out.fillRect(rect.width*(.142+i*.021),rect.height*.25,rect.width*.013,3);
    for(const x of [rect.width*.20,rect.width*.50,rect.width*.80]){out.fillStyle='#d8faff';out.shadowColor='#70e9ff';out.shadowBlur=13;out.fillRect(x-24,rect.height*.08,48,4);out.shadowBlur=0}
    out.strokeStyle='#6e96a1';out.lineWidth=5;for(const x of [rect.width*.31,rect.width*.73]){out.beginPath();out.moveTo(x,rect.height*.10);out.lineTo(x,rect.height*.29);out.quadraticCurveTo(x,rect.height*.34,x+28,rect.height*.34);out.lineTo(x+28,rect.height*.45);out.stroke()}
    out.fillStyle='#263f49';out.fillRect(rect.width*.30,rect.height*.70,rect.width*.40,12);out.fillStyle='#10242c';out.fillRect(rect.width*.33,rect.height*.72,12,rect.height*.13);out.fillRect(rect.width*.66,rect.height*.72,12,rect.height*.13);
    // Stage elevator arrivals behind the doors so the crew does not pop into view.
    const serviceX=rect.width*.055,doorY=rect.height*.37,doorW=rect.width*.15,doorH=rect.height*.29;
    const entering=phase==='base-team-entry',openAmount=entering?Math.max(0,Math.min(1,elapsed/.7)):0;
    out.save();out.fillStyle='#08171e';out.fillRect(serviceX,doorY,doorW,doorH);out.strokeStyle='#648d9b';out.lineWidth=4;out.strokeRect(serviceX,doorY,doorW,doorH);out.fillStyle='#2b4d59';out.fillRect(serviceX-6,doorY-8,doorW+12,8);out.fillStyle='#a5dce6';out.fillRect(serviceX+doorW*.42,doorY-5,doorW*.16,3);
    const panelW=doorW*.5*(1-openAmount);out.fillStyle='#17333e';out.fillRect(serviceX+3,doorY+4,panelW,doorH-8);out.fillRect(serviceX+doorW-3-panelW,doorY+4,panelW,doorH-8);out.strokeStyle='#416c79';out.lineWidth=2;out.strokeRect(serviceX+3,doorY+4,panelW,doorH-8);out.strokeRect(serviceX+doorW-3-panelW,doorY+4,panelW,doorH-8);out.restore();
    out.save();
    const {width:w,height:h}=rect;
    for(const x of [w*.2,w*.5,w*.8]){
      const pool=out.createLinearGradient(0,h*.08,0,h*.73);
      pool.addColorStop(0,'#ffdb9650');pool.addColorStop(1,'#ffb65505');
      out.fillStyle=pool;out.beginPath();out.moveTo(x-28,.08*h);out.lineTo(x+28,.08*h);out.lineTo(x+w*.18,.74*h);out.lineTo(x-w*.18,.74*h);out.fill();
      out.fillStyle='#12232e';out.fillRect(x-38,h*.08-8,76,12);out.fillStyle='#ffe2b0';out.fillRect(x-31,h*.08,62,4);
    }
    for(let i=-5;i<=5;i++){out.strokeStyle='#94acb72e';out.beginPath();out.moveTo(w*(.5+i*.1),h*.66);out.lineTo(w*(.5+i*.18),h);out.stroke()}
    out.fillStyle='#8aa6ad';out.fillRect(w*.3,h*.70,w*.4,3);
    if(['base-team-entry','base-serum-injection','base-fire-result','base-north-motion','base-orb-breach'].includes(phase)){
      const drop=phase==='base-orb-breach'?easedProgress((elapsed-1.1)/1.65):0;
      const top=h*(.53+.14*drop)+23;
      out.fillStyle='#102630';out.fillRect(w*.12,top,w*.465,14);
      out.fillStyle='#73909a';out.fillRect(w*.12,top,w*.465,3);
      for(const pos of [.236,.55]){
        out.fillStyle='#374f5b';out.fillRect(w*pos,top+14,14,Math.max(0,h*.66-top-14));
        out.fillStyle='#daa553';out.fillRect(w*pos,top+6,16,4);
      }
    }
    out.fillStyle='#112a34';out.fillRect(w*.32,h*.34,w*.32,h*.12);
    out.fillStyle='#081922';out.fillRect(w*.33,h*.35,w*.19,h*.10);
    const warning=phase==='base-north-motion'||phase==='base-orb-breach';
    out.strokeStyle=warning?'#ff986d':'#79bdca';out.lineWidth=2;out.beginPath();
    for(let i=0;i<48;i++){
      const signal=Math.sin(i*.4+runtime.cinematicTime*2)*.12+(i%16===7?-.8:i%16===8?.42:0);
      out.lineTo(w*(.34+i*.0036),h*(.40+signal*.038));
    }
    out.stroke();
    out.fillStyle='#ffcc88';out.font='bold '+Math.max(10,w*.014)+'px system-ui';out.fillText('R&D   /   02',w*.535,h*.41);
    out.restore();
    drawElephantBaseBlastDoor(out,rect,phase,elapsed);
  }
  const effectParticles=new Map();
  function drawCutsceneFireProjectile(out,start,target,elapsed,duration){
    if(elapsed<0||elapsed>=duration)return;
    out.save();root.FlameArtwork.drawStream(out,{x1:start.x,y1:start.y,x2:target.x,y2:target.y,life:duration-elapsed,max:duration,seed:0});out.restore();
  }
  function drawNativeBurst(out,actor,event,age,color,count,speed){
    if(age<0||age>.5)return;
    const key=actor.id+':'+event;
    if(!effectParticles.has(key)){
      let seed=[...key].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,17);
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      effectParticles.set(key,root.ParticleArtwork.createBurst(0,0,color,count,speed,random));
    }
    out.save();out.translate(actor.x*cutsceneViewportRect().width,actor.y*cutsceneViewportRect().height);out.scale(actor.scale,actor.scale);
    for(const source of effectParticles.get(key)){const particle=root.ParticleArtwork.at(source,age);if(particle.life>0)root.ParticleArtwork.draw(out,particle)}out.restore();
  }
  function baseIceshieldCutsceneState(phase,elapsed){return phase==='base-fire-break'?root.IceBaseAction.shieldState(elapsed):runtime.baseActors.find(actor=>actor.type==='iceshield').shieldMelted?'unshielded':'iceshieldIdle'}
  function drawNativeOrbDeath(out,actor,x,y,age){
    const duration=root.DestructionArtwork.duration();if(age<0||age>=duration)return;
    out.save();out.translate(x,y);out.scale(actor.scale,actor.scale);
    root.DestructionArtwork.draw(out,{x:0,y:0,tier:actor.tier,ghost:false,eaten:false,discovery:false,max:duration,life:duration-age},runtime.cinematicTime);out.restore();
  }
  function drawBaseFailedFreeze(out,rect,elapsed){
    const actor=runtime.baseActors.find(actor=>actor.id==='base-snowcap-one');
    const target={x:rect.width*.62+38,y:rect.height*.67-8},progress=(elapsed-.35)/.65;
    if(progress>0&&progress<1){
      const start={x:actor.x*rect.width,y:actor.y*rect.height-10};
      out.save();out.fillStyle='#dffcff';out.shadowColor='#8aeaff';out.shadowBlur=8;out.beginPath();out.arc(start.x+(target.x-start.x)*progress,start.y+(target.y-start.y)*progress,4,0,Math.PI*2);out.fill();out.restore();
    }
    if(elapsed>=1&&elapsed<1.7){
      const p=(elapsed-1)/.7;out.save();out.globalAlpha=1-p;out.strokeStyle='#ffe7ba';out.lineWidth=2;
      for(const offset of [-8,0,8]){out.beginPath();out.moveTo(target.x+offset,target.y+4);out.quadraticCurveTo(target.x+offset+5,target.y-8-p*8,target.x+offset-1,target.y-18-p*15);out.stroke()}
      out.restore();
    }
  }
  function drawElephantBaseFrozenActor(out,paint,actor,x,y,scale,progress=1){
    const freeze=Math.max(0,Math.min(1,progress));
    paint(captureGameplaySprite(drawElephant,{...actor,freezeWarmingRemaining:0,freezeFrostLife:0,freezeThawLife:0},150,1,0,runtime.cinematicTime),x,y,scale);
    // Reveal the gameplay ice with a clip so the shell and actor stay in proportion.
    if(!freeze||typeof root.drawCutsceneTowerFreeze!=='function')return;
    out.save();
    if(freeze<1){out.beginPath();out.rect(x-75*scale,y+(40-115*freeze)*scale,150*scale,115*freeze*scale);out.clip();out.globalAlpha=freeze}
    paint(captureGameplaySprite(root.drawCutsceneTowerFreeze,{...actor,kind:'elephant',sold:false,freezeWarmingRemaining:1,freezeFrostLife:0,freezeThawLife:0},150),x,y,scale);
    out.restore();
  }
  function baseSnowcapContainmentLayout(rect,index=0){
    const props=root.CutscenePresentation.baseProps(rect).cells[index],c=props.cell;
    return{x:c.left,y:c.top,w:c.width,h:c.height,window:{x:props.window.left,y:props.window.top,w:props.window.width,h:props.window.height}};
  }
  function baseSnowcapCapturePosition(rect,elapsed,ghostPosition,index=0){
    const layout=baseSnowcapContainmentLayout(rect,index),window=layout.window;
    const carried={x:ghostPosition.x+rect.width*.062,y:ghostPosition.y-rect.height*.072},stored={x:window.x+window.w*.5,y:window.y+window.h*.54};
    if(index===1){const p=Math.max(0,Math.min(1,(elapsed-1.2)/.82)),smooth=p*p*(3-2*p);return{x:rect.width*.91+(stored.x-rect.width*.91)*smooth,y:rect.height*.64+(stored.y-rect.height*.64)*smooth}}
    const entry=Math.max(0,Math.min(1,(elapsed-1.54)/.48)),smooth=entry*entry*(3-2*entry);
    const pickup=Math.max(0,Math.min(1,(elapsed-1.2)/.34)),start={x:rect.width*.83,y:rect.height*.61},held={x:start.x+(carried.x-start.x)*pickup,y:start.y+(carried.y-start.y)*pickup};
    return {x:held.x+(stored.x-held.x)*smooth,y:held.y+(stored.y-held.y)*smooth};
  }
  function drawBaseSnowcapContainment(out,rect,elapsed,layer,index=0){
    const {x,y,w,h,window}=baseSnowcapContainmentLayout(rect,index);
    const open=Math.max(0,Math.min(1,(elapsed-1.08)/.46)),closed=Math.max(0,Math.min(1,(elapsed-2.02)/.43));
    const aperture=open*(1-closed),bolt=Math.max(0,Math.min(1,(elapsed-2.48)/.35)),locked=bolt>=1;
    out.save();
    if(layer==='back'){
      out.fillStyle='#091820';out.fillRect(x-5,y+h-3,w+10,12);
      const metal=out.createLinearGradient(x,y,x+w,y+h);
      metal.addColorStop(0,'#668691');metal.addColorStop(.35,'#334e5c');metal.addColorStop(.7,'#152f3c');metal.addColorStop(1,'#496676');
      out.fillStyle=metal;out.strokeStyle='#7597a2';out.lineWidth=5;out.fillRect(x,y,w,h);out.strokeRect(x,y,w,h);
      out.fillStyle='#0a1c25';out.fillRect(window.x-3,window.y-3,window.w+6,window.h+6);
      out.fillStyle='#193742';out.fillRect(window.x,window.y,window.w,window.h);
      out.fillStyle='#c3eef2';out.font='800 8px Inter';out.textAlign='center';out.fillText('ORB CONTAINMENT',x+w/2,y+18);
    }else{
      out.save();out.translate(window.x,window.y);out.scale(1-aperture*.88,1);
      out.globalAlpha=.10;out.fillStyle='#b8f3ff';out.fillRect(0,0,window.w,window.h);out.globalAlpha=1;
      out.fillStyle='#e8fcff21';out.beginPath();out.moveTo(4,3);out.lineTo(39,3);out.lineTo(4,41);out.fill();
      out.strokeStyle='#98bec8';out.lineWidth=4;out.strokeRect(0,0,window.w,window.h);
      out.strokeStyle='#547782';out.lineWidth=3;
      for(const bx of [8,window.w-8]){out.beginPath();out.moveTo(bx,3);out.lineTo(bx,window.h-3);out.stroke()}
      out.restore();
      out.fillStyle='#a4bcc3';for(const hy of [window.y+12,window.y+window.h-20])out.fillRect(x+4,hy,10,9);
      out.fillStyle='#0b1e26';out.fillRect(x+w-14,y+h*.51,20,13);out.strokeStyle='#809ea8';out.lineWidth=2;out.strokeRect(x+w-14,y+h*.51,20,13);
      out.fillStyle='#b3c8cc';out.fillRect(x+w-3-bolt*10,y+h*.51+4,14,5);
      out.fillStyle=locked?'#80e6b5':'#d8a55f';out.fillRect(x+w-11,y+20,6,5);
      if(locked){out.fillStyle='#8ce6ba';out.font='800 8px Inter';out.textAlign='center';out.fillText('LOCKED',x+w/2,y+h-10)}
      actionBounds.push(root.CutscenePresentation.rect(x-8,y-4,w+20,h+20));
    }
    out.restore();
  }
  function elephantBaseHeaterState(phase,elapsed){
    if(phase==='base-heater-success')return elapsed<.48?'arming':'running';
    const ignition=phase==='base-heater-one'?[.32,.72]:phase==='base-heater-two'?[.42,.88]:[.46,.94];
    return elapsed<ignition[0]?'idle':elapsed<ignition[1]?'sputtering':'failed';
  }
  function drawBaseFrost(out,rect,phase,elapsed){
    const {heater}=root.CutscenePresentation.baseProps(rect),warm=phase==='base-heater-success'?Math.max(0,Math.min(1,(elapsed-.48)/3)):0;
    out.save();out.strokeStyle='#b7e6ee';out.lineWidth=2;out.globalAlpha=.65*(1-warm);
    for(const [dx,dy] of [[-70,35],[-30,48],[28,43]]){
      const x=heater.x+dx,y=heater.y+dy;out.beginPath();out.moveTo(x-12,y+5);out.lineTo(x,y);out.lineTo(x+13,y+3);out.moveTo(x,y);out.lineTo(x-2,y-10);out.stroke();
    }
    out.restore();
  }
  function drawElephantBaseHeater(out,rect,phase,elapsed){
    const stateName=elephantBaseHeaterState(phase,elapsed),scale=.84;
    const actor={kind:'support',towerType:'heater',towerId:-1,level:3,radius:1};
    const sprite=captureGameplaySprite(drawElephant,actor,150,1,0,runtime.cinematicTime);
    if(!sprite)throw runtime.lastRenderError||new Error('Heater sprite is not ready');
    const {x,y}=root.CutscenePresentation.baseProps(rect).heater;
    const brightness=stateName==='running'?1:stateName==='sputtering'?.48+.35*Math.max(0,Math.sin(elapsed*36)):stateName==='arming'?.45:.28;
    out.save();out.filter=`brightness(${brightness})`;
    out.drawImage(sprite,x-sprite.width*scale/2,y-sprite.height*scale/2,sprite.width*scale,sprite.height*scale);out.restore();
    actionBounds.push(root.CutscenePresentation.paintedBounds(sprite,x,y,scale));
    scene.dataset.heaterState=stateName;
  }
  function drawBaseSerumSyringe(out,x,y,p){
    out.save();out.translate(x+15,y+2);out.scale(.7,.7);syringe(out,0,0,.04,p,true);out.restore();
  }
  function drawElephantBase(out,rect,phase,elapsed){
    const paint=(sprite,x,y,scale=1)=>{if(!sprite)throw runtime.lastRenderError||new Error('Cutscene sprite is not ready');if(sprite){actionBounds.push(root.CutscenePresentation.paintedBounds(sprite,x,y,scale));const size=sprite.width*scale;out.drawImage(sprite,x-size/2,y-size/2,size,size)}};
    const underAttack=['base-snowcap-freeze','base-shield-defense','base-fire-break','base-fire-immunity','base-snowcap-defeat-one','base-snowcap-defeat-two'].includes(phase),injectionRoute=phase==='base-serum-injection'?ghostScoutInjectionRoute(rect,elapsed):null;
    const fireCue=root.IceBaseAction.fireCue(phase,elapsed),fireTarget=fireCue&&runtime.baseActors.find(actor=>actor.id===fireCue.targetId);
    const aim=fireTarget?Math.atan2(rect.height*(fireTarget.y-.67),rect.width*(fireTarget.x-.62)):0;
    if(runtime.firePosePhase!==phase){runtime.fireStartAngle=runtime.fireAngle||0;runtime.firePosePhase=phase}
    runtime.fireAngle=fireCue?runtime.fireStartAngle+(aim-runtime.fireStartAngle)*fireCue.turn:runtime.fireAngle||0;
    const fireTestElephant={kind:'elephant',towerType:'flame',facing:1,angle:runtime.fireAngle,recoil:fireCue?.recoil||0,attack:fireCue?.attack||0,walking:false};
    const scientist={kind:'elephant',towerType:'base',facing:1,angle:0,recoil:0,attack:0,walking:false};
    // Keep the Ghost Scout outside other actors' failure and freeze cleanup.
    const ghost={...GHOST_SCOUT_CUTSCENE_ACTOR,facing:1,angle:0,recoil:0,attack:phase.startsWith('base-heater')||phase==='fade'||phase==='base-serum-injection'&&!!injectionRoute?.injectionTravel?1:0,walking:phase==='base-ghost-rescue'||!!injectionRoute?.walking};
    const normalTestElephant={kind:'elephant',towerType:'base',facing:1,angle:0,recoil:0,attack:0,walking:false};
    const fireTransformationStartsAt=injectionRoute?.transformationStartsAt??2.35,fireTransformationSwapAt=injectionRoute?.transformationSwapAt??2.75;
    // Keep separate actors so the normal test subject cannot show fire before transformation.
    const testSubject=phase==='base-serum-injection'&&elapsed<fireTransformationSwapAt?normalTestElephant:fireTestElephant;
    const iceshieldState=baseIceshieldCutsceneState(phase,elapsed);
    if(scene&&isElephantBasePhase(phase))scene.dataset.iceshieldState=iceshieldState;
    if(phase==='base-serum-injection'){
      const tray=baseSerumTrayLayout(rect);
      out.save();out.fillStyle='#17313a';out.strokeStyle='#83aab3';out.lineWidth=2;
      out.fillRect(tray.x,tray.y,tray.width,tray.height);out.strokeRect(tray.x,tray.y,tray.width,tray.height);out.restore();
      if(elapsed<injectionRoute.takeSyringeAt)drawBaseSerumSyringe(out,tray.x+tray.width/2,tray.y-10,0);
    }
    const entryProgress=easedProgress((elapsed-.7)/1.6);
    const ghostPosition=elephantBaseGhostPosition(rect,phase,elapsed);
    if(phase==='base-team-entry')ghost.walking=entryProgress>0&&entryProgress<1;
    if(phase.startsWith('base-heater')){
      const press=easedProgress(elapsed/.36)*(1-easedProgress((elapsed-.5)/.36));
      ghostPosition.x+=12*press;ghost.attack=press>.3?1:0;
    }
    if(phase==='base-fire-result'){
      const ready=easedProgress(elapsed/.5)*(1-easedProgress((elapsed-1.1)/.4));
      fireTestElephant.attack=ready>.3?1:0;fireTestElephant.recoil=.8*ready;
      const tip=root.FlameArtwork.trunkTip({...fireTestElephant,x:75,y:75},runtime.cinematicTime);
      drawCutsceneFireProjectile(out,{x:rect.width*.66+(tip.x-75)*BASE_TEST_ELEPHANT_SCALE,y:rect.height*.65+(tip.y-75)*BASE_TEST_ELEPHANT_SCALE},{x:rect.width*.88,y:rect.height*.61},elapsed-.52,.62);
    }
    const ghostSprite=captureGameplaySprite(drawElephant,ghost,150,1,0,runtime.cinematicTime);
    out.save();if(phase==='base-team-entry')out.globalAlpha=easedProgress(elapsed/.7);paint(ghostSprite,ghostPosition.x,ghostPosition.y,.94);out.restore();recordSpeaker(GHOST_SCOUT_CUTSCENE_ACTOR.id,ghostSprite,ghostPosition.x,ghostPosition.y,.94);
    const entry=phase==='base-team-entry',briefing=phase==='base-serum-injection';
    if(entry||briefing||['base-fire-result','base-north-motion','base-orb-breach'].includes(phase)){
      const lineUp=phase==='base-orb-breach'?easedProgress((elapsed-1.1)/1.65):0;
      for(const [i,station] of [.30,.42,.52].entries()){
        const p=entry?easedProgress((elapsed-.55-(2-i)*.52)/1.9):1;
        const actor={...scientist,walking:p<1};
        const x=rect.width*(.13+(station-.13)*p),y=rect.height*(.53+.14*lineUp);
        out.save();out.globalAlpha=Math.min(1,p*9);
        paint(captureGameplaySprite(drawElephant,actor,150,1,0,runtime.cinematicTime),x,y,.9);
        out.restore();
      }
      const walkIn=entry?easedProgress((elapsed-.45)/2.65):1;
      const subject=entry?normalTestElephant:briefing?testSubject:fireTestElephant;
      subject.walking=walkIn<1||lineUp>0&&lineUp<1;
      out.save();out.globalAlpha=Math.min(1,walkIn*10);
      paint(captureGameplaySprite(drawElephant,subject,150,1,0,runtime.cinematicTime),rect.width*(.13+.53*walkIn-.04*lineUp),rect.height*(.65+.02*lineUp),BASE_TEST_ELEPHANT_SCALE);
      out.restore();
      if(phase==='base-serum-injection'&&injectionRoute?.syringeVisible){
        const carry=scientistCarryPose(rect,elapsed,ghost);
        const tray=baseSerumTrayLayout(rect),lift=easedProgress((elapsed-injectionRoute.takeSyringeAt)/.18);
        const center=routePoint({x:tray.x+tray.width/2,y:tray.y-10},carry,lift);
        out.save();out.globalAlpha=1-easedProgress((elapsed-injectionRoute.injectionEndAt-.17)/.18);
        drawBaseSerumSyringe(out,center.x,center.y,injectionRoute.injectionProgress);out.restore();
      }
      if(phase==='base-serum-injection'&&elapsed>=fireTransformationStartsAt&&elapsed<fireTransformationSwapAt){const t=(elapsed-fireTransformationStartsAt)/(fireTransformationSwapAt-fireTransformationStartsAt);
        out.save();out.globalAlpha=easedProgress(t);paint(captureGameplaySprite(drawElephant,fireTestElephant,150,1,0,runtime.cinematicTime),rect.width*.66,rect.height*.65,BASE_TEST_ELEPHANT_SCALE);out.restore()}
    }
    if(underAttack){
      for(const [index,x] of [.30,.42,.52].entries()){
        const freezeProgress=phase==='base-snowcap-freeze'?baseFreezeProgress(elapsed,index):1;
        drawElephantBaseFrozenActor(out,paint,scientist,rect.width*x,rect.height*.67,.9,freezeProgress);
      }
      paint(captureGameplaySprite(drawElephant,fireTestElephant,150,1,0,runtime.cinematicTime),rect.width*.62,rect.height*.67,BASE_TEST_ELEPHANT_SCALE);
    }
    const captureScene=phase==='base-ghost-rescue'||phase.startsWith('base-heater')||phase==='fade';
    const containmentTime=phase==='base-ghost-rescue'?elapsed:3.4;
    if(captureScene)for(const index of [0,1])drawBaseSnowcapContainment(out,rect,containmentTime,'back',index);
    for(const actor of runtime.baseActors){
      if(actor.state==='waiting'||phase==='base-orb-breach'&&actor.entry===0)continue;
      const eventCue=root.IceBaseAction.fireCue(phase,elapsed),isTarget=eventCue?.targetId===actor.id;
      if(isTarget){
        const age=elapsed-eventCue.impactAt;
        if(actor.type==='iceshield'){
          drawNativeBurst(out,actor,'melt',age,'#b7f4ff',13,62);drawNativeBurst(out,actor,'melt-impact',age,'#d7fbff',10,55);
        }else{
          drawNativeBurst(out,actor,'fire-impact',age,'#ff8a32',8,72);
          drawNativeBurst(out,actor,'death',elapsed-eventCue.deathAt,OrbProgression.TIERS[actor.tier].visual.accent,22,150);
        }
      }
      if(actor.state==='defeated')continue;
      if((actor.id==='base-snowcap-survivor'||actor.id==='base-iceshield')&&captureScene){
        const position=baseSnowcapCapturePosition(rect,containmentTime,ghostPosition,actor.type==='iceshield'?1:0);
        actor.x=position.x/rect.width;actor.y=position.y/rect.height;
      }
      const age=isTarget?elapsed-eventCue.impactAt:Infinity;
      const entity={id:actor.id,special:false,tier:actor.tier,roll:0,hp:100,maxHp:100,
        ...(actor.type==='snowcap'?{snowCovered:true,flameBurns:actor.state==='burning'?[{remaining:5}]:[]}:{iceShieldHits:actor.shieldMelted?0:2,iceShieldMaxHits:2,iceShieldMeltLife:Math.max(0,.9-age)}),hit:Math.max(0,.16-age)};
      const x=actor.x*rect.width,y=actor.y*rect.height;
      if(actor.state==='dying')drawNativeOrbDeath(out,actor,x,y,elapsed-eventCue.deathAt);
      else {
        out.save();
        if(phase==='base-orb-breach')out.globalAlpha=actor.entry;
        paint(captureGameplaySprite(drawBall,entity,150,1,0,runtime.cinematicTime),x,y,actor.scale);out.restore();
      }
    }
    if(fireCue&&fireTarget){
      const scale=BASE_TEST_ELEPHANT_SCALE,local=root.FlameArtwork.trunkTip({...fireTestElephant,x:75,y:75},runtime.cinematicTime);
      const start={x:rect.width*.62+(local.x-75)*scale,y:rect.height*.67+(local.y-75)*scale};
      drawCutsceneFireProjectile(out,start,{x:fireTarget.x*rect.width,y:fireTarget.y*rect.height},elapsed-fireCue.fireAt,fireCue.flight,true);
    }
    if(phase==='base-fire-immunity')drawBaseFailedFreeze(out,rect,elapsed);
    if(captureScene)for(const index of [0,1])drawBaseSnowcapContainment(out,rect,containmentTime,'front',index);
    // Draw the heater last so the plinth cannot hide its housing or feet.
    if(phase.startsWith('base-heater')||phase==='fade')drawElephantBaseHeater(out,rect,phase==='fade'?'base-heater-success':phase,phase==='fade'?3.4:elapsed);
    if(captureScene){
      const props=root.CutscenePresentation.baseProps(rect);
      const compact=rect.width<600;
      const row=compact?props.work.y:rect.height*.78;
      const positions=compact?[props.work.x-146,props.work.x-77]:[rect.width*.25,rect.width*.41];
      for(const x of positions){
        if(x<30)continue;
        paint(captureGameplaySprite(drawElephant,scientist,150,1,0,runtime.cinematicTime),x,row,.84);
      }
      if(phase!=='base-ghost-rescue')drawBaseFrost(out,rect,phase==='fade'?'base-heater-success':phase,phase==='fade'?3.4:elapsed);
    }
    if(captureScene){
      const props=root.CutscenePresentation.baseProps(rect);
      root.CutscenePresentation.frameGroup(scene,phase==='base-ghost-rescue'?props.captureBounds:props.bounds);
      if(phase.startsWith('base-heater')){
        const actor=actorBounds.get(GHOST_SCOUT_CUTSCENE_ACTOR.id);
        if(actor){
          const b=actor.bounds;
          actor.bounds=root.CutscenePresentation.rect(b.left,b.top,b.width,Math.max(b.height,props.heater.y+44-b.top));
        }
      }
    }
  }
  function updateChamberArtwork(){
    for(const [index,node] of [...(scene.querySelectorAll?.('.ice-chambers > .ice-chamber .chamber-orb')||[])].entries()){
      const tier=[1,2,3,10,9][index];
      if(tier===undefined)continue;
      const phase=scene.dataset.phase;
      if(!isRefinementPhase(phase)&&!isOutdoorTestPhase(phase)&&!isElephantBasePhase(phase)&&runtime.trialSubjects[['failed-one','failed-two','failed-three'][index]]!=='failed'){
        const bounds=sceneNodeBounds(node);if(bounds?.width)actionBounds.push(bounds);
      }
      let art=node.querySelector('canvas');
      if(!art){art=document.createElement('canvas');art.width=art.height=180;node.appendChild(art);node.classList.add('gameplay-orb-art')}
      if(art.dataset.renderedTier===String(tier))continue;
      const sprite=captureGameplaySprite(drawBall,{special:false,tier,roll:0,hp:100,maxHp:100},150,2,0,runtime.cinematicTime);
      if(!sprite)throw runtime.lastRenderError||new Error('Sample orb sprite is not ready');
      if(sprite){const out=art.getContext('2d');out.clearRect(0,0,180,180);root.CutscenePresentation.fit(out,sprite,90,90,174);art.dataset.renderedTier=String(tier)}
    }
  }
  function drawOpeningCharactersFrame(){
    if(!characterCanvas?.getContext||!scene)return;
    lockSurvivorTransforms();
    actionBounds=[];
    if(scene.dataset.location==='laboratory')updateChamberArtwork();
    const rect=cutsceneViewportRect(),ratio=Math.min(2,Math.max(1,root.devicePixelRatio||1));
    characterFrameCanvas=characterFrameCanvas||document.createElement('canvas');injectionFrameCanvas=injectionFrameCanvas||document.createElement('canvas');backgroundFrameCanvas=backgroundFrameCanvas||document.createElement('canvas');
    const out=prepareFrame(characterFrameCanvas,rect,ratio),backgroundOut=prepareFrame(backgroundFrameCanvas,rect,ratio);
    prepareFrame(injectionFrameCanvas,rect,ratio);
    const phase=scene.dataset.phase||'',outdoors=isOutdoorTestPhase(phase),elephantBase=isElephantBasePhase(phase),size=150;
    scene.dataset.scientistMoveState=refinementScientistMoveState(phase,runtime.elapsed);
    if(scene.dataset.location==='laboratory'){
      const test=injectionPhaseData(phase),finished=runtime.elapsed>=INJECTION_COMPLETE_AT;
      const status=!test?'READY':!finished?'TESTING':phase.startsWith('failed')||test.result==='failed'?'FAILED':'STABLE';
      if(scene.dataset.result!==status){scene.dataset.result=status;const monitor=scene.querySelector?.('.ice-monitor');if(monitor?.dataset)monitor.dataset.status=status}
    }
    if(phase==='arrival'||outdoors)drawExpanse(backgroundOut,rect,phase==='arrival');
    if(phase==='arrival')return;
    const outdoorShot=root.CutscenePresentation.outdoorLayout(rect);
    const scientist=outdoors?outdoorShot.scientist:scientistPosition(rect,phase,runtime.elapsed);
    const scientistOrbEntity={...SCIENTIST_ORB_ENTITY,special:false,roll:0,hp:100,maxHp:100};
    const shieldTest=phase==='shield-hit-one'||phase==='shield-hit-two';
    const shieldImpactAt=phase==='shield-hit-one'?OUTDOOR_TEST_TIMING.shield.firstImpactAt:phase==='shield-hit-two'?OUTDOOR_TEST_TIMING.shield.secondImpactAt:Infinity;
    const shieldHits=phase==='shield-hit-one'?(runtime.elapsed<shieldImpactAt?2:1):phase==='shield-hit-two'?(runtime.elapsed<shieldImpactAt?1:0):2;
    const shieldCrackLife=phase==='shield-hit-one'&&runtime.elapsed>=shieldImpactAt ? .42 : phase==='shield-hit-two'&&runtime.elapsed>=shieldImpactAt ? Math.max(0,.62-(runtime.elapsed-shieldImpactAt)) : 0;
    const tierTen={special:false,tier:10,roll:0,hp:100,maxHp:100,iceShieldHits:shieldHits,iceShieldMaxHits:2,iceShieldImpactLife:shieldCrackLife,iceShieldCrackLife:shieldCrackLife};
    const tierTenBase={special:false,tier:10,roll:0,hp:100,maxHp:100};
    const tierNine={special:false,tier:9,roll:0,hp:100,maxHp:100,snowCovered:true,snowAttackFlash:phase==='freeze-test'&&runtime.elapsed>=OUTDOOR_TEST_TIMING.snow.prepareAt&&runtime.elapsed<OUTDOOR_TEST_TIMING.snow.impactAt?.45:0};
    const tierNineBase={special:false,tier:9,roll:0,hp:100,maxHp:100};
    const tierTenState=runtime.trialSubjects['tier-ten']||'untested',tierNineState=runtime.trialSubjects['tier-nine']||'untested';
    out.setTransform(ratio,0,0,ratio,0,0);out.clearRect(0,0,rect.width,rect.height);
    const paint=(sprite,x,y,displayScale=1)=>{if(!sprite)throw runtime.lastRenderError||new Error('Cutscene sprite is not ready');if(sprite){actionBounds.push(root.CutscenePresentation.paintedBounds(sprite,x,y,displayScale));const drawSize=sprite.width*displayScale;out.drawImage(sprite,x-drawSize/2,y-drawSize/2,drawSize,drawSize)}};
    if(elephantBase){
      const stage=baseStage(rect,phase),scale=Math.min(rect.width/stage.width,rect.height/stage.height);
      const dx=(rect.width-stage.width*scale)/2,dy=(rect.height-stage.height*scale)/2;
      for(const layer of [backgroundOut,out]){layer.save();layer.translate(dx,dy);layer.scale(scale,scale)}
      drawElephantBaseEnvironment(backgroundOut,stage,phase,runtime.elapsed);
      drawElephantBase(out,stage,phase,runtime.elapsed);
      for(const layer of [backgroundOut,out])layer.restore();
      if(scale!==1){
        const project=b=>root.CutscenePresentation.rect(dx+b.left*scale,dy+b.top*scale,b.width*scale,b.height*scale);
        actionBounds=actionBounds.map(project);
        const speaker=actorBounds.get(GHOST_SCOUT_CUTSCENE_ACTOR.id);
        if(speaker)speaker.bounds=project(speaker.bounds);
      }
      return;
    }
    const sharedChamber=syncSurvivorChamberDimensions(rect),labTierTen=injectionTargetPosition(rect,'shield-create'),labTierNine=injectionTargetPosition(rect,'snow-create');
    const outdoorSnow=outdoorShot.nearOrb;
    const outdoorShield=outdoorShot.farOrb;
    const elephantPosition=outdoorShot?.elephant||{x:rect.width*.29,y:rect.height*.70};
    const activeTestOrb=shieldTest?outdoorShield:outdoorSnow,elephantFacing=activeTestOrb.x>=elephantPosition.x?1:-1;
    const {windupDuration,projectileDuration}=OUTDOOR_TEST_TIMING.shield,windupStart=shieldImpactAt-projectileDuration-windupDuration,projectileStart=shieldImpactAt-projectileDuration;
    const windingUp=shieldTest&&runtime.elapsed>=windupStart&&runtime.elapsed<projectileStart,firing=shieldTest&&runtime.elapsed>=projectileStart&&runtime.elapsed<=shieldImpactAt,windupProgress=windingUp?Math.max(0,Math.min(1,(runtime.elapsed-windupStart)/windupDuration)):0;
    const elephant={kind:'elephant',towerType:'base',sold:false,facing:outdoors?elephantFacing:1,angle:0,recoil:firing?.9:windupProgress*.9,walking:false,attack:windingUp||firing?1:0,behavior:'home'};
    if(phase==='freeze-result'||phase==='freeze-test'&&runtime.elapsed>=OUTDOOR_TEST_TIMING.snow.impactAt){elephant.freezeWarmingRemaining=1;elephant.freezeFrostLife=1}
    const tierTenTarget=outdoors?outdoorShield:labTierTen,tierNineTarget=outdoors?outdoorSnow:labTierNine;
    const paintChamberOrb=(sprite,x,y)=>{if(!sprite)throw runtime.lastRenderError||new Error('Chamber orb sprite is not ready');paint(sprite,x,y,Math.max(.1,sharedChamber.orbDiameter*5/sprite.width))};
    const paintTestOrb=(sprite,x,y)=>{
      if(outdoors)return paint(sprite,x,y,1);
      const changing=(phase==='shield-create'&&x===tierTenTarget.x)||(phase==='snow-create'&&x===tierNineTarget.x);
      const growth=easedProgress((runtime.elapsed-INJECTION_COMPLETE_AT)/.65);
      if(!changing||runtime.elapsed<INJECTION_COMPLETE_AT||growth>=1)return paintChamberOrb(sprite,x,y);
      const base=phase==='shield-create'?tierTenBase:tierNineBase;
      paintChamberOrb(captureGameplaySprite(drawBall,base,size,1,0,runtime.cinematicTime),x,y);
      out.save();out.globalAlpha=growth;paintChamberOrb(sprite,x,y);out.restore();
    };
    const paintRefinementSubjects=()=>{
      if(!isRefinementPhase(phase))return;
      const batch=refinementBatchForPhase(phase);
      if(!batch)return;
      for(const definition of REFINEMENT_SUBJECTS.filter(subject=>subject.batch===batch)){
        const subjectState=runtime.refinementSubjects[definition.id]||'untested';
        const chamber=scene.querySelector?.(`.ice-chambers .ice-chamber:nth-child(${definition.slot+1})`),stand=chamber?.querySelector?.('i'),bounds=sceneNodeBounds(chamber),standBounds=sceneNodeBounds(stand);
        if(!bounds?.width||!standBounds?.top)continue;
        const x=bounds.left+bounds.width/2,y=standBounds.top-sharedChamber.orbDiameter/2-2;
        const mutation=subjectState==='survivedSnowCap'?{snowCovered:true}:subjectState==='survivedIceShield'?{iceShieldHits:2,iceShieldMaxHits:2}:{};
        const sampleOrbEntity={id:`sampleOrbEntity-${definition.id}`,special:false,tier:definition.tier,roll:0,hp:100,maxHp:100,...mutation};
        // Scale only the failed sample so neither its chamber nor its siblings deform.
        const failurePhase=REFINEMENT_INJECTION_PHASES[phase],isActiveFailure=failurePhase?.subject===definition.id&&failurePhase.result==='failed'&&runtime.elapsed>=INJECTION_COMPLETE_AT;
        const failureProgress=isActiveFailure?Math.max(0,Math.min(1,(runtime.elapsed-INJECTION_COMPLETE_AT)/1.5)):0;
        const sprite=captureGameplaySprite(drawBall,sampleOrbEntity,size,1,0,runtime.cinematicTime);
        const failed=subjectState==='failed'||isActiveFailure,scale=isActiveFailure&&failureProgress<.72?1+Math.sin(Math.min(1,failureProgress/.55)*Math.PI)*.12:failed?.72:1;
        const entering=(phase==='refinement-batch-one-prep'||phase==='refinement-batch-two-prep'||phase==='refinement-final-prep')?Math.min(1,runtime.elapsed/.65):1;
        out.save();out.globalAlpha=(failed?.28:1)*entering;
        const diameter=sharedChamber.orbDiameter;
        const displayedScale=Math.max(.1,diameter*5/sprite.width)*scale;
        if(definition.id===phase&&Object.keys(mutation).length&&runtime.elapsed<3.32){
          paint(captureGameplaySprite(drawBall,{special:false,tier:definition.tier,roll:0,hp:100,maxHp:100},size),x,y,displayedScale);
          out.globalAlpha=easedProgress((runtime.elapsed-2.85)/.47);
        }
        paint(sprite,x,y+(failed?diameter*.19:0),displayedScale);out.restore();
      }
    };
    const scientistVisible=phase!=='arrival';
    if(outdoors){
      out.save();out.fillStyle='#305b7342';
      for(const pos of [outdoorSnow,outdoorShield,scientist]){
        const radius=pos===scientist?Math.min(90,rect.width*.08):19;
        out.beginPath();out.ellipse(pos.x,pos.y+radius*1.3,radius*.92,radius*.2,0,0,Math.PI*2);out.fill();
      }
      out.restore();
    }
    // Capture the Platinum Ring Orb as one layer to preserve ring occlusion.
    if(scientistVisible){const ringTime=runtime.scientistRingTime*SCIENTIST_RING_TIME_SCALE+Math.PI/4/1.8,sprite=captureGameplaySprite(drawBall,scientistOrbEntity,size,PLATINUM_CUTSCENE_SCALE,Math.PI/4,ringTime);const scale=outdoors?Math.min(1,rect.width/1060,rect.height/590):Math.min(94,rect.width*.103,rect.height*.15)/126;paint(sprite,scientist.x,scientist.y,scale);recordSpeaker(SCIENTIST_ORB_ENTITY.id,sprite,scientist.x,scientist.y,scale)}
    if(!isRefinementPhase(phase)&&tierTenState!=='failed')paintTestOrb(captureGameplaySprite(drawBall,tierTenState==='survivedIceShield'?tierTen:tierTenBase,size,1,0,runtime.cinematicTime),tierTenTarget.x,tierTenTarget.y);
    if(!isRefinementPhase(phase)&&tierNineState!=='failed')paintTestOrb(captureGameplaySprite(drawBall,tierNineState==='survivedSnowCap'?tierNine:tierNineBase,size),tierNineTarget.x,tierNineTarget.y);
    paintRefinementSubjects();
    if(outdoors){
      const freezeProgress=phase==='freeze-result'?1:phase==='freeze-test'?Math.max(0,Math.min(1,(runtime.elapsed-OUTDOOR_TEST_TIMING.snow.impactAt)/.65)):0;
      drawElephantBaseFrozenActor(out,paint,elephant,elephantPosition.x,elephantPosition.y,1.1,freezeProgress);
      drawOutdoorRecorder(out,scientist,runtime.elapsed);
      drawOutdoorTestEffects(out,phase,runtime.elapsed,outdoorSnow,outdoorShield,elephantPosition);
    }
    drawOpeningInjection(rect,ratio,phase);
    if(outdoors)root.CutscenePresentation.frameGroup(scene,outdoorShot.bounds);
    else if(injectionPhaseData(phase)){
      const layer=scene.querySelector?.(':scope > .cutscene-camera');
      const t=runtime.elapsed;
      if(layer?.style&&!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        const focus=injectionTargetPosition(rect,phase),approach=easedProgress((t-.55)/.85);
        const zoom=1+(rect.width<600?.035:.105)*easedProgress(t/.52)* (1-easedProgress((t-2.14)/.68));
        const point=routePoint(injectionTablePosition(rect,phase),focus,approach);
        layer.style.transform='translate('+point.x*(1-zoom)+'px,'+point.y*(1-zoom)+'px) scale('+zoom+')';
      }
    }
  }
  function drawOpeningCharacters(){
    try{
      nextSurface=0;
      try{drawOpeningCharactersFrame()}finally{nextSurface=-1}
      commitFrame(backgroundCanvas,backgroundFrameCanvas);commitFrame(characterCanvas,characterFrameCanvas);commitFrame(injectionCanvas,injectionFrameCanvas);
      runtime.renderReady=true;runtime.displayedPhase=scene?.dataset.phase;runtime.lastRenderError=null;
      if(scene)delete scene.dataset.renderPending;
    }catch(error){
      runtime.renderReady=false;runtime.lastRenderError=error;
      if(scene&&runtime.displayedPhase!==scene.dataset.phase)scene.dataset.renderPending='true';
      const key=(scene?.dataset.phase||'')+':'+error.message;
      if(runtime.reportedRenderError!==key){runtime.reportedRenderError=key;console.error('[Ice opening] Frame not ready; retaining last complete artwork.',scene?.dataset.phase,error)}
      return false;
    }
    positionCutsceneDialogue();return true;
  }
  function cloneForCutscene(value){
    if(value==null)return null;
    try{return typeof structuredClone==='function'?structuredClone(value):JSON.parse(JSON.stringify(value))}catch{return null}
  }
  function captureReturnState(){
    const mapSelectionOpen=!!mapSelectionModal&&!mapSelectionModal.classList.contains('hidden'),difficultyOpen=!!difficultyModal&&!difficultyModal.classList.contains('hidden');
    // Remember the covered screen without replacing playable run state.
    return{screen:mapSelectionOpen?'map-select':difficultyOpen?'difficulty-select':'game',mapSelectionOpen,difficultyOpen,paused:!!state?.paused,activeMapId:root.GameContent?.activeMap?.id||null,activeRun:state?.difficultyLocked?cloneForCutscene(state):null};
  }
  function restoreReturnState(returnState){
    if(state)state.paused=!!returnState?.paused;
    if(returnState?.mapSelectionOpen)mapSelectionModal?.classList.remove('hidden');
    if(returnState?.difficultyOpen)difficultyModal?.classList.remove('hidden');
  }
  function finishIceOpening(){
    if(!runtime.active)return;
    const returnState=runtime.returnState;
    clearOwnedCanvases();surfaces.length=0;effectParticles.clear();actorBounds.clear();actionBounds=[];runtime.displayedPhase=null;runtime.pickup=null;
    runtime.active=false;runtime.paused=false;runtime.cutsceneState=null;root.iceOpeningCutsceneState=null;runtime.playbackSpeed=1;root.cutscenePlaybackSpeed=1;setCutsceneMenuOpen(false);updateCutscenePauseUI();scene?.removeAttribute('data-cutscene-paused');clearPhaseDialogue();updateCutscenePlaybackSpeedUI();if(!runtime.replay)markViewed();modal?.classList.add('hidden');scene?.removeAttribute('data-replaying');
    restoreReturnState(returnState||{paused:runtime.previousPaused});runtime.returnState=null;
    updateUI?.();
  }
  function startIceMapOpeningCutscene({replay=false,returnState}={}){
    // Campaign playback requires an Ice Map run; card replays can cover other maps.
    if(runtime.active||(!replay&&root.GameContent?.activeMap?.id!==MAP_ID))return false;
    runtime.active=true;runtime.paused=false;runtime.replay=!!replay;runtime.returnState=returnState||captureReturnState();runtime.cutsceneState={mode:'cutscene',cutsceneId:'ice-map-opening',returnScreen:runtime.returnState.screen};root.iceOpeningCutsceneState=runtime.cutsceneState;runtime.previousPaused=!!state?.paused;runtime.lastError=null;runtime.lastRenderError=null;runtime.reportedRenderError=null;runtime.cinematicTime=0;runtime.playbackSpeed=1;root.cutscenePlaybackSpeed=1;
    try{
      if(state)state.paused=true;
      // Reveal before reading canvas dimensions; display:none has no usable bounds.
      mapSelectionModal?.classList.add('hidden');difficultyModal?.classList.add('hidden');modal?.classList.remove('hidden');
      if(scene){scene.dataset.replaying=runtime.replay?'true':'false';scene.dataset.syringesUsed='0';scene.dataset.refinementSyringesUsed='0';scene.dataset.cutscenePaused='false';runtime.usedSyringeIds=new Set();effectParticles.clear();runtime.baseActors=root.IceBaseAction.createActors();runtime.fireAngle=0;runtime.fireStartAngle=0;runtime.firePosePhase=null;resetTrialSubjects();resetRefinementSubjects();void scene.offsetWidth}updateCutscenePauseUI();setCutsceneMenuOpen(false);observeCutsceneAnimations();updateCutscenePlaybackSpeedUI();
      runtime.scientistRingTime=0;setPhase(0);skip?.focus?.();return true;
    }catch(error){
      runtime.active=false;runtime.cutsceneState=null;root.iceOpeningCutsceneState=null;runtime.lastError=error;modal?.classList.add('hidden');restoreReturnState(runtime.returnState);runtime.returnState=null;console.error('[Ice opening] Failed to start.',error);return false;
    }
  }
  function updateIceOpening(dt){
    if(!runtime.active||runtime.paused)return;
    if(runtime.renderReady===false&&!drawOpeningCharacters())return;
    const realDelta=Math.max(0,dt)/Math.max(1,state?.gameSpeed||1);
    const cutsceneDelta=realDelta*effectiveCutsceneSpeed();
    runtime.scientistRingTime+=realDelta*runtime.playbackSpeed;
    runtime.elapsed+=cutsceneDelta;runtime.cinematicTime+=cutsceneDelta;syncCutsceneAnimationPlaybackRate();
    const phase=ICE_OPENING_SCENES[runtime.index]?.id;
    const phaseData=ICE_OPENING_SCENES[runtime.index];
    if(injectionPhaseData(phase)&&runtime.elapsed>=.45&&!scene?.dataset.activeSyringeId)selectCutsceneSyringe(phase);
    if(phase&&injectionPhaseData(phase)&&runtime.elapsed>=INJECTION_COMPLETE_AT&&scene)scene.dataset.injectionComplete='true';
    root.IceBaseAction.advance(runtime.baseActors,phase,runtime.elapsed);
    updateTrialSubjectStates(phase);
    updateRefinementSubjectStates(phase);
    updatePhaseDialogue(phaseData);
    if(!drawOpeningCharacters())return;
    while(runtime.active&&runtime.elapsed>=ICE_OPENING_SCENES[runtime.index].duration){
      if(!root.IceBaseAction.complete(runtime.baseActors,ICE_OPENING_SCENES[runtime.index].id,runtime.elapsed)||!outdoorResultHoldComplete(ICE_OPENING_SCENES[runtime.index].id)||!updatePhaseDialogue(ICE_OPENING_SCENES[runtime.index])||(ICE_OPENING_SCENES[runtime.index].id==='base-serum-injection'&&!baseSerumInjectionComplete()))break;
      runtime.elapsed-=ICE_OPENING_SCENES[runtime.index].duration;
      if(runtime.index>=ICE_OPENING_SCENES.length-1){finishIceOpening();break}
      setPhase(runtime.index+1);
    }
  }
  root.captureCutsceneGameplaySprite=captureGameplaySprite;
  root.drawCutsceneSyringe=syringe;
  if(root.__ELEPHANT_TEST_MODE__)root.IceBaseCutsceneTestHooks={frame:drawOpeningCharacters,phase:setPhase,render:drawElephantBase,heater:drawElephantBaseHeater,heaterState:elephantBaseHeaterState,route:ghostScoutInjectionRoute,carry:scientistCarryPose,tray:baseSerumTrayLayout,freeze:baseFreezeProgress,testBodyScale:BASE_TEST_ELEPHANT_SCALE,capturePosition:baseSnowcapCapturePosition,cellLayout:baseSnowcapContainmentLayout,cell:drawBaseSnowcapContainment};
  root.startIceMapOpeningCutscene=startIceMapOpeningCutscene;
  root.playIceOpeningCutscene=startIceMapOpeningCutscene;
  root.finishIceOpeningCutscene=finishIceOpening;
  root.setIceOpeningCutscenePlaybackSpeed=setCutscenePlaybackSpeed;
  root.setIceOpeningCutscenePaused=setCutscenePaused;
  root.setIceOpeningCutsceneMenuOpen=setCutsceneMenuOpen;
  root.iceOpeningCutsceneRuntime=runtime;
  skip?.addEventListener('click',finishIceOpening);
  pauseButton?.addEventListener('click',()=>setCutscenePaused(!runtime.paused));
  cutsceneMenuToggle?.addEventListener('click',()=>setCutsceneMenuOpen(!cutsceneMenu?.classList.contains?.('open')));
  scene?.addEventListener('pointerdown',event=>{if(runtime.active&&cutsceneMenu?.classList.contains?.('open')&&!cutsceneMenu?.contains?.(event.target))setCutsceneMenuOpen(false)});
  cutsceneSpeedButtons.forEach(button=>button.addEventListener('click',()=>setCutscenePlaybackSpeed(button.dataset.cutsceneSpeed)));

  const setDifficultyOpeningBase=setRunDifficulty;
  setRunDifficulty=function(key){
    const wasLocked=!!state?.difficultyLocked,result=setDifficultyOpeningBase(key);
    if(!wasLocked&&state?.difficultyLocked&&state.wave===0&&!hasViewed())startIceMapOpeningCutscene({replay:false});
    return result;
  };

  const updateOpeningBase=update;
  update=function(dt){if(runtime.active){updateIceOpening(dt);return}return updateOpeningBase(dt)};

  let replayNoticeTimer=0;
  function showReplayNotice(message){
    if(!replayNotice)return;
    replayNotice.textContent=message;replayNotice.classList.remove('hidden');clearTimeout(replayNoticeTimer);replayNoticeTimer=setTimeout(()=>replayNotice.classList.add('hidden'),3200);
  }
  function startReplayFromControl(){
    try{
      const started=startIceMapOpeningCutscene({replay:true,returnState:captureReturnState()});
      if(!started){if(runtime.lastError){console.error('[Ice opening replay] Failed to start.',runtime.lastError);showReplayNotice('OPENING REPLAY COULD NOT START.')}else{console.error('[Ice opening replay] Cutscene is already active.');showReplayNotice('OPENING REPLAY IS ALREADY PLAYING.');}}
      return started;
    }catch(error){console.error('[Ice opening replay] Failed to start.',error);showReplayNotice('OPENING REPLAY COULD NOT START.');return false}
  }
  function installReplayButton(){
    const card=document.querySelector('.map-card.frozen'),copy=card?.querySelector('.map-card-copy');
    if(!copy||copy.querySelector?.('[data-action="replay-ice-opening"]'))return;
    const button=document.createElement('button');button.type='button';button.dataset.action='replay-ice-opening';button.textContent='REPLAY OPENING';button.className='replay-ice-opening';button.disabled=false;copy.appendChild(button);
  }
  const mapGrid=document.querySelector('#mapSelectionGrid');
  mapGrid?.addEventListener('click',event=>{
    const button=event.target?.closest?.('[data-action="replay-ice-opening"]');
    if(!button||button.disabled)return;
    event.preventDefault();event.stopPropagation();startReplayFromControl();
  });
  if(mapGrid&&typeof MutationObserver==='function')new MutationObserver(installReplayButton).observe(mapGrid,{childList:true,subtree:true});
  installReplayButton();
  // The modal intercepts pointer input; this guard keeps keys out of the paused run.
  document.addEventListener?.('keydown',event=>{if(!runtime.active)return;if(event.key==='Escape')setCutsceneMenuOpen(false);event.preventDefault?.();event.stopImmediatePropagation?.()},true);
  window.addEventListener?.('pagehide',()=>{if(runtime.active){runtime.active=false;runtime.paused=false;runtime.cutsceneState=null;root.iceOpeningCutsceneState=null;runtime.playbackSpeed=1;root.cutscenePlaybackSpeed=1;setCutsceneMenuOpen(false);updateCutscenePauseUI();modal?.classList.add('hidden')}});
  window.addEventListener?.('resize',()=>{if(runtime.active)drawOpeningCharacters()});
})(globalThis);
