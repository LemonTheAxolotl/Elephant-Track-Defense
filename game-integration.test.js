const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const GameContent=require('./test-content.js');
global.GameContent=GameContent;

class FakeElement {
  constructor(){const classes=new Set();this.value='1';this.textContent='';this.disabled=false;this.checked=false;this.width=1120;this.height=680;this.style={};this.lastChild={textContent:''};this.classList={add(...names){names.forEach(name=>classes.add(name))},remove(...names){names.forEach(name=>classes.delete(name))},toggle(name,force){if(force===true){classes.add(name);return true}if(force===false){classes.delete(name);return false}if(classes.has(name)){classes.delete(name);return false}classes.add(name);return true},contains(name){return classes.has(name)}}}
  addEventListener(type,handler,options){(this.listeners||(this.listeners=[])).push({type,handler,capture:options===true||!!options?.capture})}
  appendChild(){}
  focus(){}
  select(){}
  replaceChildren(){}
  querySelector(){return new FakeElement()}
  querySelectorAll(){return []}
  getContext(){const gradient={addColorStop(){}};return new Proxy({}, {get(target,key){if(key in target)return target[key];if(key==='createRadialGradient'||key==='createLinearGradient')return ()=>gradient;return ()=>{}},set(target,key,value){target[key]=value;return true}})}
  getBoundingClientRect(){return {left:0,top:0,width:1120,height:680}}
}

const elements = new Map();
const storedValues = new Map();
const context = vm.createContext({
  console,
  Math,
  Object,
  Number,
  Array,
  performance:{now:()=>0},
  requestAnimationFrame(){},
  __ELEPHANT_TEST_MODE__:true,
  setTimeout(callback){callback();return 1},
  GameContent,
  OrbProgression:require('./orb-progression.js'),
  localStorage:{getItem(key){return storedValues.has(key)?storedValues.get(key):null},setItem(key,value){storedValues.set(key,value)},removeItem(key){storedValues.delete(key)}},
  document:{
    querySelector(selector){if(!elements.has(selector))elements.set(selector,new FakeElement());return elements.get(selector)},
    querySelectorAll(){return []},
    body:{dataset:{}},
    createElement(){return new FakeElement()}
  },
  pagehideListeners:[],
  window:{addEventListener(type,listener){if(type==='pagehide')context.pagehideListeners.push(listener)}},
  location:{reloadCount:0,reload(){this.reloadCount++}},
  confirm(){return true},
  Date
});
vm.runInContext(fs.readFileSync('./game.js','utf8'),context);
vm.runInContext(fs.readFileSync('./difficulty.js','utf8'),context);
vm.runInContext(fs.readFileSync('./currency.js','utf8'),context);
vm.runInContext(fs.readFileSync('./recovery.js','utf8'),context);
vm.runInContext(fs.readFileSync('./engineer-dig.js','utf8'),context);
vm.runInContext(fs.readFileSync('./map-system.js','utf8'),context);
vm.runInContext(fs.readFileSync('./snow-mutation.js','utf8'),context);
vm.runInContext(fs.readFileSync('./heater.js','utf8'),context);
vm.runInContext(fs.readFileSync('./flame-elephant.js','utf8'),context);

// A cinematic is never a saveable run.  This specifically exercises browser
// event ordering: map-system's pagehide listener runs before the cutscene can
// clean up its temporary overlay state.
vm.runInContext('state.difficultyLocked=true;state.status="playing";state.wave=18;state.currency=777;iceOpeningCutsceneState={mode:"cutscene",cutsceneId:"ice-map-opening",returnScreen:"map-select"}',context);
const cutsceneRefreshWrites=storedValues.size;
context.pagehideListeners.forEach(listener=>listener());
assert.equal(storedValues.size,cutsceneRefreshWrites,'page refresh during a cutscene must not overwrite or create an active run');
vm.runInContext('iceOpeningCutsceneState=null',context);

const html = fs.readFileSync('./index.html','utf8');
const css = fs.readFileSync('./styles.css','utf8');
const localContentBundle = fs.readFileSync('./content-local.js','utf8');
assert.equal(GameContent.activeMap.id,'map_foundry_sector_07');
assert.match(localContentBundle,/"iceShield":\{"id":"ice_shield"/);
assert.match(html,/id="openEncyclopedia"/);
assert.match(html,/id="encyclopediaModal"/);
assert.match(html,/id="buyFoodie"/);
assert.match(html,/id="buyFrost" class="tower-card frost-card"/);
assert.match(html,/id="buyHeater" class="tower-card heater-card"/);
assert.match(html,/id="buyFlame" class="tower-card flame-card"/);
assert.match(html,/Burns orbs • Melts Ice Shields • Freeze immune/);
assert.match(html,/id="buyRobot" class="tower-card robot-card"/);
assert.match(html,/id="difficultyModal"/);
assert.doesNotMatch(html,/id="shopCount"/);
assert.doesNotMatch(html,/<span id="shopCount">09<\/span>/);
assert.match(GameContent.indexes.difficulties.easy.displayText,/Easy .* Orbs have 3% less HP/);
assert.match(GameContent.indexes.difficulties.hard.displayText,/Hard .* Orbs have 3% more HP/);
assert.match(html,/Robot Factories Placed: 0\/5/);
assert.match(html,/id="robotPrice">150/);
assert.match(html,/class="tower-preview robot-factory-preview"/);
assert.match(html,/class="factory-building"/);
assert.match(html,/class="factory-door"/);
assert.match(html,/class="tower-preview frost-preview"/);
assert.match(html,/class="tower-art" data-tower-art="frost"/);
assert.match(html,/class="tower-art" data-tower-art="elephant"/);
assert.match(html,/class="tower-art" data-tower-art="eyewear"/);
assert.match(fs.readFileSync('./game.js','utf8'),/const TOWER_SELECTOR_ART=Object\.freeze/);
assert.match(fs.readFileSync('./game.js','utf8'),/function paintTowerSelectorArt\(\)/);
assert.match(fs.readFileSync('./game.js','utf8'),/globalThis\.renderTowerSelectorArt=\(\)=>\{paintTowerSelectorArt\(\);scheduleTowerSelectorArt\(\)\}/);
assert.match(html,/Icy spray • Slows orbs • No damage/);
assert.match(html,/id="frostPrice">175/);
assert.match(html,/id="heaterPrice">50/);
assert.doesNotMatch(html,/id="buyFrost"[^>]*hidden/);
assert.match(html,/id="tutorialOverlay"/);
assert.match(html,/id="tutorialPlacementMarker"/);
assert.match(html,/id="scrollDiscoveryHint"[^>]*>\s*<span>More track below<\/span>/);
assert.match(html,/id="waveCenter"/);
assert.match(html,/id="currency">100</);
assert.match(html,/id="price">100</);
assert.match(html,/id="sellRefund">50</);
assert.match(html,/data-placement-card="elephant"/);
assert.match(html,/id="cancelPlacementHint"[^>]*>Click or tap the selected Shop item again to cancel/);
assert.doesNotMatch(html,/Right-click or Esc to cancel/);
assert.match(fs.readFileSync('./game.js','utf8'),/function togglePlacementPreview\(/);
assert.match(fs.readFileSync('./README.md','utf8'),/## Placing towers[\s\S]*Click or tap the same selected Shop item again to cancel placement\./);
assert.match(html,/id="buyGoldenPapaya"/);
assert.match(html,/Wave income • Increases wave bonuses/);
assert.match(html,/id="waveRewardNotice"/);
assert.match(html,/id="freezeResistance"/);
assert.match(html,/Freeze Resistance: 1 \/ 1/);
assert.match(html,/id="freezeResistanceStatus"/);
assert.match(html,/Snow-Covered Orbs remove Freeze Resistance/);
assert.match(css,/\.freeze-resistance-bar/);
assert.match(css,/\.freeze-resistance-status/);
assert.match(css,/\.freeze-resistance\.frozen/);
assert.match(html,/id="openAchievements"/);
assert.match(html,/id="achievementsModal"/);
assert.match(html,/id="splashSpecializationModal"/);
assert.match(html,/data-splash-specialization="standard"/);
assert.match(html,/data-splash-specialization="gas"/);
assert.match(html,/data-splash-specialization="foodie"/);
assert.match(html,/data-splash-specialization="ghost"/);
assert.match(css,/\.achievements-modal\{position:fixed/);
assert.match(css,/\.splash-specialization-modal\{position:fixed/);
assert.match(css,/\.splash-specialization-grid\{display:grid;grid-template-columns:1fr 1fr/);
assert.match(css,/@keyframes achievementArrival/);
assert.match(GameContent.indexes.tutorial.tutorial_buy.text,/Buy a Water Elephant for 100 currency\./);
assert.match(GameContent.indexes.tutorial.tutorial_water.text,/risky economy strategy because it cannot attack/);
assert.match(css,/\.encyclopedia-modal\{position:fixed/);
assert.match(css,/\.encyclopedia-grid\{overflow:auto/);
assert.match(css,/@media\(max-width:760px\).*\.encyclopedia-detail\{display:block!important/s);
assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
assert.match(css,/canvas\{[^}]*touch-action:none/);
assert.match(css,/\.game-shell\{[^}]*height:100%[^}]*display:flex[^}]*overflow:hidden/);
assert.match(css,/\.play-area\{[^}]*flex:1 1 auto[^}]*min-height:0[^}]*overflow:hidden/);
assert.match(css,/aside\{[^}]*height:100%[^}]*overflow-y:auto/);
assert.match(css,/canvas\{[^}]*position:absolute[^}]*width:100%[^}]*height:100%/);
assert.match(css,/\.tutorial-spotlight\.placement-range\{[^}]*border-radius:50%/);
assert.match(css,/\.scroll-discovery-hint\{position:absolute/);
assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\.scroll-discovery-hint i\{animation:none!important/);
assert.doesNotMatch(fs.readFileSync('./game.js','utf8'),/fillRect\(0,(?:675|680|1015|1020),CONFIG\.WORLD_WIDTH/);
assert.match(fs.readFileSync('./game.js','utf8'),/\['elephant','eyewear','foodie','gas','splash','frost','flame','robot'\]\.includes\(state\.placement\)/);
assert.match(fs.readFileSync('./game.js','utf8'),/state\.placement==='robot'\?'robot'/);
assert.match(fs.readFileSync('./game.js','utf8'),/if\(t\?\.towerType==='robot'\)return drawRobotElephant\(t,g,v,s\)/);
assert.doesNotMatch(html,/\u221e/);
assert.match(html,/class="tower-art" data-tower-art="foodie"/);
assert.match(html,/class="tower-art" data-tower-art="gas"/);
assert.match(html,/class="tower-art" data-tower-art="flame"/);
assert.match(html,/class="tower-art" data-tower-art="splash"/);
assert.match(css,/\.mini-glasses b\{[^}]*border:3px solid #71efff/);
assert.match(css,/\.mini-glasses\{[^}]*left:48px;top:51px/);
assert.match(css,/\.mini-food\{[^}]*border-radius:52% 48% 55% 45%/);
assert.match(css,/\.mini-food\{[^}]*right:7px;top:64px/);
assert.match(css,/\.frost-card\{height:105px;overflow:hidden/);
assert.match(css,/\.frost-preview\{background:radial-gradient/);
assert.match(css,/\.tower-preview\{background:radial-gradient\(circle,#34505a,#142329\)/);
assert.match(css,/\.robot-factory-preview/);
assert.match(css,/\.factory-door/);
assert.match(css,/\.mini-snow\{position:absolute/);
assert.match(css,/\.mini-frost-spray\{position:absolute/);
assert.match(css,/@media\(max-width:900px\)\{\.frost-card\{height:105px;grid-template-columns:92px minmax\(0,1fr\)/);
assert.match(css,/@media\(max-width:420px\)\{\.frost-card \.tower-copy/);
assert.match(html,/WATERMELON FARM/);
assert.match(css,/\.watermelon-farm-preview\{/);
assert.match(css,/\.wave-reward-notice\{position:fixed/);

const run = expression => vm.runInContext(expression,context);
const approximately = (actual,expected) => assert.ok(Math.abs(actual-expected)<1e-9,`Expected ${expected}, got ${actual}`);
run('tutorialData.completed=true;state.tutorialActive=false');

// Owner-only map commands use a temporary lock bypass, do not mark a map
// complete, and hand off into a fresh difficulty selection after reload.
run('debugWrite=(message,kind)=>{state.lastDebugMessage=message};state.debugConsoleOpen=true;state.difficultyLocked=true;state.wave=1;executeDebugCommand("/map")');
assert.equal(run('state.lastDebugMessage'),'Usage: /map <foundry|ice>');
run('executeDebugCommand("/map invalid")');
assert.equal(run('state.lastDebugMessage'),'Unknown map. Use: foundry or ice.');
run('state.debugConsoleOpen=true;executeDebugCommand("/win")');
assert.equal(run('state.paused'),true);
assert.equal(elements.get('#mapSelectionModal').classList.contains('hidden'),false);
assert.equal(run('state.lastDebugMessage'),'Map selection opened.');
run('state.debugConsoleOpen=true;state.difficultyLocked=true;state.balls=[{special:false}];executeDebugCommand("/map ice")');
assert.equal(context.location.reloadCount,1);
assert.equal(run('state.ownerMapTransition'),true);
assert.equal(JSON.parse(storedValues.get('elephant-track-owner-map-launch-v1')).mapId,'frozen_expanse');
run('state.ownerMapTransition=false;state.debugConsoleOpen=true;state.wave=0;state.manualPaused=true;state.paused=true;executeDebugCommand("/map foundry")');
assert.equal(context.location.reloadCount,2);
assert.equal(JSON.parse(storedValues.get('elephant-track-owner-map-launch-v1')).mapId,'map_foundry_sector_07');

// Frozen puddles randomize independently on each new map run while retaining
// the six separate snow/ice placements and non-blocking size bounds.
run('randomizeFrozenTrackPuddles();var firstFrozenPuddles=JSON.parse(JSON.stringify(frozenTrackPuddles));randomizeFrozenTrackPuddles();var secondFrozenPuddles=JSON.parse(JSON.stringify(frozenTrackPuddles))');
assert.equal(run('firstFrozenPuddles.length'),6);
assert.deepEqual(JSON.parse(JSON.stringify(run('firstFrozenPuddles.map(p=>p.type)'))),['snow','ice','snow','ice','snow','ice']);
assert.equal(run('firstFrozenPuddles.every(p=>p.scaleX>=.6336&&p.scaleX<=1.8176&&p.scaleY>=.5904&&p.scaleY<=1.562)'),true);
assert.equal(run('firstFrozenPuddles.some((p,index)=>p.scaleX!==secondFrozenPuddles[index].scaleX||p.scaleY!==secondFrozenPuddles[index].scaleY||p.angle!==secondFrozenPuddles[index].angle||p.edgeSeed!==secondFrozenPuddles[index].edgeSeed)'),true);

// Difficulty selection must open after first-run setup, unlock Wave 1 for
// every choice, and remain required after a refresh before selection.
run('__ELEPHANT_TEST_MODE__=false;clearDifficultyRun();tutorialData=normalizeTutorialData({});reset()');
assert.equal(run('difficultyModal.classList.contains("hidden")'),true);
assert.equal(run('ui.startWave.disabled'),true);
run('tutorialData.step=10;state.tutorialActive=true;updateUI()');
assert.equal(run('difficultyModal.classList.contains("hidden")'),false);
run('__ELEPHANT_TEST_MODE__=false;clearDifficultyRun();reset();tutorialData.completed=true;state.tutorialActive=false;openDifficultyChoice()');
assert.equal(run('state.difficultyLocked'),false);
assert.equal(run('difficultyModal.classList.contains("hidden")'),false);
run('launchWave()');
assert.equal(run('state.wave'),0);
assert.equal(run('difficultyModal.classList.contains("hidden")'),false);
run('setRunDifficulty("easy");launchWave();update(.2)');
assert.equal(run('state.difficulty'),'easy');
assert.equal(run('state.wave'),1);
assert.equal(run('state.balls.length>0'),true);
run('reset();tutorialData.completed=true;state.tutorialActive=false;setRunDifficulty("normal");launchWave()');
assert.equal(run('state.difficulty'),'normal');
assert.equal(run('state.wave'),1);
run('reset();tutorialData.completed=true;state.tutorialActive=false;setRunDifficulty("hard");launchWave()');
assert.equal(run('state.difficulty'),'hard');
assert.equal(run('state.wave'),1);
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.difficulty=null;state.difficultyLocked=false;writeDifficultyRun({pending:true});initializeDifficultyForCurrentRun()');
assert.equal(run('state.difficulty'),null);
assert.equal(run('state.difficultyLocked'),false);
assert.equal(run('difficultyModal.classList.contains("hidden")'),false);
run('localStorage.setItem(DIFFICULTY_RUN_STORAGE_KEY,JSON.stringify({difficulty:"hard",difficultyLocked:true}));state.difficulty=null;state.difficultyLocked=false;initializeDifficultyForCurrentRun()');
assert.equal(run('state.difficulty'),null);
assert.equal(run('state.difficultyLocked'),false);
assert.equal(run('difficultyModal.classList.contains("hidden")'),false);
run('setRunDifficulty("normal");resetDifficultyForExplicitNewRun()');
assert.equal(run('state.difficulty'),null);
assert.equal(run('state.difficultyLocked'),false);
assert.equal(run('difficultyModal.classList.contains("hidden")'),false);
run('__ELEPHANT_TEST_MODE__=true;clearDifficultyRun();reset()');

// Achievement rewards heal below maximum health, pay currency at full health,
// cap healing at 100, persist, and cannot be claimed twice.
run('achievementData={unlocked:{}};state.currentHealth=98;state.maximumHealth=100;state.currency=0');
assert.equal(run('unlockAchievement("first-water")'),'+1 Health Point');
assert.equal(run('state.currentHealth'),99);
assert.equal(run('state.currency'),0);
assert.equal(run('unlockAchievement("first-water")'),null);
run('state.currentHealth=100;state.currency=0');
assert.equal(run('unlockAchievement("perfect-wave")'),'+20 currency');
assert.equal(run('state.currentHealth'),100);
assert.equal(run('state.currency'),20);
assert.equal(run('JSON.parse(localStorage.getItem(ACHIEVEMENT_STORAGE_KEY)).unlocked["perfect-wave"].reward'),'+20 currency');
run('achievementData={unlocked:Object.fromEntries(ACHIEVEMENTS.map(item=>[item.id,{unlockedAt:1,reward:"test"}]))};saveAchievementData();reset()');

// Starting economy.
assert.equal(run('CONFIG.startingCurrency'),100);
assert.equal(run('CONFIG.waterElephantCost'),100);
assert.equal(run('CONFIG.papayaPlantCost'),100);
assert.equal(run('CONFIG.eyewearElephantCost'),125);
assert.equal(run('CONFIG.foodieElephantCost'),150);
assert.equal(run('CONFIG.frostElephantCost'),175);
assert.equal(run('CONFIG.towerSellRate'),.5);
run('reset();updateUI()');
assert.equal(run('state.currency'),100);
assert.equal(run('ui.buy.disabled'),false);
run('state.currency=CONFIG.frostElephantCost;state.pendingFrostPlacement=true;state.placement="frost";updateUI()');
assert.equal(run('frostButton.classList.contains("selected")'),true);
assert.equal(run('extendedUI.buyGasMask.classList.contains("selected")'),false);
assert.equal(run('placementRange()'),run('CONFIG.FROST_ELEPHANT_RADIUS'));
run('const frostTower=createElephant("frost",420,360)');
assert.equal(run('frostTower.towerType'),'frost');
assert.equal(run('frostTower.name'),'FROST ELEPHANT');
assert.equal(run('frostTower.purchasePrice'),run('CONFIG.frostElephantCost'));
run('cancelPlacement()');
assert.equal(run('state.pendingFrostPlacement'),false);
run('reset()');

// Cancel with a tower already placed to catch reservation and occupancy regressions.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.currency=321;const cancelExisting=createElephant("elephant",330,330);state.towers=[cancelExisting];state.placement="elephant";state.placementRotation=2;cancelPlacement();const cancelState={currency:state.currency,towers:state.towers.length,sameTower:state.towers[0]===cancelExisting,selected:state.selectedTower,placement:state.placement,rotation:state.placementRotation}');
assert.deepEqual(JSON.parse(JSON.stringify(run('cancelState'))),{currency:321,towers:1,sameTower:true,selected:null,placement:null,rotation:0});

// Engineer debug spawns bypass wave mutation, use the complete Engineer setup,
// and validate their shared debug spawn-limit count argument.
run('reset();tutorialData.completed=true;state.tutorialActive=false;debugWrite=(message,kind)=>{state.debugMessage=message;state.debugKind=kind};executeDebugCommand("/spawn engineer")');
assert.equal(run('state.balls.length'),1);
assert.equal(run('state.balls[0].specialType'),'engineer');
assert.equal(run('state.balls[0].lureDuration'),60);
assert.equal(run('(state.engineerHoles||[]).length'),0);
assert.equal(run('state.balls[0].digState'), 'travel');
assert.equal(run('state.debugMessage'),'Spawned 1 Engineer Orb(s).');
run('reset();tutorialData.completed=true;state.tutorialActive=false;const engineerDebugWater=createElephant("elephant",160,160);state.towers.push(engineerDebugWater);executeDebugCommand("/spawn engineer 20")');
assert.equal(run('state.balls.filter(orb=>orb.specialType==="engineer").length'),20);
assert.equal(run('(state.engineerHoles||[]).length'),0);
assert.equal(run('engineerDebugWater.behavior'),'fleeingFumeOrb');
assert.equal(run('state.debugMessage'),'Spawned 20 Engineer Orb(s).');
run('executeDebugCommand("/spawn engineer 0")');
assert.equal(run('state.debugMessage'),'Orb count must be between 1 and 20.');
run('executeDebugCommand("/spawn engineer 21")');
assert.equal(run('state.debugMessage'),'Orb count must be between 1 and 20.');
run('executeDebugCommand("/spawn engineer nope")');
assert.equal(run('state.debugMessage'),'Unknown mutation: nope. Available mutations: snowcap, iceshield.');
run('reset();tutorialData.completed=true;state.tutorialActive=false;executeDebugCommand("/spawn engineer");const lateEngineerTower=createElephant("elephant",150,180);state.towers.push(lateEngineerTower);scanActiveFumeOrbs(true)');
assert.equal(run('lateEngineerTower.behavior'),'home');
run('reset()');

// Setting the wave must leave the run idle until it is started separately.
run('reset();debugWrite=(message,kind)=>{state.debugMessage=message;state.debugKind=kind};executeDebugCommand("/set wave 1")');
assert.equal(run('state.wave'),0);
assert.equal(run('state.debugMessage'),'Wave set to 1.');
run('executeDebugCommand("/set wave 25")');
assert.equal(run('state.wave'),24);
run('executeDebugCommand("/set wave 50")');
assert.equal(run('state.wave'),49);
assert.equal(run('state.waveJobs.length'),0);
assert.equal(run('state.balls.length'),0);
run('executeDebugCommand("/set wave 0")');
assert.equal(run('state.debugMessage'),'Wave must be between 1 and 50.');
run('executeDebugCommand("/set wave 51")');
assert.equal(run('state.debugMessage'),'Wave must be between 1 and 50.');
run('executeDebugCommand("/set wave 1.5")');
assert.equal(run('state.debugMessage'),'Usage: /set wave <number>');
run('executeDebugCommand("/set wave")');
assert.equal(run('state.debugMessage'),'Usage: /set wave <number>');
assert.equal(run('canStartWave()'),true);
run('launchWave()');
assert.equal(run('state.waveJobs.length+Number(!!state.pendingWaveStart)'),1);
run('reset()');

// Wave 1 Water Elephant placement charges only after valid ground is chosen,
// then grants one normal-but-non-sellable starter elephant.
run('tutorialData.completed=true;state.tutorialActive=false;reset();buy()');
assert.equal(run('state.currency'),100);
assert.equal(run('state.placement'),'elephant');
assert.equal(run('state.starterGift.firstPaidPurchased'),false);
assert.equal(run('state.starterGift.paidPlacementPending'),true);
assert.equal(run('canStartWave()'),false);
run('cancelPlacement();buy()');
assert.equal(run('state.placement'),'elephant');
assert.equal(run('state.currency'),100);
run('state.currency-=CONFIG.waterElephantCost;state.starterGift.firstPaidPurchased=true;state.towers.push(createElephant("elephant",350,370));grantStarterGiftAfterPaidPlacement()');
assert.equal(run('state.starterGift.granted'),true);
assert.equal(run('state.starterGift.giftPlacementPending'),true);
assert.equal(run('state.placement'),'starterGiftElephant');
assert.equal(run('state.starterGiftPending'),true);
assert.equal(run('state.starterGiftCost'),0);
assert.equal(run('grantStarterGiftAfterPaidPlacement()'),false);
assert.equal(run('canStartWave()'),false);
run('const starterGiftTower=placeStarterGiftElephant({x:570,y:620})');
assert.equal(run('starterGiftTower!==null'),true);
assert.equal(run('starterGiftTower.level'),1);
assert.equal(run('starterGiftTower.purchasePrice'),0);
assert.equal(run('starterGiftTower.starterGift'),true);
assert.equal(run('starterGiftTower.nonSellable'),false);
assert.equal(run('starterGiftTower.damage'),run('CONFIG.ELEPHANT_DAMAGE'));
assert.equal(run('state.starterGift.giftPlaced'),true);
assert.equal(run('state.starterGiftPending'),false);
assert.equal(run('state.starterGiftPlaced'),true);
assert.equal(run('canStartWave()'),true);
assert.equal(run('ui.sell.disabled'),false);
assert.equal(run('ui.sellRefund.textContent'),'50');
run('const starterCurrencyBeforeSell=state.currency,starterTowerCountBeforeSell=state.towers.length;sellSelected()');
assert.equal(run('state.currency'),run('starterCurrencyBeforeSell+50'));
assert.equal(run('state.towers.length'),run('starterTowerCountBeforeSell-1'));
assert.equal(run('state.starterGift.granted'),true);
assert.equal(run('grantStarterGiftAfterPaidPlacement()'),false);
run('const starterGiftSave=waveRewardSaveData();reset();restoreWaveRewardSaveData(starterGiftSave)');
assert.equal(run('state.starterGift.granted'),true);
assert.equal(run('state.starterGift.giftPlaced'),true);

// Hard Frozen Expanse's gift is a separate saved entitlement: it is selectable
// with zero Metal, survives cancellation/invalid placement, then spends only
// after one valid Water Elephant is actually placed.
run('reset();grantHardFrozenStarterWaterGift();state.currency=0');
assert.equal(run('state.freeStarterWaterElephantCount'),1);
assert.equal(run('state.hardFrozenStarterWaterGiftGranted'),true);
assert.equal(run('state.starterGiftGranted'),true);
assert.equal(run('state.starterGiftPending'),true);
assert.equal(run('state.starterGiftPlaced'),false);
assert.equal(run('state.starterGiftCost'),0);
assert.equal(run('ui.buy.disabled'),false);
run('buy()');
assert.equal(run('state.placement'),'freeStarterWaterElephant');
run('cancelPlacement()');
assert.equal(run('state.freeStarterWaterElephantCount'),1);
run('buy();placeFreeStarterWaterElephant({x:0,y:0})');
assert.equal(run('state.freeStarterWaterElephantCount'),1);
assert.equal(run('state.currency'),0);
assert.equal(run('state.placement'),'freeStarterWaterElephant');
run('const hardGiftTower=placeFreeStarterWaterElephant({x:570,y:620})');
assert.equal(run('hardGiftTower!==null'),true);
assert.equal(run('hardGiftTower.towerType'),'base');
assert.equal(run('hardGiftTower.starterGift'),true);
assert.equal(run('state.currency'),0);
assert.equal(run('state.freeStarterWaterElephantCount'),0);
assert.equal(run('state.starterGiftPending'),false);
assert.equal(run('state.starterGiftPlaced'),true);
assert.equal(run('state.placement'),null);
run('reset();state.currency=9999;const upgradedStarter=createElephant("elephant",100,220,{starterGift:true});upgradedStarter.level=5;applyLevelStats(upgradedStarter);state.towers=[upgradedStarter];selectTower(upgradedStarter)');
assert.equal(run('sellRefundFor(upgradedStarter)'),50);
assert.equal(run('ui.sellRefund.textContent'),'50');
run('const upgradedStarterCurrency=state.currency;sellSelected();sellSelected()');
assert.equal(run('state.currency'),run('upgradedStarterCurrency+50'));
assert.equal(run('state.towers.length'),0);
run('reset();buy()');
assert.equal(run('state.starterGift.firstPaidPurchased'),false);
assert.equal(run('state.placement'),'elephant');
assert.equal(run('ui.buyPapaya.disabled'),false);
assert.equal(run('ui.buyEyewear.disabled'),true);
assert.equal(run('extendedUI.buyFoodie.disabled'),true);
assert.equal(run('startingCurrencyForWave(1)'),100);
assert.equal(run('startingCurrencyForWave(25)'),100);
assert.equal(run('startingCurrencyForWave(50)'),100);
run('const startingCurrencyContent=GameContent;GameContent={...startingCurrencyContent,activeMap:startingCurrencyContent.indexes.maps.frozen_expanse};const iceMapStartingCurrency=startingCurrencyForWave(1);GameContent={...startingCurrencyContent}');
assert.equal(run('iceMapStartingCurrency'),135);
run('GameContent={...startingCurrencyContent,activeMap:startingCurrencyContent.indexes.maps.frozen_expanse};const iceStartsByDifficulty={};for(const key of ["easy","normal","hard"]){reset();tutorialData.completed=true;state.tutorialActive=false;setRunDifficulty(key);iceStartsByDifficulty[key]=state.currency}reset();const iceRestartCurrency=state.currency;GameContent={...startingCurrencyContent};reset()');
assert.deepEqual(JSON.parse(JSON.stringify(run('iceStartsByDifficulty'))),{easy:135,normal:135,hard:135});
assert.equal(run('iceRestartCurrency'),135);
assert.equal(run('state.currency'),100);
assert.equal(run('roundHalfUp(50.4)'),50);
assert.equal(run('roundHalfUp(50.5)'),51);
assert.equal(run('roundHalfUp(50.6)'),51);
assert.equal(run('sellRefundFor({purchasePrice:100})'),50);
assert.equal(run('sellRefundFor({purchasePrice:125})'),63);
assert.equal(run('sellRefundFor({purchasePrice:150})'),75);
assert.equal(run('sellRefundFor({purchasePrice:175})'),88);
assert.equal(run('sellRefundFor({purchasePrice:100.8})'),50);
assert.equal(run('sellRefundFor({purchasePrice:101})'),51);
assert.equal(run('sellRefundFor({purchasePrice:101.2})'),51);

// Wave completion rewards reserve once, animate, and settle independently of orb income.
assert.equal(run('CONFIG.baseWaveCompletionReward'),10);
assert.equal(run('CONFIG.goldenPapayaPlantCost'),125);
assert.equal(run('CONFIG.maximumGoldenPapayaPlants'),1);
assert.equal(run('CONFIG.goldenPapayaWaveRewardMultiplier'),1.5);
assert.equal(run('CONFIG.goldenPapayaPlantDamage'),0);
assert.equal(run('CONFIG.TOTAL_UNIT_LIMIT'),26);
run('reset();state.currency=0;const basicRewardJob={wave:1,total:1,spawned:1,resolved:0,destroyed:0,rewarded:false};const basicRewardOrb={wave:1};state.waveJobs=[basicRewardJob];resolveBall(basicRewardOrb,true);resolveBall(basicRewardOrb,true)');
assert.equal(run('basicRewardJob.resolved'),1);
assert.equal(run('basicRewardJob.completionRewardAmount'),10);
assert.equal(run('state.pendingWaveRewards.length'),1);
assert.equal(run('state.currency'),0);
run('updateWaveRewards(CONFIG.WAVE_REWARD_COLLECTION_DURATION+.01)');
assert.equal(run('state.currency'),10);
assert.equal(run('state.stats.waveIncome'),10);
assert.equal(run('state.pendingWaveRewards.length'),0);

run('reset();state.currency=0;const goldenRewardPlant={kind:"goldenPapaya",name:"WATERMELON FARM",purchasePrice:125,sold:false,level:1,damage:0,x:200,y:200,bob:0,rewardGlow:0};state.goldenPapayas=[goldenRewardPlant];const goldenRewardJob={wave:2,total:1,spawned:1,resolved:0,destroyed:0,rewarded:false};state.waveJobs=[goldenRewardJob];resolveBall({wave:2},true)');
assert.equal(run('goldenRewardJob.completionRewardAmount'),15);
assert.equal(run('state.pendingWaveRewards[0].amount'),15);
assert.ok(run('goldenRewardPlant.rewardGlow')>0);
assert.equal(run('papayaMultiplier()'),1);

// Selling before completion removes the multiplier; selling after reservation cannot change it.
run('reset();state.currency=0;const soldBeforePlant={kind:"goldenPapaya",name:"WATERMELON FARM",purchasePrice:125,sold:false,level:1,damage:0,x:100,y:100,bob:0};state.goldenPapayas=[soldBeforePlant];selectTower(soldBeforePlant)');
assert.equal(run('ui.sellRefund.textContent'),'63');
run('sellSelected();const soldBeforeJob={wave:3,total:1,spawned:1,resolved:0,destroyed:0,rewarded:false};state.waveJobs=[soldBeforeJob];resolveBall({wave:3},true)');
assert.equal(run('soldBeforeJob.completionRewardAmount'),10);
assert.equal(run('state.currency'),63);
run('settlePendingWaveRewards()');
assert.equal(run('state.currency'),73);

run('reset();state.currency=0;const soldAfterPlant={kind:"goldenPapaya",name:"WATERMELON FARM",purchasePrice:125,sold:false,level:1,damage:0,x:100,y:100,bob:0};state.goldenPapayas=[soldAfterPlant];const soldAfterJob={wave:4,total:1,spawned:1,resolved:0,destroyed:0,rewarded:false};state.waveJobs=[soldAfterJob];resolveBall({wave:4},true);selectTower(soldAfterPlant);sellSelected()');
assert.equal(run('state.pendingWaveRewards[0].amount'),15);
run('settlePendingWaveRewards()');
assert.equal(run('state.currency'),78);

// Partial, defeated, and post-completion purchase cases do not create an incorrect reward.
run('reset();state.currency=0;const partialRewardJob={wave:5,total:2,spawned:1,resolved:1,destroyed:1,rewarded:false};state.waveJobs=[partialRewardJob];reserveWaveCompletionReward(partialRewardJob)');
assert.equal(run('state.pendingWaveRewards.length'),0);
run('partialRewardJob.spawned=2;state.currentHealth=0;reserveWaveCompletionReward(partialRewardJob)');
assert.equal(run('state.pendingWaveRewards.length'),0);
run('state.currentHealth=100;partialRewardJob.resolved=2;reserveWaveCompletionReward(partialRewardJob);state.goldenPapayas=[{kind:"goldenPapaya",purchasePrice:125,sold:false,level:1,x:0,y:0}]');
assert.equal(run('state.pendingWaveRewards[0].amount'),10);
assert.equal(run('OrbProgression.rewardWithIncomeMultiplier(3,papayaMultiplier())'),3);

run('reset();state.currency=0;state.currentHealth=1;state.wave=1;const defeatRewardJob={wave:1,total:1,spawned:1,resolved:0,destroyed:0,rewarded:false};state.waveJobs=[defeatRewardJob];state.balls=[{special:false,isBoss:false,ghost:false,state:"active",targetable:true,x:path[path.length-1].x,y:path[path.length-1].y,seg:path.length-1,hp:1,maxHp:1,tier:0,reward:1,roll:0,hit:0,wave:1}];update(0)');
assert.equal(run('state.status'),'lost');
assert.equal(run('defeatRewardJob.completionRewardIssued||false'),false);
assert.equal(run('state.stats.waveIncome'),0);

// The one-unit reservation limit, cancellation, selection panel, and refund are enforced.
run('reset();state.currency=500;buyGoldenPapaya();buyGoldenPapaya()');
assert.equal(run('state.placement'),null);
assert.equal(run('reservedGoldenPapayaCount()'),0);
assert.equal(run('reservedGoldenPapayaCount()'),0);
run('const selectedGolden={kind:"goldenPapaya",name:"WATERMELON FARM",purchasePrice:125,sold:false,level:1,damage:0,x:80,y:80,bob:0};state.goldenPapayas=[selectedGolden];selectTower(selectedGolden);updateUI()');
assert.equal(run('ui.towerName.textContent'),'WATERMELON FARM');
assert.equal(run('ui.towerDamage.textContent'),'1.5×');
assert.equal(run('ui.towerAttackSpeed.textContent'),'15');
assert.equal(run('ui.sellRefund.textContent'),'63');
assert.equal(run('extendedUI.buyGoldenPapaya.disabled'),true);
assert.equal(run('extendedUI.buyGoldenPapaya.classList.contains("maximum")'),true);

// Reward claim and pending animation data survive a save round-trip without duplication.
run('reset();state.currency=0;const saveRewardJob={wave:25,total:1,spawned:1,resolved:0,destroyed:0,rewarded:false};state.waveJobs=[saveRewardJob];state.goldenPapayas=[{kind:"goldenPapaya",name:"WATERMELON FARM",purchasePrice:125,sold:false,level:1,x:90,y:90}];resolveBall({wave:25},true);const savedWaveRewardData=JSON.stringify(waveRewardSaveData());state.waveJobs=[{wave:25,total:1,spawned:1,resolved:1,destroyed:1,rewarded:false}];state.goldenPapayas=[];state.pendingWaveRewards=[];restoreWaveRewardSaveData(JSON.parse(savedWaveRewardData))');
assert.equal(run('state.goldenPapayas.length'),1);
assert.equal(run('state.waveJobs[0].completionRewardIssued'),true);
assert.equal(run('state.pendingWaveRewards.length'),1);
assert.equal(run('reserveWaveCompletionReward(state.waveJobs[0])'),false);
run('settlePendingWaveRewards();settlePendingWaveRewards()');
assert.equal(run('state.currency'),15);

// Wave 50 settles its locked reward before entering the finale cutscene.
run('reset();state.currency=0;state.wave=50;state.goldenPapayas=[{kind:"goldenPapaya",purchasePrice:125,sold:false,level:1,x:100,y:100}];const finalRewardJob={wave:50,total:1,spawned:1,resolved:0,destroyed:0,rewarded:false};state.waveJobs=[finalRewardJob];resolveBall({wave:50},true);update(0)');
assert.equal(run('state.status'),'playing');
assert.equal(run('state.finale.phase'),'cutscene');
assert.equal(run('state.paused'),true);
assert.equal(run('state.currency'),15);
assert.equal(run('state.pendingWaveRewards.length'),0);
run('clearFinaleSave();reset()');
assert.equal(run('state.pendingWaveRewards.length'),0);
assert.equal(run('state.waveJobs.length'),0);

// Cancelling releases a reserved plant without charging currency.
run('state.currency=500;buyPapaya()');
assert.equal(run('state.placement'),'papaya');
assert.equal(run('reservedPapayaCount()'),1);
assert.equal(run('state.currency'),500);
run('cancelPlacement()');
assert.equal(run('reservedPapayaCount()'),0);
assert.equal(run('state.currency'),500);

// Five placed plants plus a reserved plant both enforce the maximum.
run('state.papayas=Array.from({length:5},(_,i)=>({kind:"papaya",name:"PAPAYA PLANT",level:1,incomeEffect:1.2,purchasePrice:100,x:i*70,y:50}));state.placement=null;buyPapaya()');
assert.equal(run('state.placement'),null);
run('state.papayas=Array.from({length:4},(_,i)=>({kind:"papaya",name:"PAPAYA PLANT",level:1,incomeEffect:1.2,purchasePrice:100,x:i*70,y:50}));state.placement="papaya";buyPapaya()');
assert.equal(run('reservedPapayaCount()'),4);

// Mixed and max-level plants stack additively.
approximately(run('papayaMultiplier()'),1.8);
run('state.papayas=[{incomeEffect:1.2},{incomeEffect:1.5}]');
approximately(run('papayaMultiplier()'),1.7);
run('state.papayas=Array.from({length:5},()=>({incomeEffect:1.2}))');
approximately(run('papayaMultiplier()'),2);
run('state.papayas=Array.from({length:5},()=>({incomeEffect:1.8}))');
approximately(run('papayaMultiplier()'),5);

// Elephant upgrades stop at Level 5, and sale ignores all upgrade spending.
assert.deepEqual(Array.from(run('[1,2,3,4].map(level=>upgradeCost({kind:"elephant",level}))')),[50,75,113,169]);
assert.equal(run('CONFIG.TIER0_ORB_HEALTH'),44);
assert.equal(run('CONFIG.TIER0_ORB_SPEED'),62);
assert.deepEqual(Array.from(run('CONFIG.EARLY_WAVE_ORB_COUNTS')),[9,11,12,13]);
assert.equal(run('spawnIntervalForWave(1)'),1.45);
assert.equal(run('spawnIntervalForWave(5)'),run('CONFIG.BALL_SPAWN_RATE'));
assert.equal(run('ballsForWave(1)'),9);
assert.equal(run('ballsForWave(4)'),13);
assert.equal(run('ballsForWave(5)'),14);
assert.equal(run('OrbProgression.hpFor(5,1,CONFIG.BALL_HEALTH)'),Math.round(50*1.25));
assert.equal(run('orbMovementSpeed({special:false,tier:0,hp:44,maxHp:44,ghost:false})'),62);
assert.equal(run('orbMovementSpeed({special:false,tier:1,hp:50,maxHp:50,ghost:false})'),70);
run('reset();const tierZeroWater={kind:"elephant",towerType:"base",damage:27,sold:false};const tierZeroTarget={tier:0,special:false,ghost:false};const bronzeTarget={tier:1,special:false,ghost:false};const tierZeroGhostTarget={tier:0,special:false,ghost:true};state.towers=[tierZeroWater]');
approximately(run('damageAgainst(tierZeroWater,tierZeroTarget)'),29.7);
assert.equal(run('damageAgainst(tierZeroWater,bronzeTarget)'),27);
assert.equal(run('damageAgainst(tierZeroWater,tierZeroGhostTarget)'),27);
run('reset();state.currency=0;const base={kind:"elephant",name:"WATER ELEPHANT",purchasePrice:100,sold:false,level:1,x:100,y:100,targetMode:"first"};applyLevelStats(base);state.towers=[base];selectTower(base)');
assert.equal(run('ui.sellRefund.textContent'),'50');
run('sellSelected();sellSelected()');
assert.equal(run('state.currency'),50);
assert.equal(run('state.towers.length'),0);
run('reset();state.currency=1000;const t={kind:"elephant",name:"WATER ELEPHANT",purchasePrice:100,sold:false,level:1,x:100,y:100,cooldown:0,angle:0,facing:1,attack:0,recoil:0,targetMode:"first"};applyLevelStats(t);state.towers=[t];selectTower(t)');
assert.equal(run('ui.upgradeCost.textContent'),'● 50');
run('upgradeSelected()');
assert.equal(run('ui.upgradeCost.textContent'),'● 75');
run('upgradeSelected()');
assert.equal(run('ui.upgradeCost.textContent'),'● 113');
run('upgradeSelected()');
assert.equal(run('ui.upgradeCost.textContent'),'● 169');
run('upgradeSelected()');
assert.equal(run('state.selectedTower.level'),5);
assert.equal(run('state.currency'),593);
assert.equal(run('ui.upgradeCost.textContent'),'MAX LEVEL');
run('upgradeSelected()');
assert.equal(run('state.selectedTower.level'),5);
assert.equal(run('state.currency'),593);
run('sellSelected();sellSelected()');
assert.equal(run('state.currency'),643);
assert.equal(run('state.towers.length'),0);

// Insufficient funds and switching selections preserve each tower's current price.
run('reset();state.currency=49;const a={kind:"elephant",name:"A",purchasePrice:100,sold:false,level:1,x:100,y:100,targetMode:"first"};const b={kind:"elephant",name:"B",purchasePrice:100,sold:false,level:3,x:200,y:100,targetMode:"first"};applyLevelStats(a);applyLevelStats(b);state.towers=[a,b];selectTower(a);upgradeSelected()');
assert.equal(run('a.level'),1);
assert.equal(run('state.currency'),49);
assert.equal(run('ui.upgradeCost.textContent'),'● 50');
run('selectTower(b)');
assert.equal(run('ui.upgradeCost.textContent'),'● 113');
run('selectTower(a)');
assert.equal(run('ui.upgradeCost.textContent'),'● 50');

// Papaya upgrades stop at Level 3 and sale refunds only half of its base price.
assert.deepEqual(Array.from(run('[1,2].map(level=>upgradeCost({kind:"papaya",level}))')),[120,180]);
run('reset();state.currency=0;const basePlant={kind:"papaya",name:"PAPAYA PLANT",purchasePrice:100,sold:false,level:1,incomeEffect:1.2,x:100,y:100,bob:0};state.papayas=[basePlant];selectTower(basePlant);sellSelected();sellSelected()');
assert.equal(run('state.currency'),50);
assert.equal(run('state.papayas.length'),0);
run('reset();state.currency=10.5;const fractionalPlant={kind:"papaya",name:"PAPAYA PLANT",purchasePrice:100,sold:false,level:1,incomeEffect:1.2,x:100,y:100,bob:0};state.papayas=[fractionalPlant];selectTower(fractionalPlant)');
assert.equal(run('ui.sellRefund.textContent'),'50');
run('sellSelected();sellSelected()');
assert.equal(run('state.currency'),60.5);
run('reset();state.currency=1000;const p={kind:"papaya",name:"PAPAYA PLANT",purchasePrice:100,sold:false,level:1,incomeEffect:1.2,x:100,y:100,bob:0};state.papayas=[p];selectTower(p)');
assert.equal(run('ui.upgradeCost.textContent'),'● 120');
run('upgradeSelected()');
assert.equal(run('ui.upgradeCost.textContent'),'● 180');
run('upgradeSelected();upgradeSelected()');
assert.equal(run('state.selectedTower.level'),3);
assert.equal(run('state.selectedTower.incomeEffect'),1.8);
assert.equal(run('state.currency'),700);
assert.equal(run('ui.upgradeCost.textContent'),'MAX LEVEL');
run('sellSelected();sellSelected()');
assert.equal(run('state.currency'),750);
assert.equal(run('state.papayas.length'),0);
run('reset();state.currency=119;const poorPlant={kind:"papaya",name:"PAPAYA PLANT",purchasePrice:100,sold:false,level:1,incomeEffect:1.2,x:100,y:100,bob:0};state.papayas=[poorPlant];selectTower(poorPlant);upgradeSelected()');
assert.equal(run('poorPlant.level'),1);
assert.equal(run('state.currency'),119);
assert.equal(run('ui.upgradeCost.textContent'),'● 120');

// Selling one of five plants immediately frees a purchasable slot.
run('reset();state.currency=1000;state.papayas=Array.from({length:5},(_,i)=>({kind:"papaya",name:"PAPAYA PLANT",purchasePrice:100,sold:false,level:1,incomeEffect:1.2,x:i*70,y:50,bob:0}));selectTower(state.papayas[0]);sellSelected();buyPapaya()');
assert.equal(run('state.papayas.length'),4);
assert.equal(run('state.placement'),'papaya');
assert.equal(run('reservedPapayaCount()'),5);

// Debug setup can still inspect late-wave composition without exposing a player selector.
run('reset();state.wave=24;launchWave();if(state.pendingWaveStart){const pending=state.pendingWaveStart;state.pendingWaveStart=null;state.paused=false;beginWave(pending.wave,pending.spawnSequence)}');
assert.equal(run('state.wave'),25);
assert.equal(run('state.currency'),100);
run('reset();state.currency=47.5;state.wave=24;launchWave();if(state.pendingWaveStart){const pending=state.pendingWaveStart;state.pendingWaveStart=null;state.paused=false;beginWave(pending.wave,pending.spawnSequence)}');
assert.equal(run('state.currency'),47.5);
assert.equal(run('latestWaveJob().normalTotal'),34);
assert.deepEqual(Array.from(run('latestWaveJob().spawnSequence.filter(item=>!item.special).slice(0,6).map(item=>item.tier)')),[0,0,0,0,0,1]);
assert.equal(run('OrbProgression.hpFor(25,5,CONFIG.BALL_HEALTH)'),Math.round(50*1.25**5));

// Only Wave 50 completion begins the finale, and restart clears plants/multiplier after either ending.
run('reset();state.wave=30;state.waveJobs=[{wave:30,total:39,spawned:39,resolved:39,destroyed:39,spawnTimer:1,rewarded:true,tierSequence:[]}];update(0)');
assert.equal(run('state.status'),'playing');
run('state.wave=50;state.waveJobs=[{wave:50,total:45,spawned:45,resolved:45,destroyed:45,spawnTimer:1,rewarded:true,tierSequence:[]}];update(0)');
assert.equal(run('state.finale.phase'),'cutscene');
run('clearFinaleSave();state.papayas=[{x:1,y:1,incomeEffect:1.8}];reset()');
assert.equal(run('state.papayas.length'),0);
assert.equal(run('papayaMultiplier()'),1);
run('finish("lost");reset()');
assert.equal(run('state.status'),'playing');
assert.equal(run('state.towers.length'),0);
assert.equal(run('upgradeCost({kind:"elephant",level:1})'),50);

// Food-orb windows begin at Wave 20, remain deterministic and capped, and include final Wave 50.
assert.equal(run('Array.from({length:19},(_,i)=>specialCountForWave(i+1)).every(count=>count===0)'),true);
assert.equal(run('Array.from({length:16},(_,i)=>ensureSpecialWindow(20+i*2)).every(window=>window.total<=5&&window.counts.reduce((a,b)=>a+b,0)===window.total)'),true);
assert.equal(run('generateSpecialWindow(50).counts.length'),1);
const savedWindows=run('JSON.stringify(state.specialWindows)');
run('reset();Array.from({length:16},(_,i)=>ensureSpecialWindow(20+i*2))');
assert.equal(run('JSON.stringify(state.specialWindows)'),savedWindows);
assert.ok(run('(()=>{for(let seed=0;seed<10000;seed++)if(generateSpecialWindow(20,seed).total===0&&generateSpecialWindow(22,seed).total===0)return seed;return -1})()')>=0,'Expected a seed with consecutive empty windows');
assert.ok(run('(()=>{for(let seed=0;seed<10000;seed++){const w=generateSpecialWindow(20,seed);if(w.total===5&&w.counts.includes(5))return seed}return -1})()')>=0,'Expected a valid five-in-one-round assignment');
run('reset();state.wave=19;launchWave();if(state.pendingWaveStart){const pending=state.pendingWaveStart;state.pendingWaveStart=null;state.paused=false;beginWave(pending.wave,pending.spawnSequence)}');
assert.equal(run('latestWaveJob().spawnSequence.filter(item=>!item.special).length'),29);
assert.equal(run('latestWaveJob().spawnSequence.length'),run('latestWaveJob().normalTotal+specialCountForWave(20)'));

// Food orbs take the two closest eligible elephants with stable tower-ID ties.
run('reset();const lure={attracted:[]};attractElephants(lure)');
assert.equal(run('lure.attracted.length'),0);
run('state.towers=[{towerId:1,behavior:"home",sold:false,x:0,y:0}];const lureOne={x:5,y:0,attracted:[]};attractElephants(lureOne)');
assert.equal(run('lureOne.attracted.length'),1);
assert.equal(run('state.towers[0].lureOrb===lureOne'),true);
run('state.towers=[{towerId:3,behavior:"home",sold:false,x:10,y:0},{towerId:1,behavior:"home",sold:false,x:-10,y:0},{towerId:2,behavior:"returning",sold:false,x:0,y:0}];const closestLure={x:0,y:0,attracted:[]};attractElephants(closestLure)');
assert.deepEqual(Array.from(run('closestLure.attracted.map(t=>t.towerId)')),[1,3]);

// Foodie Elephants lock onto an in-range food orb, never select ghosts, and
// only return to normal targets once no valid food orb remains.
run('reset();var foodiePriorityTower=createElephant("foodie",100,100);foodiePriorityTower.cooldown=1;var priorityNormalOrb={special:false,ghost:false,targetable:true,state:"active",x:120,y:100,seg:0,hp:50,maxHp:50,id:90};var priorityGhostOrb={special:false,ghost:true,targetable:true,state:"active",x:110,y:100,seg:0,hp:50,maxHp:50,id:91};var priorityFoodA={special:true,ghost:false,targetable:true,state:"active",x:130,y:100,seg:0,hp:8,maxHp:10,durability:8,id:7};var priorityFoodB={special:true,ghost:false,targetable:true,state:"active",x:135,y:100,seg:0,hp:4,maxHp:10,durability:4,id:8};state.towers=[foodiePriorityTower]');
assert.equal(run('chooseTarget(foodiePriorityTower,[priorityNormalOrb,priorityGhostOrb])'),run('priorityNormalOrb'));
assert.equal(run('chooseTarget(foodiePriorityTower,[priorityNormalOrb,priorityFoodA,priorityFoodB])'),run('priorityFoodB'));
assert.equal(run('foodiePriorityTower.foodTarget'),run('priorityFoodB'));
run('priorityFoodA.x=180;priorityFoodA.seg=0');
assert.equal(run('chooseTarget(foodiePriorityTower,[priorityNormalOrb,priorityFoodA,priorityFoodB])'),run('priorityFoodB'));
run('foodiePriorityTower.visualTarget=priorityNormalOrb;foodiePriorityTower.attack=.28;foodiePriorityTower.recoil=1;sprays=[{tower:foodiePriorityTower,target:priorityNormalOrb}];chooseTarget(foodiePriorityTower,[priorityNormalOrb,priorityFoodB])');
assert.equal(run('foodiePriorityTower.attack'),0);
assert.equal(run('sprays.length'),0);
run('state.balls=[priorityNormalOrb,priorityFoodB];update(0)');
assert.equal(run('foodiePriorityTower.visualTarget'),run('priorityFoodB'));
assert.equal(run('foodiePriorityTower.foodFocus'),true);
assert.equal(run('attackCooldownFor(foodiePriorityTower,priorityFoodB)<attackCooldownFor(foodiePriorityTower,priorityNormalOrb)'),true);
approximately(run('damageAgainst(foodiePriorityTower,priorityFoodB)'),run('foodiePriorityTower.damage*CONFIG.FOODIE_FOOD_ORB_DAMAGE_MULTIPLIER'));
run('priorityFoodB.targetable=false;priorityFoodB.state="defeated";state.balls=[priorityNormalOrb];update(0)');
assert.equal(run('foodiePriorityTower.foodTarget'),null);
assert.equal(run('foodiePriorityTower.visualTarget'),run('priorityNormalOrb'));
assert.equal(run('foodiePriorityTower.foodFocus'),false);
run('state.balls=[priorityGhostOrb];update(0)');
assert.equal(run('foodiePriorityTower.visualTarget'),null);

// Ten confirmed impacts defeat a special orb regardless of elephant level.
run('reset();state.currency=0;state.waveJobs=[{wave:10,total:2,spawned:2,resolved:0,destroyed:0,rewarded:false}];const food={special:true,state:"active",targetable:true,rewarded:false,x:100,y:100,seg:0,hp:10,maxHp:10,durability:10,maxDurability:10,hits:0,originalSpeed:70,lureDuration:20,lureElapsed:0,attracted:[],reward:10,wave:10};const hitter={kind:"elephant",level:1,x:100,y:100,behavior:"home",targetMode:"first",recoil:0,attack:0};applyLevelStats(hitter);state.balls=[food];state.towers=[hitter];fire(hitter,food)');
assert.equal(run('food.durability'),9);
approximately(run('orbMovementSpeed(food)'),75.6);
run('for(let i=0;i<4;i++)fire(hitter,food)');
assert.equal(run('food.durability'),5);
approximately(run('orbMovementSpeed(food)'),98);
run('for(let i=0;i<4;i++)fire(hitter,food)');
assert.equal(run('food.durability'),1);
run('fire(hitter,food);fire(hitter,food)');
assert.equal(run('state.balls.includes(food)'),false);
assert.equal(run('state.currency'),0);
run('update(1.2)');
assert.equal(run('state.currency'),10);
run('reset();state.waveJobs=[{wave:10,total:2,spawned:2,resolved:0,destroyed:0,rewarded:false}];const upgraded={kind:"elephant",level:5,x:0,y:0,behavior:"home",targetMode:"first",recoil:0,attack:0};applyLevelStats(upgraded);const durable={special:true,state:"active",targetable:true,rewarded:false,x:0,y:0,seg:0,hp:10,maxHp:10,durability:10,maxDurability:10,hits:0,originalSpeed:70,lureDuration:20,lureElapsed:0,attracted:[],reward:10,wave:10};state.balls=[durable];fire(upgraded,durable)');
assert.equal(run('durable.durability'),9);
run('upgraded.lureOrb=durable;fire(upgraded,durable)');
assert.equal(run('durable.durability'),9);

// Timer boundaries, eating, endpoint cleanup, and exact return positions.
run('reset();state.waveJobs=[{wave:10,total:2,spawned:2,resolved:0,destroyed:0,rewarded:false}];const eater={kind:"elephant",sold:false,x:100,y:118,homeX:40,homeY:40,behavior:"following",followIndex:0};const timed={special:true,state:"active",targetable:true,rewarded:false,x:100,y:100,seg:0,hp:10,maxHp:10,durability:10,maxDurability:10,hits:0,originalSpeed:0,lureDuration:10,lureElapsed:9.99,timerExpired:false,attracted:[eater],reward:10,wave:10};eater.lureOrb=timed;state.towers=[eater];state.balls=[timed];update(.01)');
assert.equal(run('timed.state'),'eating');
run('update(.9)');
assert.equal(run('state.balls.includes(timed)'),false);
assert.equal(run('eater.behavior'),'returning');
run('update(10)');
assert.equal(run('eater.x'),40);
assert.equal(run('eater.y'),40);
assert.equal(run('eater.behavior'),'home');
run('reset();state.waveJobs=[{wave:10,total:2,spawned:2,resolved:0,destroyed:0,rewarded:false}];const alone={special:true,state:"active",targetable:true,rewarded:false,x:0,y:115,seg:0,hp:10,maxHp:10,durability:10,maxDurability:10,hits:0,originalSpeed:0,lureDuration:20,lureElapsed:19.99,timerExpired:false,attracted:[],reward:10,wave:10};state.balls=[alone];update(.01)');
assert.equal(run('state.balls.includes(alone)'),false);
assert.equal(run('alone.timerExpired'),true);
run('reset();state.currency=0;state.waveJobs=[{wave:20,total:2,spawned:2,resolved:0,destroyed:0,rewarded:false}];const returner={kind:"elephant",sold:false,x:1140,y:1110,homeX:80,homeY:80,behavior:"following",followIndex:0};const escapee={special:true,state:"active",targetable:true,rewarded:false,x:1150,y:1120,seg:20,hp:10,maxHp:10,durability:10,maxDurability:10,hits:0,originalSpeed:70,lureDuration:20,lureElapsed:0,timerExpired:false,attracted:[returner],reward:10,wave:20};returner.lureOrb=escapee;state.towers=[returner];state.balls=[escapee];update(.2)');
assert.equal(run('state.currency'),0);
assert.equal(run('state.currentHealth'),99);
assert.equal(run('returner.behavior'),'returning');

// Endpoint damage uses internal tiers, caps normal orbs, and permits explicit bosses.
assert.equal(run('healthDamageForOrb({tier:0,isBoss:false})'),1);
assert.equal(run('healthDamageForOrb({tier:1,isBoss:false})'),5);
assert.equal(run('healthDamageForOrb({tier:2,isBoss:false})'),9);
assert.equal(run('healthDamageForOrb({tier:10,isBoss:false})'),41);
assert.equal(run('healthDamageForOrb({tier:30,isBoss:false})'),99);
assert.equal(run('healthDamageForOrb({tier:30,special:true,isBoss:false})'),99);
assert.equal(run('healthDamageForOrb({tier:0,isBoss:true,bossEndpointDamage:100})'),100);
assert.equal(run('healthDamageForOrb({tier:0,isBoss:true})'),100);
run('reset();const endpointOrb={tier:2,isBoss:false};applyEndpointDamage(endpointOrb);applyEndpointDamage(endpointOrb)');
assert.equal(run('state.currentHealth'),91);
run('const simultaneousA={tier:1,isBoss:false},simultaneousB={tier:2,isBoss:false};applyEndpointDamage(simultaneousA);applyEndpointDamage(simultaneousB)');
assert.equal(run('state.currentHealth'),77);
run('state.currency=123.5;applyEndpointDamage({tier:30,isBoss:false})');
assert.equal(run('state.currentHealth'),0);
assert.equal(run('state.status'),'lost');
assert.equal(run('state.currency'),123.5);
assert.equal(run('state.balls.length'),0);
assert.equal(run('state.currentHealth'),0);

// Speed cycles and reset cleanup cover active following/eating states.
run('reset();cycleGameSpeed()');assert.equal(run('state.gameSpeed'),1.5);
assert.equal(run('scaledGameDelta(2)'),3);
run('cycleGameSpeed()');assert.equal(run('state.gameSpeed'),2);
assert.equal(run('scaledGameDelta(2)'),4);
run('cycleGameSpeed()');assert.equal(run('state.gameSpeed'),1);
run('const speedContent=GameContent;GameContent={...speedContent,activeMap:speedContent.indexes.maps.frozen_expanse};reset();tutorialData.completed=true;state.tutorialActive=false;cycleGameSpeed();cycleGameSpeed();cycleGameSpeed();const tripleSpeedState={speed:state.gameSpeed,delta:scaledGameDelta(2),available:availableGameSpeeds(),tripleVisible:tripleSpeedEnabledForMap()};GameContent={...speedContent};state.gameSpeed=3;updateGameSpeedUI();tripleSpeedState.foundryFallback=state.gameSpeed');
assert.deepEqual(JSON.parse(JSON.stringify(run('tripleSpeedState.available'))),[1,1.5,2,3]);
assert.equal(run('tripleSpeedState.speed'),3);
assert.equal(run('tripleSpeedState.delta'),6);
assert.equal(run('tripleSpeedState.tripleVisible'),true);
assert.equal(run('tripleSpeedState.foundryFallback'),2);
run('state.difficultyLocked=true;state.status="playing";state.gameSpeed=2;state.autoWaves=true;saveActiveMapRun();const savedProfile=JSON.parse(localStorage.getItem("elephant-track-profile-v1"));const savedRun=JSON.parse(localStorage.getItem(savedProfile.maps.map_foundry_sector_07.activeRunKey));var persistedControlSettings={speed:savedRun.state.gameSpeed,auto:savedRun.state.autoWaveEnabled}');
assert.deepEqual(JSON.parse(JSON.stringify(run('persistedControlSettings'))),{speed:2,auto:true});
run('state.gameSpeed=2;state.balls=[{special:true,state:"eating",attracted:[]}];state.towers=[{behavior:"returning"}];reset()');
assert.equal(run('state.gameSpeed'),1);
assert.equal(run('state.currentHealth'),100);
assert.equal(run('state.maximumHealth'),100);
assert.equal(run('state.balls.length'),0);
assert.equal(run('state.towers.length'),0);

// The expanded world, camera bounds, late-wave cap, and direct starts cover Waves 15–50.
assert.equal(run('CONFIG.TOTAL_WAVES'),50);
assert.equal(run('CONFIG.WORLD_HEIGHT'),1360);
assert.equal(run('path.length'),22);
assert.ok(run('path.reduce((sum,p,i)=>i?sum+dist(path[i-1],p):0,0)')>3000);
run('setCameraY(9999)');assert.equal(run('state.cameraY'),680);
assert.ok(run('path[path.length-1].y-state.cameraY')>=0);
assert.ok(run('path[path.length-1].y-state.cameraY')<=run('viewportWorldHeight()'));
run('setCameraY(-5)');assert.equal(run('state.cameraY'),0);
run('canvas.getBoundingClientRect=()=>({left:0,top:0,width:1400,height:900});window.devicePixelRatio=2;resizeGameViewport()');
assert.equal(run('canvas.width'),2800);
assert.equal(run('canvas.height'),1800);
assert.equal(run('state.renderScale'),2.5);
assert.equal(run('viewportWorldHeight()'),720);
assert.equal(run('maximumCameraY()'),640);
run('setCameraY(0);updatePlacementPointer({clientX:700,clientY:450})');
assert.equal(run('mouse.x'),560);
assert.equal(run('mouse.y'),360);
run('canvas.getBoundingClientRect=()=>({left:0,top:0,width:1120,height:680});window.devicePixelRatio=1;resizeGameViewport()');
assert.equal(run('viewportWorldHeight()'),680);
assert.equal(run('validPlacement({x:100,y:1200})'),true);
run('lowerMapDiscovered=false;saveLowerMapDiscovery();tutorialData.completed=true;state.tutorialActive=false;reset();updateScrollDiscoveryHint()');
assert.equal(run('extendedUI.scrollDiscoveryHint.classList.contains("hidden")'),false);
run('setCameraY(CONFIG.LOWER_MAP_DISCOVERY_SCROLL)');
assert.equal(run('lowerMapDiscovered'),true);
assert.equal(run('extendedUI.scrollDiscoveryHint.classList.contains("hidden")'),true);
run('reset();updateScrollDiscoveryHint()');
assert.equal(run('extendedUI.scrollDiscoveryHint.classList.contains("hidden")'),true);
run('lowerMapDiscovered=false;saveLowerMapDiscovery();state.cameraY=0;cameraDrag={active:true,lastClientY:100,moved:false};handleCanvasPointerMove({clientX:100,clientY:50})');
assert.ok(run('state.cameraY')>0);
assert.equal(run('cameraDrag.moved'),true);
run('cameraDrag.active=false');
assert.equal(run('ballsForWave(50)'),45);
for(const wave of [15,20,35,40,45,50]){
  run(`reset();state.wave=${wave-1};launchWave();if(state.pendingWaveStart){const pending=state.pendingWaveStart;state.pendingWaveStart=null;state.paused=false;beginWave(pending.wave,pending.spawnSequence)}`);
  assert.equal(run('state.wave'),wave);
  assert.ok(run('latestWaveJob().spawnSequence.some(item=>!item.special&&item.ghost)'));
  assert.ok(run('latestWaveJob().spawnSequence.some(item=>!item.special&&!item.ghost)'));
}
assert.equal(run('latestWaveJob().spawnSequence.filter(item=>!item.special&&item.tier===0).length'),4);
assert.equal(run('latestWaveJob().spawnSequence.filter(item=>!item.special&&item.tier===10).length'),5);
assert.ok(run('spawnIntervalForWave(50)')<run('spawnIntervalForWave(30)'));
run('reset();state.tutorialActive=false;state.wave=49;state.waveJobs=[{wave:49,total:45,spawned:45,resolved:36,destroyed:36,rewarded:false}];launchWave();if(state.pendingWaveStart){const pending=state.pendingWaveStart;state.pendingWaveStart=null;state.paused=false;beginWave(pending.wave,pending.spawnSequence)}');
assert.equal(run('state.wave'),50);
run('reset();state.tutorialActive=false;state.wave=49;state.waveJobs=[{wave:49,total:45,spawned:45,resolved:36,destroyed:36,rewarded:false}];state.autoWaves=true;update(3.1);if(state.pendingWaveStart){const pending=state.pendingWaveStart;state.pendingWaveStart=null;state.paused=false;beginWave(pending.wave,pending.spawnSequence)}');
assert.equal(run('state.wave'),50);

// New tiers retain independent HP clocks, rewards, endpoint damage, and required visual accents.
for(const tier of [7,8,9,10]){
  const wave=35+(tier-7)*5;
  assert.equal(run(`OrbProgression.hpFor(${wave},${tier},CONFIG.BALL_HEALTH)`),Math.round(50*1.25**tier));
  assert.equal(run(`OrbProgression.TIERS[${tier}].currencyReward`),tier+1);
  assert.equal(run(`healthDamageForOrb({tier:${tier},isBoss:false})`),1+tier*4);
  assert.ok(run(`!!OrbProgression.TIERS[${tier}].visual.glow`));
}

// Ghost variants preserve tier stats, move exactly 5% faster, and require eyewear targeting.
approximately(run('orbMovementSpeed({special:false,ghost:true})/orbMovementSpeed({special:false,ghost:false})'),1.05);
approximately(run('orbMovementSpeed({special:false,ghost:true,hp:25,maxHp:100})/orbMovementSpeed({special:false,ghost:false,hp:25,maxHp:100})'),1.05);
run('reset();state.currency=0;const normalTower=createElephant("elephant",100,100),specTower=createElephant("eyewear",100,100),ghostTarget={special:false,ghost:true,targetable:true,state:"active",tier:3,hp:20,maxHp:20,reward:4,x:110,y:100,seg:0,wave:15},normalTarget={special:false,ghost:false,targetable:true,state:"active",tier:3,hp:20,maxHp:20,reward:4,x:105,y:100,seg:0,wave:15};state.towers=[normalTower,specTower];state.balls=[ghostTarget,normalTarget]');
assert.equal(run('canTowerTarget(normalTower,ghostTarget)'),false);
assert.equal(run('canTowerTarget(specTower,ghostTarget)'),true);
assert.equal(run('chooseTarget(specTower,[normalTarget,ghostTarget])===ghostTarget'),true);
run('fire(normalTower,ghostTarget)');assert.equal(run('ghostTarget.hp'),20);
approximately(run('damageAgainst(specTower,normalTarget)'),run('specTower.damage*0.95'));
approximately(run('damageAgainst(specTower,ghostTarget)'),run('specTower.damage'));
run('ghostTarget.hp=1;fire(specTower,ghostTarget)');
assert.equal(run('state.currency'),0);
assert.equal(run('destructionEffects.length'),1);
run('fire(specTower,ghostTarget)');assert.equal(run('destructionEffects.length'),1);
run('normalTower.cooldown=100;specTower.cooldown=100;update(1);update(.05)');
assert.equal(run('currencyLights.length'),1);
run('update(.7)');
assert.equal(run('state.currency'),4);
assert.equal(run('healthDamageForOrb({tier:3,ghost:true,isBoss:false})'),13);

// First in-range ghost detection is player-wide, persistent, and reacts on only one closest scout.
run('encyclopediaData=normalizeEncyclopediaData(null);noticedGhostTiers=new Set();reset();tutorialData.completed=true;state.tutorialActive=false;const farScout=createElephant("eyewear",80,100),nearScout=createElephant("eyewear",135,100),waterScout=createElephant("elephant",145,100),firstGhost={special:false,ghost:true,targetable:true,state:"active",tier:3,hp:100,maxHp:100,reward:4,x:150,y:100,seg:0,wave:15};state.towers=[farScout,nearScout,waterScout];state.balls=[firstGhost];detectNewGhostTiers()');
assert.equal(run('noticedGhostTiers.has(3)'),true);
assert.equal(run('!!nearScout.ghostAlert'),true);
assert.equal(run('!!farScout.ghostAlert'),false);
assert.equal(run('!!waterScout.ghostAlert'),false);
assert.equal(run('encyclopediaRecord("ghost-tier-3").encounteredCount'),1);
assert.equal(run('encyclopediaRecord("ghost-tier-3").defeatCount'),0);
assert.equal(run('knowledgeLights.length'),0);
run('detectNewGhostTiers()');
assert.equal(run('nearScout.ghostAlertQueue.length'),0);
run('updateGhostAlert(nearScout,.9)');
assert.equal(run('nearScout.ghostAlert'),null);
run('const nextGhost={special:false,ghost:true,targetable:true,state:"active",tier:4,hp:100,maxHp:100,reward:5,x:151,y:100,seg:0,wave:20};state.balls=[nextGhost];detectNewGhostTiers();saveEncyclopediaData()');
assert.equal(run('noticedGhostTiers.has(4)'),true);
assert.equal(run('encyclopediaRecord("ghost-tier-4").defeatCount'),0);
run('noticedGhostTiers=new Set();encyclopediaData=loadEncyclopediaData();noticedGhostTiers=new Set(encyclopediaData.noticedGhostTiers)');
assert.deepEqual(Array.from(run('[...noticedGhostTiers].sort((a,b)=>a-b)')),[3,4]);
run('nearScout.ghostAlert=null;nearScout.ghostAlertQueue=[];state.balls=[nextGhost];detectNewGhostTiers()');
assert.equal(run('nearScout.ghostAlert'),null);
run('const undetectedGhost={ghost:true,tier:5,wave:25};recordOrbEscape(undetectedGhost)');
assert.equal(run('encyclopediaRecord("ghost-tier-5").encounteredCount'),0);
assert.equal(run('encyclopediaRecord("ghost-tier-5").escapeCount'),0);
run('noticedGhostTiers=new Set();encyclopediaData=normalizeEncyclopediaData(null);const outOfRangeScout=createElephant("eyewear",50,50),distantGhost={special:false,ghost:true,targetable:true,state:"active",tier:6,hp:100,maxHp:100,x:600,y:600,seg:0,wave:30};state.towers=[outOfRangeScout];state.balls=[distantGhost];detectNewGhostTiers()');
assert.equal(run('noticedGhostTiers.has(6)'),false);
assert.equal(run('encyclopediaRecord("ghost-tier-6").encounteredCount'),0);
run('distantGhost.x=100;distantGhost.y=50;detectNewGhostTiers()');
assert.equal(run('noticedGhostTiers.has(6)'),true);

// Ghost Scout upgrades, base-price refunds, and per-class group penalties.
assert.equal(run('upgradeCost({kind:"elephant",towerType:"eyewear",level:1})'),100);
assert.equal(run('upgradeCost({kind:"elephant",towerType:"eyewear",level:4})'),338);
run('reset();state.currency=5000;const maxSpecs=createElephant("eyewear",50,50);state.towers=[maxSpecs];selectTower(maxSpecs);for(let i=0;i<8;i++)upgradeSelected()');
assert.equal(run('maxSpecs.level'),5);
run('reset();state.currency=0;const soldSpecs=createElephant("eyewear",50,50);soldSpecs.level=5;applyLevelStats(soldSpecs);state.towers=[soldSpecs];selectTower(soldSpecs)');
assert.equal(run('ui.sellRefund.textContent'),'63');
run('sellSelected();sellSelected()');
assert.equal(run('state.currency'),63);
run('reset();state.towers=[...Array.from({length:5},(_,i)=>createElephant("elephant",i*10,0)),...Array.from({length:3},(_,i)=>createElephant("eyewear",i*10,30))]');
approximately(run('groupPenaltyMultiplier(state.towers[0])'),.92);
approximately(run('groupPenaltyMultiplier(state.towers[5])'),.96);
run('state.towers=Array.from({length:15},(_,i)=>createElephant(i%2?"eyewear":"elephant",i*10,0));state.placement=null;state.currency=1000;buyEyewear()');
assert.equal(run('state.placement'),null);

// The foodie elephant type has independent stats, targeting, lure immunity, upgrades, refund, and cap.
assert.equal(run('CONFIG.eyewearElephantCost'),125);
assert.equal(run('CONFIG.foodieElephantCost'),150);
assert.deepEqual(Array.from(run('[1,2,3,4].map(level=>upgradeCost({kind:"elephant",towerType:"foodie",level}))')),[125,188,282,422]);
run('reset();const foodieUnit=createElephant("foodie",0,0),foodNormal={special:false,ghost:false,targetable:true,state:"active"},foodGhost={special:false,ghost:true,targetable:true,state:"active"},foodOrb={special:true,ghost:false,targetable:true,state:"active"};state.towers=[foodieUnit]');
approximately(run('foodieUnit.attackSpeed'),.75/.8);
approximately(run('damageAgainst(foodieUnit,foodNormal)'),run('foodieUnit.damage*.98'));
approximately(run('damageAgainst(foodieUnit,foodOrb)'),run('foodieUnit.damage*1.05'));
approximately(run('attackCooldownFor(foodieUnit,foodOrb)'),run('foodieUnit.attackSpeed/1.03'));
assert.equal(run('canTowerTarget(foodieUnit,foodGhost)'),false);
run('const lureWithFoodie={x:0,y:0,attracted:[]};state.towers=[foodieUnit,{towerId:2,towerType:"base",behavior:"home",sold:false,x:20,y:0},{towerId:3,towerType:"eyewear",behavior:"home",sold:false,x:30,y:0}];attractElephants(lureWithFoodie)');
assert.equal(run('lureWithFoodie.attracted.includes(foodieUnit)'),false);
assert.deepEqual(Array.from(run('lureWithFoodie.attracted.map(t=>t.towerId)')),[2,3]);
run('reset();const animatedFoodie=createElephant("foodie",100,100),foodieNormalTarget={special:false,ghost:false,targetable:true,state:"active",tier:0,hp:100,maxHp:100,reward:1,x:120,y:100,seg:0,wave:1};state.towers=[animatedFoodie];state.balls=[foodieNormalTarget];animatedFoodie.cooldown=.5;update(.01)');
assert.equal(run('animatedFoodie.foodFocus'),false);
assert.deepEqual(Object.keys(run('elephantAttachmentAnchors(animatedFoodie).glassesAnchor')).sort(),['x','y']);
assert.equal(run('elephantAttachmentAnchors(animatedFoodie).foodPose.hidden'),false);
run('animatedFoodie.attack=.2');
assert.equal(run('foodieFoodPose(animatedFoodie).raise'),0);
run('const focusedFoodTarget={special:true,ghost:false,targetable:true,state:"active",timerExpired:true,originalSpeed:0,hits:0,tier:0,hp:10,maxHp:10,durability:10,maxDurability:10,reward:10,x:120,y:100,seg:0,wave:20};state.balls=[focusedFoodTarget];animatedFoodie.cooldown=.5;update(.01)');
assert.equal(run('animatedFoodie.foodFocus'),true);
assert.equal(run('foodieFoodPose(animatedFoodie).hidden'),true);
run('animatedFoodie.cooldown=0;update(.01)');
approximately(run('animatedFoodie.cooldown'),run('attackCooldownFor(animatedFoodie,focusedFoodTarget)'));
run('window.matchMedia=()=>({matches:true})');
assert.equal(run('prefersReducedMotion()'),true);
run('drawElephant(animatedFoodie,false,true,false);drawGhostAlert(nearScout);window.matchMedia=undefined');
run('reset();state.currency=0;const soldFoodie=createElephant("foodie",50,50);soldFoodie.level=5;applyLevelStats(soldFoodie);state.towers=[soldFoodie];selectTower(soldFoodie)');
assert.equal(run('ui.sellRefund.textContent'),'75');
run('sellSelected();sellSelected()');
assert.equal(run('state.currency'),75);
run('reset();state.currency=9999;state.towers=[...Array.from({length:15},(_,i)=>createElephant(i%2?"eyewear":"elephant",i,0)),...Array.from({length:5},(_,i)=>createElephant("foodie",i,20))];state.papayas=Array.from({length:4},(_,i)=>({kind:"papaya",x:i,y:40,incomeEffect:1.2}));buyFoodie()');
assert.equal(run('state.placement'),null);
assert.equal(run('reservedElephantCount()'),8);
assert.equal(run('reservedFoodieCount()'),5);
assert.equal(run('reservedTotalUnitCount()'),20);
// Per-elephant caps are data-driven and independently enforced by both the
// shop reservation and final placement validation. Over-cap saves remain safe.
run('reset();state.currency=9999;state.towers=Array.from({length:6},(_,i)=>createElephant("eyewear",i,0));state.placement=null');
assert.equal(run('canReserveGhostScout()'),true);
assert.equal(run('canPlaceReservedElephant("eyewear")'),true);
run('state.towers.push(createElephant("eyewear",70,0));updateUI();buyEyewear()');
assert.equal(run('canReserveGhostScout()'),false);
assert.equal(run('canPlaceReservedElephant("eyewear")'),false);
assert.equal(run('state.placement'),null);
assert.equal(run('extendedUI.ghostScoutCount.textContent'),'Ghost Scout Elephants: 7/7');
// Ghost Scouts have an independent seven-unit cap.  A full Normal/Foodie/Gas
// roster must not consume any Ghost Scout reservation or final-placement slot.
run('reset();state.currency=9999;state.towers=[...Array.from({length:15},(_,i)=>createElephant("elephant",i,0)),...Array.from({length:5},(_,i)=>createElephant("foodie",i,20)),...Array.from({length:5},(_,i)=>createElephant("gas",i,40))];state.placement=null;updateUI()');
assert.equal(run('ghostScoutCount()'),0);
assert.equal(run('extendedUI.ghostScoutCount.textContent'),'Ghost Scout Elephants: 0/7');
assert.equal(run('canReserveGhostScout()'),true);
assert.equal(run('canPlaceReservedElephant("eyewear")'),true);
run('buyEyewear()');
assert.equal(run('state.placement'),'eyewear');
run('cancelPlacement();state.towers.push(...Array.from({length:7},(_,i)=>createElephant("eyewear",i,60)));updateUI()');
assert.equal(run('ghostScoutCount()'),7);
assert.equal(run('canReserveGhostScout()'),false);
assert.equal(run('canPlaceReservedElephant("eyewear")'),false);
assert.equal(run('extendedUI.ghostScoutCount.textContent'),'Ghost Scout Elephants: 7/7');
assert.equal(run('ui.buyEyewear.title'),'Ghost Scout limit reached: 7/7.');
run('const soldGhostScout=state.towers.find(t=>t.towerType==="eyewear");soldGhostScout.sold=true;updateUI()');
assert.equal(run('ghostScoutCount()'),6);
assert.equal(run('canReserveGhostScout()'),true);
run('state.towers.find(t=>t.towerType==="gas").sold=true;updateUI()');
assert.equal(run('ghostScoutCount()'),6);
assert.equal(run('canReserveGhostScout()'),true);
run('reset();state.currency=9999;state.towers=Array.from({length:5},(_,i)=>createElephant("gas",i,0));updateUI();buyGasMask()');
assert.equal(run('canReserveGasMask()'),false);
assert.equal(run('canPlaceReservedElephant("gas")'),false);
assert.equal(run('state.placement'),null);
assert.equal(run('extendedUI.gasMaskCount.textContent'),'Fume Immune / Gas Mask Elephants: 5/5');
run('reset();state.currency=9999;state.towers=Array.from({length:5},(_,i)=>createElephant("foodie",i,0));updateUI();buyFoodie()');
assert.equal(run('canReserveFoodie()'),false);
assert.equal(run('canPlaceReservedElephant("foodie")'),false);
assert.equal(run('extendedUI.foodieCount.textContent'),'Foodie Elephants: 5/5');
run('state.towers=Array.from({length:8},(_,i)=>createElephant("eyewear",i,0));updateUI()');
assert.equal(run('canPlaceReservedElephant("eyewear")'),false);
run('reset();state.currency=9999;state.towers=[...Array.from({length:15},(_,i)=>createElephant(i%2?"eyewear":"elephant",i,0)),...Array.from({length:5},(_,i)=>createElephant("foodie",i,20))];state.papayas=Array.from({length:4},(_,i)=>({kind:"papaya",x:i,y:40,incomeEffect:1.2}));buyPapaya()');assert.equal(run('state.placement'),'papaya');assert.equal(run('reservedTotalUnitCount()'),20);
run('cancelPlacement();state.papayas.push({kind:"papaya",x:10,y:40,incomeEffect:1.2});buyPapaya()');assert.equal(run('state.placement'),null);
run('buyGoldenPapaya()');assert.equal(run('state.placement'),'goldenPapaya');assert.equal(run('reservedTotalUnitCount()'),20);
run('cancelPlacement();buyPapaya()');assert.equal(run('state.placement'),null);

// Destruction reserves rewards, prevents duplicate hits, and settles both collection paths once.
run('encyclopediaData=normalizeEncyclopediaData(null);reset();state.currency=0;state.waveJobs=[{wave:20,total:2,spawned:2,resolved:0,destroyed:0,rewarded:false}];const collectionTower=createElephant("elephant",100,100),collectionOrb={special:false,ghost:false,targetable:true,state:"active",tier:4,hp:1,maxHp:100,reward:5,x:110,y:100,seg:0,wave:20};state.towers=[collectionTower];state.balls=[collectionOrb];fire(collectionTower,collectionOrb);fire(collectionTower,collectionOrb)');
assert.equal(run('state.currency'),0);
assert.equal(run('state.balls.length'),0);
assert.equal(run('destructionEffects.length'),1);
assert.equal(run('encyclopediaState(encyclopediaRecord("tier-4"))'),'discoveryPending');
run('setCameraY(680);update(1);draw();update(.05)');
assert.equal(run('currencyLights.length'),1);
assert.equal(run('knowledgeLights.length'),1);
const discoveryStartY=run('knowledgeLights[0].startScreenY');
run('setCameraY(0)');
assert.equal(run('knowledgeLights[0].startScreenY'),discoveryStartY);
run('update(.9)');
assert.equal(run('state.currency'),5);
assert.equal(run('encyclopediaState(encyclopediaRecord("tier-4"))'),'discovered');
run('encyclopediaData=normalizeEncyclopediaData(null);reset();state.currency=0;state.waveJobs=[{wave:30,total:3,spawned:3,resolved:0,destroyed:0,rewarded:false}];const simultaneousTower=createElephant("elephant",0,0),sameA={special:false,ghost:false,targetable:true,state:"active",tier:6,hp:1,maxHp:1,reward:7,x:0,y:0,seg:0,wave:30},sameB={special:false,ghost:false,targetable:true,state:"active",tier:6,hp:1,maxHp:1,reward:7,x:1,y:0,seg:0,wave:30};state.towers=[simultaneousTower];state.balls=[sameA,sameB];fire(simultaneousTower,sameA);fire(simultaneousTower,sameB);update(1);update(.05)');
assert.equal(run('knowledgeLights.length'),1);
assert.equal(run('currencyLights.length'),1);
run('settlePendingCollections()');
assert.equal(run('state.currency'),14);
assert.equal(run('encyclopediaState(encyclopediaRecord("tier-6"))'),'discovered');
assert.equal(run('currencyLights.length+knowledgeLights.length+destructionEffects.length'),0);

// Tutorial start, every-step skipping, replay safety, completion, and persistence.
run('tutorialData=normalizeTutorialData(null);state.tutorialActive=false;startTutorialIfNeeded()');
assert.equal(run('state.tutorialActive'),true);
assert.equal(run('state.gameSpeed'),1);
assert.equal(run('state.autoWaves'),false);
assert.equal(run('TUTORIAL_STEPS.length'),23);

// Tutorial placement guidance is world-space, useful for Wave 1, and reacts to occupancy and camera changes.
run('reset();tutorialData=normalizeTutorialData({started:true,step:6});state.tutorialActive=true;state.placement="elephant";state.cameraY=0;tutorialPlacementGuide={signature:"",recommended:null,fallback:[]};updateTutorialPlacementGuide()');
assert.equal(run('tutorialPlacementGuidanceActive()'),true);
assert.ok(run('tutorialPlacementGuide.recommended!==null'));
assert.equal(run('validPlacement(tutorialPlacementGuide.recommended)'),true);
assert.equal(run('usefulTutorialPlacement(tutorialPlacementGuide.recommended)'),true);
assert.ok(run('tutorialTrackCoverage(tutorialPlacementGuide.recommended)')>=run('CONFIG.TUTORIAL_MINIMUM_TRACK_COVERAGE'));
assert.ok(run('tutorialPlacementGuide.recommended.y')>=run('state.cameraY'));
assert.ok(run('tutorialPlacementGuide.recommended.y')<=run('state.cameraY+viewportWorldHeight()'));
assert.equal(run('earlyTrackSegments().some(segment=>pointSegmentDistance(tutorialPlacementGuide.recommended,segment.a,segment.b)<=CONFIG.ELEPHANT_RADIUS)'),true);
assert.ok(run('tutorialPlacementCandidates().length')>1);
assert.equal(run('usefulTutorialPlacement(tutorialPlacementCandidates()[1])'),true);
run('const firstTutorialRecommendation={...tutorialPlacementGuide.recommended};state.towers=[createElephant("elephant",firstTutorialRecommendation.x,firstTutorialRecommendation.y)];updateTutorialPlacementGuide()');
assert.equal(run('validPlacement(firstTutorialRecommendation)'),false);
assert.ok(run('tutorialPlacementGuide.recommended===null||tutorialPlacementGuide.recommended.x!==firstTutorialRecommendation.x||tutorialPlacementGuide.recommended.y!==firstTutorialRecommendation.y'));
run('state.towers=[];setCameraY(400);tutorialPlacementGuide.signature="";updateTutorialPlacementGuide()');
assert.ok(run('tutorialPlacementGuide.recommended!==null'));
assert.ok(run('tutorialPlacementGuide.recommended.y')>=run('state.cameraY'));
assert.ok(run('tutorialPlacementGuide.recommended.y')<=run('state.cameraY+viewportWorldHeight()'));
assert.equal(run('usefulTutorialPlacement(tutorialPlacementGuide.recommended)'),true);
run('state.viewportWorldHeight=420;tutorialPlacementGuide.signature="";updateTutorialPlacementGuide()');
assert.ok(run('tutorialPlacementGuide.recommended!==null'));
assert.ok(run('tutorialPlacementGuide.recommended.y')<=run('state.cameraY+viewportWorldHeight()'));
run('state.viewportWorldHeight=680;tutorialPlacementGuide.signature="";updateTutorialPlacementGuide()');
assert.equal(run('validPlacement({x:100,y:1300})'),true);
assert.equal(run('placementAllowed({x:100,y:1300})'),false);
assert.match(run('TUTORIAL_STEPS[8].text'),/Place your Water Elephant here so it can reach the track\./);
assert.match(run('TUTORIAL_STEPS[9].text'),/free starter Water Elephant/);
run('reset();tutorialData=normalizeTutorialData({started:true,step:9});state.tutorialActive=true;state.towers=[createElephant("elephant",350,370)];state.starterGift={firstPaidPurchased:true,paidPlacementPending:false,granted:true,giftPlacementPending:true,giftPlaced:false,giftStartWaived:false};state.placement="starterGiftElephant";state.cameraY=0;tutorialPlacementGuide={signature:"",recommended:null,fallback:[]};updateTutorialPlacementGuide()');
assert.equal(run('tutorialPlacementGuidanceActive()'),true);
assert.ok(run('tutorialPlacementGuide.recommended!==null'));
assert.deepEqual(Array.from(run('[tutorialPlacementGuide.recommended.x,tutorialPlacementGuide.recommended.y]')),[568,365]);
assert.equal(run('tutorialPlacementGuide.fallback.length'),0);
assert.equal(run('validPlacement(TUTORIAL_STARTER_GIFT_TARGET)'),true);
assert.ok(run('tutorialTrackCoverage(TUTORIAL_STARTER_GIFT_TARGET)>400'));
assert.equal(run('[3,4,5].every(index=>segmentLengthInsideCircle(TUTORIAL_STARTER_GIFT_TARGET,path[index],path[index+1],CONFIG.ELEPHANT_RADIUS)>0)'),true);
assert.equal(run('placementAllowed({x:100,y:1300})'),true);
run('state.viewportWorldWidth=430;state.viewportWorldHeight=700;state.cameraX=0;state.cameraY=0;focusStarterGiftTutorialTarget()');
assert.ok(run('TUTORIAL_STARTER_GIFT_TARGET.x>=state.cameraX&&TUTORIAL_STARTER_GIFT_TARGET.x<=state.cameraX+viewportWorldWidth()'));
assert.ok(run('TUTORIAL_STARTER_GIFT_TARGET.y>=state.cameraY&&TUTORIAL_STARTER_GIFT_TARGET.y<=state.cameraY+viewportWorldHeight()'));
assert.match(fs.readFileSync('./game.js','utf8'),/Place the elephant closer to the track so it can attack passing orbs\./);
run('tutorialData.step=6;tutorialAction("placed")');
assert.equal(run('tutorialData.step'),9);
run('replayTutorial()');
assert.equal(run('tutorialPlacementGuide.signature'),'');
assert.equal(run('lowerMapDiscovered'),false);
assert.equal(run('state.cameraY'),0);
assert.equal(run('extendedUI.scrollDiscoveryHint.classList.contains("hidden")'),false);
run('reset()');
assert.equal(run('tutorialPlacementGuide.recommended'),null);

assert.equal(run('(()=>{for(let step=0;step<CONFIG.TUTORIAL_STEP_COUNT;step++){tutorialData=normalizeTutorialData({started:true,step});state.tutorialActive=true;skipTutorial();if(!tutorialData.completed||state.tutorialActive)return false}return true})()'),true);
run('tutorialData=normalizeTutorialData({completed:true,contexts:{ghost:true},step:7});saveTutorialData();tutorialData=loadTutorialData()');
assert.equal(run('tutorialData.step'),7);
assert.equal(run('tutorialData.contexts.ghost'),true);
run('state.currency=321;state.towers=[createElephant("elephant",1,1)];encyclopediaData.records["tier-0"]={...blankEncyclopediaRecord(),encounteredCount:1};const replayCurrency=state.currency,replayTowers=state.towers.length,replayEntries=Object.keys(encyclopediaData.records).length;replayTutorial()');
assert.equal(run('state.currency'),run('replayCurrency'));
assert.equal(run('state.towers.length'),run('replayTowers'));
assert.equal(run('Object.keys(encyclopediaData.records).length'),run('replayEntries'));
run('lowerMapDiscovered=false;saveLowerMapDiscovery();state.cameraY=0;tutorialData.step=21;state.tutorialActive=true;renderTutorial()');
assert.equal(run('extendedUI.tutorialContinue.disabled'),true);
assert.match(run('extendedUI.tutorialText.textContent'),/The track continues below\. Scroll down to see the rest of the map\./);
run('setCameraY(CONFIG.LOWER_MAP_DISCOVERY_SCROLL)');
assert.equal(run('tutorialData.step'),22);
assert.equal(run('lowerMapDiscovered'),true);
run('tutorialData.step=22;state.tutorialActive=true;advanceTutorial()');
assert.equal(run('tutorialData.completed'),true);
run('tutorialData=normalizeTutorialData({completed:true,contexts:{}});state.tutorialActive=false;showContextTutorial("ghost","Ghost help","#buyEyewear")');
assert.equal(run('tutorialData.contexts.ghost'),true);
run('state.contextTutorial=null;showContextTutorial("ghost","Duplicate","#buyEyewear")');
assert.equal(run('state.contextTutorial'),null);

run('reset();updateWaveDisplay()');assert.equal(run('extendedUI.waveCenterLabel.textContent'),'Next Wave: 1 / 50');
run('launchWave();updateWaveDisplay()');assert.equal(run('extendedUI.waveCenterLabel.textContent'),'Wave 1 / 50');
run('state.autoCountdown=2.4;updateWaveDisplay()');assert.equal(run('extendedUI.waveCountdown.textContent'),'Next wave starts in 3…');

// Encyclopedia records are data-driven, migrate safely, and count each outcome exactly once.
assert.equal(run('Object.keys(normalizeEncyclopediaData("not-json").records).length'),0);
assert.equal(run('normalizeEncyclopediaData({version:0,records:{"tier-0":{encounteredCount:-4,defeatCount:2.8,escapeCount:"bad",firstEncounterWave:0}}}).records["tier-0"].defeatCount'),2);
run('encyclopediaData=normalizeEncyclopediaData(null)');
assert.deepEqual(
  Array.from(run('encyclopediaEntries().filter(entry=>entry.category==="normal").map(entry=>entry.tier)')),
  Array.from({length:11},(_,tier)=>tier)
);
assert.equal(run('encyclopediaEntries().length'),14);
run('const ghostEntry={tier:7,ghost:true,wave:35};recordOrbEncounter(ghostEntry)');
assert.equal(run('encyclopediaRecord("ghost-tier-7").encounteredCount'),1);
assert.equal(run('encyclopediaRecord("tier-7").encounteredCount'),0);
run('const ghostUnlockIds=recordOrbDefeat(ghostEntry);completeEncyclopediaUnlock(ghostUnlockIds);showEncyclopediaDetailWithGhost("tier-7")');
assert.equal(run('encyclopediaRecord("ghost-tier-7").defeatCount'),1);
assert.equal(run('ui.encyclopediaDetail.innerHTML.includes("GHOST VARIANT")'),true);
run('const ghostEscape={tier:8,ghost:true,wave:40};recordOrbEncounter(ghostEscape);recordOrbEscape(ghostEscape);recordOrbEscape(ghostEscape)');
assert.equal(run('encyclopediaRecord("ghost-tier-8").escapeCount'),1);
assert.equal(run('encyclopediaRecord("ghost-tier-8").defeatCount'),0);
assert.equal(run('encyclopediaState(encyclopediaRecord("tier-0"))'),'undiscovered');
run('const seenOnly={tier:0,wave:1};recordOrbEncounter(seenOnly);recordOrbEncounter(seenOnly)');
assert.equal(run('encyclopediaRecord("tier-0").encounteredCount'),1);
assert.equal(run('encyclopediaState(encyclopediaRecord("tier-0"))'),'undiscovered');
run('recordOrbDefeat(seenOnly);recordOrbDefeat(seenOnly)');
assert.equal(run('encyclopediaRecord("tier-0").defeatCount'),1);
assert.equal(run('encyclopediaState(encyclopediaRecord("tier-0"))'),'discoveryPending');
run('completeEncyclopediaUnlock(["tier-0"])');
assert.equal(run('encyclopediaState(encyclopediaRecord("tier-0"))'),'discovered');
run('const escapedEntry={tier:1,wave:5};recordOrbEncounter(escapedEntry);recordOrbEscape(escapedEntry);recordOrbEscape(escapedEntry)');
assert.equal(run('encyclopediaRecord("tier-1").encounteredCount'),1);
assert.equal(run('encyclopediaRecord("tier-1").escapeCount'),1);
assert.equal(run('encyclopediaRecord("tier-1").defeatCount'),0);
run('for(let i=0;i<4;i++){const duplicate={tier:2,wave:10};recordOrbEncounter(duplicate);recordOrbDefeat(duplicate)}');
assert.equal(run('encyclopediaRecord("tier-2").encounteredCount'),4);
assert.equal(run('encyclopediaRecord("tier-2").defeatCount'),4);

// Both attack destruction and elephant eating complete the same special-food entry.
run('reset();state.waveJobs=[{wave:10,total:3,spawned:3,resolved:0,destroyed:0,rewarded:false}];const foodAttack={special:true,state:"active",targetable:true,rewarded:false,x:0,y:0,attracted:[],reward:10,wave:10};const foodEat={special:true,state:"eating",targetable:false,rewarded:false,x:0,y:0,attracted:[],reward:10,wave:10};state.balls=[foodAttack,foodEat];recordOrbEncounter(foodAttack);recordOrbEncounter(foodEat);defeatSpecial(foodAttack,false);defeatSpecial(foodEat,true)');
assert.equal(run('encyclopediaRecord("special-food").encounteredCount'),2);
assert.equal(run('encyclopediaRecord("special-food").defeatCount'),2);

// Starting later discovers only the type that actually spawns, and restart preserves progress.
run('encyclopediaData=normalizeEncyclopediaData(null);reset();const directJob={wave:25,total:1,normalTotal:1,spawnSequence:[{special:false,tier:5}],spawned:0,resolved:0,destroyed:0,rewarded:false};spawnBall(directJob)');
assert.equal(run('encyclopediaRecord("tier-5").encounteredCount'),1);
assert.equal(run('Object.values(encyclopediaData.records).filter(record=>record.encounteredCount>0).length'),1);
run('saveEncyclopediaData();reset()');
assert.equal(run('encyclopediaRecord("tier-5").encounteredCount'),1);
run('encyclopediaData=normalizeEncyclopediaData(null);encyclopediaData=loadEncyclopediaData()');
assert.equal(run('encyclopediaRecord("tier-5").encounteredCount'),1);
run('localStorage.setItem(ENCYCLOPEDIA_STORAGE_KEY,"{broken");encyclopediaData=loadEncyclopediaData()');
assert.equal(run('Object.keys(encyclopediaData.records).length'),0);

// The modal pauses simulation, renders locked entries, filters, and produces speed-independent notices.
run('ui.encyclopediaCategory.value="all";ui.encyclopediaTier.value="all";ui.encyclopediaDiscovered.checked=false;const encyclopediaPauseTime=state.gameTime;openEncyclopedia();update(5)');
assert.equal(run('state.paused'),true);
assert.equal(run('state.gameTime'),run('encyclopediaPauseTime'));
assert.equal(run('ui.encyclopediaGrid.innerHTML.includes("???")'),true);
run('[1,1.5,2].forEach(speed=>{state.gameSpeed=speed;showEncyclopediaNotice(`Orb Encountered at ${speed}`)})');
assert.equal(run('ui.encyclopediaNotification.textContent'),'Orb Encountered at 2');
run('closeEncyclopedia()');
assert.equal(run('state.paused'),false);

// Debug activation, password, and command submissions remain reusable after closing.
run('reset();tutorialData.completed=true;state.tutorialActive=false;var reusableSubmit={prevented:0,preventDefault(){this.prevented++}};var debugStartCurrency=state.currency');
run('openOwnerCode();debugUI.codeInput.value="who is your daddy";submitOwnerCode(reusableSubmit);debugUI.passwordInput.value="Because I am the owner";setPasswordVisibility(debugUI.passwordInput,debugUI.passwordVisibility,true)');
assert.equal(run('debugUI.passwordInput.type'),'text');
assert.equal(run('debugUI.passwordInput.value'),'Because I am the owner');
run('setPasswordVisibility(debugUI.passwordInput,debugUI.passwordVisibility,false);closeOwnerPassword()');
assert.equal(run('debugUI.passwordInput.type'),'password');
assert.equal(run('debugUI.passwordInput.value'),'');
for(let attempt=0;attempt<3;attempt++){
  run('openOwnerCode();debugUI.codeInput.value="who is your daddy";submitOwnerCode(reusableSubmit)');
  assert.equal(run('debugUI.codeModal.classList.contains("hidden")'),true);
  run('debugUI.passwordInput.value="Because I am the owner";submitOwnerPassword(reusableSubmit)');
  assert.equal(run('state.debugConsoleOpen'),true);
  run(`debugUI.input.value="${attempt?'/money 100':'/help'}";submitDebugCommand(reusableSubmit)`);
  run('closeDebugConsole()');
  assert.equal(run('state.debugUnlocked'),false);
}
assert.equal(run('state.currency'),run('debugStartCurrency+200'));
assert.equal(run('reusableSubmit.prevented'),10);
run('openOwnerCode();debugUI.codeInput.value="wrong";submitOwnerCode(reusableSubmit)');
assert.equal(run('debugUI.codeModal.classList.contains("hidden")'),false);
run('debugUI.codeInput.value="who is your daddy";submitOwnerCode(reusableSubmit);debugUI.passwordInput.value="wrong";submitOwnerPassword(reusableSubmit)');
assert.equal(run('debugUI.passwordModal.classList.contains("hidden")'),true);
assert.equal(run('debugUI.passwordInput.value'), '');

// Admin credentials are exact and its dispatcher cannot reach Owner-only commands.
run('reset();tutorialData.completed=true;state.tutorialActive=false;var adminStartCurrency=state.currency;openAdminCode();adminDebugUI.codeInput.value="who is your mommy ";submitAdminCode(reusableSubmit)');
assert.equal(run('adminDebugUI.codeModal.classList.contains("hidden")'),false);
assert.equal(run('adminDebugUI.codeMessage.textContent'),'Incorrect admin code.');
assert.equal(run('state.currency'),run('adminStartCurrency'));
run('adminDebugUI.codeInput.value="Who is your mommy";submitAdminCode(reusableSubmit)');
assert.equal(run('adminDebugUI.codeMessage.textContent'),'Incorrect admin code.');
run('adminDebugUI.codeInput.value="who is your mommy";submitAdminCode(reusableSubmit);adminDebugUI.passwordInput.value="because I am the admin";submitAdminPassword(reusableSubmit)');
assert.equal(run('adminDebugUI.passwordModal.classList.contains("hidden")'),false);
assert.equal(run('adminDebugUI.passwordMessage.textContent'),'Incorrect admin password.');
assert.equal(run('adminDebugUI.passwordInput.value'),'');
assert.equal(run('state.currency'),run('adminStartCurrency'));
run('adminDebugUI.passwordInput.value="Because I am the admin";setPasswordVisibility(adminDebugUI.passwordInput,adminDebugUI.passwordVisibility,true)');
assert.equal(run('adminDebugUI.passwordInput.type'),'text');
assert.equal(run('adminDebugUI.passwordInput.value'),'Because I am the admin');
run('setPasswordVisibility(adminDebugUI.passwordInput,adminDebugUI.passwordVisibility,false)');
assert.equal(run('adminDebugUI.passwordInput.type'),'password');
run('adminDebugUI.passwordInput.value="Because I am theadmin";submitAdminPassword(reusableSubmit)');
assert.equal(run('adminDebugUI.passwordMessage.textContent'),'Incorrect admin password.');
run('adminDebugUI.passwordInput.value="Because I am the admin";submitAdminPassword(reusableSubmit)');
assert.equal(run('state.adminDebugConsoleOpen'),true);
assert.equal(run('state.adminDebugUnlocked'),true);
run('executeAdminDebugCommand("/spawn engineer 1");executeAdminDebugCommand("/money 15")');
assert.equal(run('state.balls.filter(orb=>orb.specialType==="engineer").length'),1);
assert.equal(run('state.currency'),run('adminStartCurrency+15'));
run('adminDebugWrite=(message,kind)=>{state.adminDebugMessage=message;state.adminDebugKind=kind};var adminOrbCount=state.balls.length;executeAdminDebugCommand("/kill all");var adminOwnerOnlyMessage=state.adminDebugMessage;executeAdminDebugCommand("/win");var adminWinMessage=state.adminDebugMessage;executeAdminDebugCommand("/map");var adminMapMessage=state.adminDebugMessage;executeAdminDebugCommand("/clear orbs");var adminClearMessage=state.adminDebugMessage;executeAdminDebugCommand("/does-not-exist");var adminUnknownMessage=state.adminDebugMessage');
assert.equal(run('state.balls.length'),run('adminOrbCount'));
assert.equal(run('adminOwnerOnlyMessage'),'This command is only available in the Owner Debug Console.');
assert.equal(run('adminWinMessage'),'This command is only available in the Owner Debug Console.');
assert.equal(run('adminMapMessage'),'This command is only available in the Owner Debug Console.');
assert.equal(run('adminClearMessage'),'This command is only available in the Owner Debug Console.');
assert.equal(run('adminUnknownMessage'),'Unknown command. Type /help for commands.');
run('closeAdminDebugConsole()');
assert.equal(run('state.adminDebugConsoleOpen'),false);
assert.equal(run('state.adminDebugUnlocked'),false);
run('document.activeElement=canvas;var adminBacktickPrevented=false;handleAdminDebugKeydown({key:"`",preventDefault(){adminBacktickPrevented=true}})');
assert.equal(run('adminBacktickPrevented'),true);
assert.equal(run('adminDebugUI.codeModal.classList.contains("hidden")'),false);
run('adminDebugUI.codeInput.value="who is your mommy";submitAdminCode(reusableSubmit);adminDebugUI.passwordInput.value="Because I am the admin";submitAdminPassword(reusableSubmit)');
assert.equal(run('state.adminDebugConsoleOpen'),true);
run('reset()');
assert.equal(run('state.adminDebugConsoleOpen||state.adminDebugUnlocked'),false);
assert.equal(run('adminDebugUI.codeModal.classList.contains("hidden")&&adminDebugUI.passwordModal.classList.contains("hidden")&&adminDebugUI.modal.classList.contains("hidden")'),true);
assert.equal(run('debugUI.passwordInput.value'), '');
assert.equal(run('adminDebugUI.passwordInput.value'), '');
run('openOwnerCode();debugUI.codeInput.value="who is your daddy";submitOwnerCode(reusableSubmit);debugUI.passwordInput.value="Because I am the owner";submitOwnerPassword(reusableSubmit)');
assert.equal(run('state.debugConsoleOpen'),true);
run('closeDebugConsole()');

// Owner-only kill destroys the requested targets while retaining Engineer holes.
run('reset();tutorialData.completed=true;state.tutorialActive=false;debugWrite=(message,kind)=>{state.debugMessage=message;state.debugKind=kind};debugSpecialOrb("engineer");var killedEngineer=state.balls[0];engineerDigComplete(killedEngineer);executeDebugCommand("/kill engineer")');
assert.equal(run('state.balls.some(orb=>orb.specialType==="engineer")'),false);
assert.equal(run('state.engineerHoles.length>=1'),true);

assert.equal(run('state.engineerHoles[0].repairing'),false);
run('debugNormalOrb(0,false);debugNormalOrb(0,true);debugSpecialOrb("food");debugSpecialOrb("fume");state.balls.push({special:false,isBoss:true,ghost:false,state:"active",targetable:true,x:path[0].x,y:path[0].y,hp:100,maxHp:100,tier:10,reward:0,wave:0});executeDebugCommand("/kill boss")');
assert.equal(run('state.balls.some(orb=>orb.isBoss)'),false);
assert.equal(run('state.balls.length'),4);
run('executeDebugCommand("/kill all")');
assert.equal(run('state.balls.length'),0);
assert.equal(run('state.engineerHoles.length>=1'),true);

// Touch controls use a bounded camera zoom and the phone drawer can switch between shop and stats.
run('reset();state.touchZoom=1;resizeGameViewport();var mobileBaseViewport=viewportWorldHeight();applyTouchZoom(9,{x:560,y:340})');
assert.equal(run('state.touchZoom'),2.4);
assert.equal(run('viewportWorldHeight()<mobileBaseViewport'),true);
run('mobileDrawer("shop")');
assert.equal(run('mobileUI.aside.classList.contains("mobile-open")'),true);

// Fume Orbs select the closest eligible elephants, cancel attacks immediately,
// move them safely away, ignore gas masks/other lures, and return them exactly.
run('reset();tutorialData.completed=true;state.tutorialActive=false;var fumeNear=createElephant("elephant",100,220),fumeSecond=createElephant("eyewear",100,320),fumeFar=createElephant("elephant",100,600),fumeGas=createElephant("gas",100,145),fumeFoodBusy=createElephant("elephant",100,420),otherFoodOrb={special:true,specialType:"food",state:"active",attracted:[fumeFoodBusy]};fumeFoodBusy.lureOrb=otherFoodOrb;fumeFoodBusy.behavior="following";fumeNear.attack=.28;fumeSecond.attack=.28;fumeGas.attack=.28;sprays=[{tower:fumeNear},{tower:fumeSecond},{tower:fumeGas}];state.towers=[fumeNear,fumeSecond,fumeFar,fumeGas,fumeFoodBusy];var testedFume={special:true,specialType:"fume",state:"active",targetable:true,x:0,y:115,attracted:[]};state.balls=[testedFume];var fumeNearHome={x:fumeNear.x,y:fumeNear.y},fumeSecondHome={x:fumeSecond.x,y:fumeSecond.y};affectElephants(testedFume)');
assert.deepEqual(Array.from(run('testedFume.attracted.map(t=>t.towerId)')),Array.from(run('[fumeNear.towerId,fumeSecond.towerId]')));
assert.equal(run('fumeNear.behavior'),'fleeingFumeOrb');
assert.equal(run('fumeNear.attack'),0);
assert.equal(run('sprays.some(s=>s.tower===fumeNear||s.tower===fumeSecond)'),false);
assert.equal(run('fumeGas.behavior'),'home');
assert.equal(run('fumeGas.attack'),.28);
assert.equal(run('fumeFoodBusy.lureOrb===otherFoodOrb'),true);
assert.equal(run('dist(fumeNear.fleeTo,testedFume)>dist(fumeNearHome,testedFume)'),true);
assert.equal(run('fumeNear.fleeTo.x>=TOWER_R&&fumeNear.fleeTo.x<=CONFIG.WORLD_WIDTH-TOWER_R&&fumeNear.fleeTo.y>=TOWER_R&&fumeNear.fleeTo.y<=CONFIG.WORLD_HEIGHT-TOWER_R'),true);
assert.equal(run('fumeNear.fleeRoute.length'),1);
run('update(.25)');
assert.equal(run('dist(fumeNear,testedFume)>dist(fumeNearHome,testedFume)'),true);
run('releaseElephants(testedFume);state.balls=[];for(let i=0;i<300&&(fumeNear.behavior!=="home"||fumeSecond.behavior!=="home");i++)update(.05)');
assert.deepEqual(Array.from(run('[fumeNear.x,fumeNear.y,fumeSecond.x,fumeSecond.y]')),Array.from(run('[fumeNearHome.x,fumeNearHome.y,fumeSecondHome.x,fumeSecondHome.y]')));
assert.equal(run('fumeNear.fumeAffected'),false);

// Active fumes fill open fear slots when elephants are placed after the orb.
run('reset();tutorialData.completed=true;state.tutorialActive=false;debugSpecialOrb("fume");var lateFume=state.balls[0],lateOne=createElephant("elephant",100,220);state.towers.push(lateOne);scanActiveFumeOrbs(true)');
assert.equal(run('lateOne.behavior'),'fleeingFumeOrb');
run('var lateTwo=createElephant("elephant",100,320);state.towers.push(lateTwo);scanActiveFumeOrbs(true);var lateThree=createElephant("elephant",100,420);state.towers.push(lateThree);scanActiveFumeOrbs(true);var lateGas=createElephant("gas",100,520);state.towers.push(lateGas);scanActiveFumeOrbs(true)');
assert.equal(run('lateFume.attracted.length'),2);
assert.equal(run('lateThree.behavior'),'home');
assert.equal(run('lateGas.behavior'),'home');
run('releaseElephants(lateFume);state.balls=[];for(let i=0;i<200&&(lateOne.behavior!=="home"||lateTwo.behavior!=="home");i++)update(.05)');
assert.deepEqual(Array.from(run('[lateOne.x,lateOne.y,lateTwo.x,lateTwo.y]')),[100,220,100,320]);

// Splash Elephants pulse every valid non-ghost orb in their entire radius once.
run('reset();tutorialData.completed=true;state.tutorialActive=false;const pulseTower=createElephant("splash",500,600),pulseNormalA={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:100,maxHp:100,reward:1,x:510,y:600,seg:0,wave:1},pulseNormalB={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:100,maxHp:100,reward:1,x:500+pulseTower.radius-1,y:600,seg:0,wave:1},pulseFood={special:true,specialType:"food",targetable:true,state:"active",durability:10,maxDurability:10,hp:10,x:490,y:610,seg:0,wave:1},pulseFume={special:true,specialType:"fume",targetable:true,state:"active",durability:10,maxDurability:10,hp:10,x:510,y:610,seg:0,wave:1},pulseGhost={special:false,ghost:true,targetable:true,state:"active",tier:1,hp:100,maxHp:100,reward:1,x:505,y:605,seg:0,wave:1};state.towers=[pulseTower];state.balls=[pulseNormalA,pulseNormalB,pulseFood,pulseFume,pulseGhost];pulseTower.splashPulseCooldown=0;update(.01);for(let i=0;i<38;i++)updateSplashPulse(pulseTower,.03)');
assert.equal(run('pulseNormalA.hp<pulseNormalA.maxHp'),true);
assert.equal(run('pulseNormalB.hp<pulseNormalB.maxHp'),true);
assert.equal(run('pulseFood.durability'),9);
assert.equal(run('pulseFume.durability'),9);
assert.equal(run('pulseGhost.hp'),100);
assert.equal(run('splashPulses.length'),1);
const damageAfterFirstPulse=run('pulseNormalA.hp');
run('update(4.9)');
assert.equal(run('pulseNormalA.hp'),damageAfterFirstPulse);

// An empty Splash Elephant remains ready, then attacks immediately when a valid orb arrives.
run('reset();tutorialData.completed=true;state.tutorialActive=false;const waitingSplash=createElephant("splash",500,600);waitingSplash.splashPulseCooldown=0;state.towers=[waitingSplash];update(.1)');
assert.equal(run('splashPulses.length'),0);
assert.equal(run('waitingSplash.splashPulseState'),'ready');
assert.equal(run('waitingSplash.splashPulseCooldown'),0);
run('const waitingTarget={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:100,maxHp:100,reward:1,x:510,y:600,seg:0,wave:1};state.balls=[waitingTarget];update(.01);for(let i=0;i<38;i++)updateSplashPulse(waitingSplash,.03)');
assert.equal(run('waitingTarget.hp<100'),true);
assert.equal(run('waitingSplash.splashPulseCooldown'),run('CONFIG.SPLASH_PULSE_COOLDOWN'));
assert.equal(run('waitingSplash.splashPulseState'),'coolingDown');

// Smoke-test rendering papayas and high-tier orbs against the canvas stub.
run('state.papayas=[{x:100,y:100,bob:0,incomeEffect:1.2}];state.balls=[4,5,6].map((tier,i)=>({special:false,x:200+i*45,y:100,tier,hp:10,maxHp:20,roll:0,hit:0}));state.balls.push({special:true,x:380,y:100,durability:7,maxDurability:10,roll:0,hit:0});draw()');

// Stress the stub renderer with 25 units and 45 orbs in one frame.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.wave=50;state.waveJobs=[{wave:50,total:45,spawned:45,resolved:0,destroyed:0,rewarded:false,spawnTimer:1}];state.towers=[...Array.from({length:15},(_,i)=>createElephant(i%3===0?"eyewear":"elephant",70+(i%5)*190,80+Math.floor(i/5)*300)),...Array.from({length:5},(_,i)=>createElephant("foodie",120+i*190,1250))];state.papayas=Array.from({length:5},(_,i)=>({kind:"papaya",x:80+i*200,y:660,bob:i,incomeEffect:1.2}));state.balls=buildWaveSequence(50).filter(item=>!item.special).slice(0,45).map((item,i)=>({special:false,ghost:item.ghost,targetable:true,state:"active",x:path[0].x+i,y:path[0].y,seg:0,tier:item.tier,hp:OrbProgression.hpFor(50,item.tier,CONFIG.BALL_HEALTH),maxHp:OrbProgression.hpFor(50,item.tier,CONFIG.BALL_HEALTH),reward:item.tier+1,roll:0,hit:0,wave:50}));update(.016);draw()');
assert.equal(run('state.towers.length+state.papayas.length'),25);
assert.equal(run('state.balls.length'),45);

// Floor management: repair removes hazards, reinforcement needs two hits when every known tile is reinforced, and mines destroy Engineers.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.engineerHoles=[{x:120,y:400,radius:24,repairing:true,playerRepairing:true,repairLife:.01}];update(.02)');
assert.equal(run('(state.engineerHoles||[]).length'),0);
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.floorTiles=[{key:"120:400",x:120,y:400,level:1,damage:0}];const engineer={special:true,specialType:"engineer",state:"active",rewarded:false,attracted:[]};createEngineerHole(engineer);engineerDigComplete(engineer)');
assert.equal(run('(state.engineerHoles||[]).length'),1);
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.floorTiles=[{key:"120:400",x:120,y:400,level:2,damage:0}];const minedEngineer={special:true,specialType:"engineer",state:"active",rewarded:false,attracted:[],reward:1,x:120,y:400};state.balls=[minedEngineer];createEngineerHole(minedEngineer);engineerDigComplete(minedEngineer)');
assert.equal(run('state.balls.includes(minedEngineer)'),false);

run('reset();tutorialData.completed=true;state.tutorialActive=false;state.floorTiles=[{key:"140:420",x:140,y:420,level:2,mineLevel:1,damage:0}];var mineUpgrade=floorActionAt({x:140,y:420})');
assert.equal(run('mineUpgrade.kind'),'upgradeMine');
assert.equal(run('mineUpgrade.cost'),run('CONFIG.landmineLevelTwoUpgradeCost'));

// A Level 2 mine consumes itself, destroys the Engineer, and damages only the two closest extra orbs.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.floorTiles=[{key:"140:420",x:140,y:420,level:2,mineLevel:2,damage:0}];const blastEngineer={special:true,specialType:"engineer",state:"active",targetable:true,rewarded:false,attracted:[],reward:1,x:140,y:420};const blastA={special:false,ghost:false,state:"active",targetable:true,hp:100,maxHp:100,tier:1,reward:1,x:160,y:420};const blastB={special:false,ghost:false,state:"active",targetable:true,hp:100,maxHp:100,tier:1,reward:1,x:180,y:420};const blastC={special:false,ghost:false,state:"active",targetable:true,hp:100,maxHp:100,tier:1,reward:1,x:200,y:420};state.balls=[blastEngineer,blastA,blastB,blastC];createEngineerHole(blastEngineer);engineerDigComplete(blastEngineer)');
assert.equal(run('state.floorTiles[0].level'),1);
assert.equal(run('state.balls.includes(blastEngineer)'),false);

// Engineer burrowing preserves the exact path position and only creates its square tile hole on emergence.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.floorTiles=[{key:"364:252",x:364,y:252,level:0,damage:0}];var burrowEngineer={special:true,specialType:"engineer",state:"active",targetable:true,rewarded:false,attracted:[],x:320,y:252,seg:3,roll:.25,durability:10,maxDurability:10,lureDuration:60,lureElapsed:0};state.balls=[burrowEngineer];createEngineerHole(burrowEngineer);var burrowSaved={...burrowEngineer.digOrigin};for(var burrowStep=0;burrowStep<80&&burrowEngineer.digState;burrowStep++)update(.05)');
assert.equal(run('burrowEngineer.digState'),null);
assert.equal(run('burrowEngineer.state'),'active');
assert.deepEqual(run('({x:burrowEngineer.x,y:burrowEngineer.y,seg:burrowEngineer.seg,roll:burrowEngineer.roll})'),run('burrowSaved'));
assert.equal(run('state.engineerHoles.some(hole=>hole.square&&hole.x===364&&hole.y===252)'),true);
assert.equal(run('blastA.hp'),50);
assert.equal(run('blastB.hp'),50);
assert.equal(run('blastC.hp'),100);

// Level 2 mines create a three-wave recovery state with temporary penalties.
run('reset();tutorialData.completed=true;state.tutorialActive=false;delete achievementData.unlocked["watch-your-step"];state.currentHealth=95;const injuredTower=createElephant("elephant",140,420),injuryTarget={special:false,ghost:false,tier:1};injuredTower.behavior="fleeingFumeOrb";state.towers=[injuredTower];state.floorTiles=[{key:"140:420",x:140,y:420,level:2,mineLevel:2,damage:0}];const healthyDamage=injuryDamageAgainstBase(injuredTower,injuryTarget),healthyCooldown=injuryAttackCooldownBase(injuredTower,injuryTarget);injureElephantWithMine(injuredTower,state.floorTiles[0])');
assert.equal(run('injuredTower.recoveringWaves'),3);
assert.equal(run('injuredTower.injuryVisual'),true);
approximately(run('damageAgainst(injuredTower,injuryTarget)'),run('healthyDamage*.1'));
approximately(run('attackCooldownFor(injuredTower,injuryTarget)'),run('healthyCooldown/.7'));
assert.equal(run('state.floorTiles[0].level'),1);
assert.equal(run('achievementData.unlocked["watch-your-step"]!==undefined'),true);
run('for(let wave=1;wave<=3;wave++)completeRecoveryWave({wave,spawned:1,total:1,resolved:1})');
assert.equal(run('injuredTower.recoveringWaves'),0);
assert.equal(run('injuredTower.injuryVisual'),false);
approximately(run('damageAgainst(injuredTower,injuryTarget)'),run('healthyDamage'));
approximately(run('attackCooldownFor(injuredTower,injuryTarget)'),run('healthyCooldown'));
run('const normalMine={key:"200:420",x:200,y:420,level:2,mineLevel:1,damage:0},safeFleeing=createElephant("elephant",200,420);safeFleeing.behavior="fleeingFumeOrb";state.floorTiles=[normalMine];state.towers=[safeFleeing];update(0)');
assert.equal(run('safeFleeing.injured'),undefined);
assert.equal(run('normalMine.level'),2);

// Engineer fumes follow Fume immunity rules: Gas Mask Elephants stay put.
run('reset();tutorialData.completed=true;state.tutorialActive=false;const engineerFear={special:true,specialType:"engineer",x:150,y:150,attracted:[]},engineerWater=createElephant("elephant",170,150),engineerGas=createElephant("gas",180,150);state.towers=[engineerWater,engineerGas];affectElephants(engineerFear)');
assert.equal(run('engineerWater.behavior'),'fleeingFumeOrb');
assert.equal(run('engineerGas.behavior'),'home');

// Level 5 Splash Elephants must make one permanent specialization choice.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.currency=9999;const levelFiveSplash=createElephant("splash",300,300);levelFiveSplash.level=4;applyLevelStats(levelFiveSplash);state.towers=[levelFiveSplash];selectTower(levelFiveSplash);upgradeSelected()');
assert.equal(run('levelFiveSplash.level'),5);
assert.equal(run('levelFiveSplash.specializationPending'),true);
assert.equal(run('levelFiveSplash.specializationChosen'),false);
assert.equal(run('state.splashSpecializationTower'),run('levelFiveSplash'));
assert.equal(run('state.paused'),false);
assert.equal(run('splashSpecializationUI.modal.classList.contains("hidden")'),false);
assert.equal(run('state.selectedTower'),run('levelFiveSplash'));
run('closeSplashSpecialization()');
assert.equal(run('state.splashSpecializationTower'),null);
assert.equal(run('levelFiveSplash.specializationPending'),true);
assert.equal(run('ui.towerLevel.textContent.includes("SPECIALIZATION REQUIRED")'),true);
run('selectTower(levelFiveSplash)');
assert.equal(run('state.splashSpecializationTower'),run('levelFiveSplash'));
run('chooseSplashSpecialization("standard")');
assert.equal(run('levelFiveSplash.splashSpecialization'),'standard');
assert.equal(run('levelFiveSplash.specializationChosen'),true);
assert.equal(run('levelFiveSplash.specializationPending'),false);
assert.equal(run('levelFiveSplash.name'),'STANDARD SPLASH ELEPHANT');
run('state.currency=9999;selectTower(levelFiveSplash);upgradeSelected()');
assert.equal(run('levelFiveSplash.splashSpecialization'),'standard');
assert.equal(run('state.splashSpecializationTower'),null);
run('const loadedUnspecializedSplash=createElephant("splash",500,300);loadedUnspecializedSplash.level=5;applyLevelStats(loadedUnspecializedSplash);state.towers=[levelFiveSplash,loadedUnspecializedSplash];selectTower(loadedUnspecializedSplash)');
assert.equal(run('state.splashSpecializationTower'),run('loadedUnspecializedSplash'));
assert.equal(run('loadedUnspecializedSplash.specializationPending'),true);
run('chooseSplashSpecialization("gas")');
assert.equal(run('loadedUnspecializedSplash.splashSpecialization'),'gas');
assert.equal(run('loadedUnspecializedSplash.specializationChosen'),true);
run('selectTower(loadedUnspecializedSplash)');
assert.equal(run('state.splashSpecializationTower'),null);
run('const chosenSplashTypes=["gas","foodie","ghost"].map((type,index)=>{const tower=createElephant("splash",350+index*60,300);tower.level=5;applyLevelStats(tower);state.splashSpecializationTower=tower;chooseSplashSpecialization(type);return tower.splashSpecialization})');
assert.deepEqual(Array.from(run('chosenSplashTypes')),['gas','foodie','ghost']);

// All four choices keep Splash's AoE stats; non-standard variants reduce final damage by 5%.
run('const specs=["standard","gas","foodie","ghost"].map((specialization,index)=>{const tower=createElephant("splash",400+index*80,300);tower.level=5;applyLevelStats(tower);tower.splashSpecialization=specialization;tower.name=splashSpecializationName(tower);return tower});const specTarget={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:200,maxHp:200,reward:1,x:400,y:300};state.towers=specs');
const standardSplashDamage=run('damageAgainst(specs[0],specTarget)');
approximately(run('damageAgainst(specs[1],specTarget)'),standardSplashDamage*.95);
approximately(run('damageAgainst(specs[2],specTarget)'),standardSplashDamage*.95);
approximately(run('damageAgainst(specs[3],specTarget)'),standardSplashDamage*.95);
assert.equal(run('specs.every(t=>t.radius===specs[0].radius)'),true);

// Ghost Scout Splash includes ghosts in its area-wide pulse; Foodie Splash orders Food Orbs first.
run('const ghostSplash=specs[3],ghostPulse={special:false,ghost:true,targetable:true,state:"active",tier:1,hp:100,maxHp:100,reward:1,x:ghostSplash.x+10,y:ghostSplash.y},normalPulse={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:100,maxHp:100,reward:1,x:ghostSplash.x+18,y:ghostSplash.y};state.balls=[ghostPulse,normalPulse]');
assert.equal(run('splashTargetsInRange(ghostSplash).length'),2);
run('ghostSplash.splashAttack={phase:"spraying",elapsed:0,hitApplied:false};applySplashPulseHit(ghostSplash)');
assert.equal(run('ghostPulse.hp<100&&normalPulse.hp<100'),true);
run('const foodieSplash=specs[2],foodPriorityNormal={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:100,maxHp:100,reward:1,x:foodieSplash.x+10,y:foodieSplash.y},foodPriorityOrb={special:true,specialType:"food",targetable:true,state:"active",durability:10,maxDurability:10,hp:10,x:foodieSplash.x+20,y:foodieSplash.y};state.balls=[foodPriorityNormal,foodPriorityOrb]');
assert.equal(run('splashTargetsInRange(foodieSplash)[0]'),run('foodPriorityOrb'));

// Gas and Foodie Splash variants inherit their respective fear/lure immunities.
run('const gasSplash=specs[1];gasSplash.behavior="home";const gasFume={special:true,specialType:"fume",x:gasSplash.x+10,y:gasSplash.y,attracted:[]};state.towers=[gasSplash];affectElephants(gasFume)');
assert.equal(run('gasSplash.behavior'),'home');
run('foodieSplash.behavior="home";const foodLure={special:true,specialType:"food",x:foodieSplash.x+10,y:foodieSplash.y,attracted:[]};state.towers=[foodieSplash];affectElephants(foodLure)');
assert.equal(run('foodieSplash.behavior'),'home');

// Robot Factories cap at five placements and Mini Robots use Tier 0 scaling while marching backward from the exit.
run('reset();executeDebugCommand("/money 1e99")');
assert.equal(run('state.currencyScientific.exponent'),'99');
assert.equal(run('state.currency'),1e308,'Large debug grants use the existing finite spending sentinel.');
for(const balance of [1e99,10000]){
  run(`reset();tutorialData.completed=true;state.tutorialActive=false;state.currency=${balance};state.towers=[...Array.from({length:15},(_,i)=>({kind:'elephant',towerType:'flame',sold:false,x:60+i*60,y:60})),...Array.from({length:5},(_,i)=>createElephant('gas',60+i*80,150)),...Array.from({length:5},(_,i)=>createElephant('foodie',60+i*80,230)),...Array.from({length:7},(_,i)=>createElephant('eyewear',60+i*80,310))];updateUI()`);
  assert.equal(run('robotFactoryPlacementCheck().allowed'),true);
  if(balance===1e99)run('state.currency=0;delete state.currencyScientific;executeDebugCommand("/money 1e99")');
  assert.equal(run('robotUI.buy.disabled'),false);
  assert.equal(run('canPlaceReservedElephant("robot")'),true);
  run('buyRobotElephant();cancelPlacement();buyRobotElephant()');
  assert.equal(run('robotElephantCount()'),0);
  assert.equal(run('placeRobotFactory({x:0,y:0})'),null);
  assert.equal(run('robotElephantCount()'),0);
  run(`var factoryTiles=[];for(let y=400;y<CONFIG.WORLD_HEIGHT-60&&factoryTiles.length<5;y+=90)for(let x=60;x<CONFIG.WORLD_WIDTH-60&&factoryTiles.length<5;x+=90){if(validPlacement({x,y})){if(factoryTiles.length===4){const owner=state.towers.find(t=>t.towerType==='robot');while(activeMiniRobotCount()<ROBOT_MINI_GLOBAL_LIMIT)createMiniRobot(owner)}buyRobotElephant();if(state.placement==='robot'&&placeRobotFactory({x,y}))factoryTiles.push({x,y})}}`);
  assert.equal(run('robotElephantCount()'),5);
  assert.equal(run('activeMiniRobotCount()'),50);
  assert.equal(run('activeMiniRobotLabel.textContent'),'Active Mini Robots: 50/50');
  assert.equal(run('robotFactoryPlacementCheck().reason'),'Robot Factory limit reached: 5/5');
  assert.equal(run('placeRobotFactory({x:700,y:620})'),null);
  run('state.towers=JSON.parse(JSON.stringify(state.towers.map(finaleTowerSnapshot))).map(restoreFinaleTower);updateUI()');
  assert.equal(run('robotElephantCount()'),5,'Save/load tower serialization preserves the exact factory count.');
  run('selectTower(state.towers.find(t=>t.towerType==="robot"));sellSelected()');
  assert.equal(run('robotElephantCount()'),4);
  assert.equal(run('robotFactoryPlacementCheck().allowed'),true);
  run('buyRobotElephant();placeRobotFactory(factoryTiles[0])');
  assert.equal(run('robotElephantCount()'),5);
}
run(`reset();tutorialData.completed=true;state.tutorialActive=false;state.currency=ROBOT_ELEPHANT_COST;buyRobotElephant();mouse.x=570;mouse.y=620;suppressCanvasClick=true;
  var robotTouchHandler=canvas.listeners.find(entry=>entry.type==='click'&&entry.capture&&String(entry.handler).includes('placeRobotFactory')).handler;
  robotTouchHandler({pointerType:'touch',stopImmediatePropagation(){}})`);
assert.equal(run('robotElephantCount()'),0,'Panning/pinch compatibility clicks cannot place a factory.');
assert.equal(run('state.placement'),'robot');
run('robotTouchHandler({pointerType:"touch",stopImmediatePropagation(){}})');
assert.equal(run('robotElephantCount()'),1,'A normal touch-generated placement click places exactly one factory.');
assert.equal(run('state.currency'),0);
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.wave=10;const robots=[createRobotElephant(100,300),createRobotElephant(200,300),createRobotElephant(300,300),createRobotElephant(400,300),createRobotElephant(500,300)];state.towers=robots');
assert.equal(run('robotElephantCount()'),5);
assert.equal(run('robotElephantCount()<ROBOT_ELEPHANT_LIMIT'),false);
const tierZeroWaveTen=run('OrbProgression.hpFor(10,0,CONFIG.TIER0_ORB_HEALTH)');
assert.equal(run('miniRobotMaximumHealth(robots[0])'),Math.round(tierZeroWaveTen*.85));
run('robots[0].level=5;applyLevelStats(robots[0])');
assert.equal(run('miniRobotMaximumHealth(robots[0])'),Math.round(Math.round(tierZeroWaveTen*1.8)*.85));
run('state.miniRobots=[];const backwardMini=createMiniRobot(robots[0]);const miniStartSegment=backwardMini.backSeg,miniStartX=backwardMini.x,miniStartY=backwardMini.y;moveMiniRobotBackward(backwardMini,1)');
assert.equal(run('backwardMini.backSeg<miniStartSegment||backwardMini.x!==miniStartX||backwardMini.y!==miniStartY'),true);
assert.equal(run('Math.abs(backwardMini.turn)<=Math.PI/2'),true);
assert.equal(run('path.slice(1).every((point,index)=>{const previous=path[index],mini={facing:1,turn:0};setMiniRobotTravelDirection(mini,previous.x-point.x,previous.y-point.y);return Math.abs(mini.targetTurn)<=Math.PI/2&&Math.abs(mini.facing)===1})'),true);
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.currency=9999;buyRobotElephant()');
assert.equal(run('state.placement'),'robot');
assert.equal(run('placementRange()'),run('CONFIG.ELEPHANT_RADIUS'));
run('mouse.x=420;mouse.y=360;mouse.inside=true;draw()');
run('const robotTower=createRobotElephant(420,360);state.towers=[robotTower];selectTower(robotTower)');
assert.equal(run('robotTower.towerType'),'robot');
assert.equal(run('robotTower.radius'),0);
assert.equal(run('ui.selectedTypeLabel.textContent'),'SELECTED ROBOT FACTORY');
assert.equal(run('ui.towerName.textContent'),'ROBOT FACTORY');
run('drawElephant(robotTower,false,true,true);drawElephant(robotTower,true,true,false)');
run('upgradeSelected();upgradeSelected();upgradeSelected();upgradeSelected()');
assert.equal(run('robotTower.level'),5);
assert.equal(run('ui.towerRange.textContent'),'Gun • RPG • Crowbar');
run('const restoredRobot={kind:"elephant",towerType:"robot",towerId:77,name:"ROBOT FACTORY",purchasePrice:ROBOT_ELEPHANT_COST,sold:false,level:3,x:500,y:360,homeX:500,homeY:360,behavior:"home",cooldown:0,angle:-.4,facing:1,attack:0,recoil:0,targetMode:"first",miniSpawnTimer:.1};applyLevelStats(restoredRobot);state.towers=[restoredRobot];selectTower(restoredRobot);drawElephant(restoredRobot,false,true,true);createMiniRobot(restoredRobot);drawMiniRobot(state.miniRobots[0])');
assert.equal(run('restoredRobot.radius'),0);
assert.equal(run('canTowerTarget(restoredRobot,{})'),false);
assert.equal(run('ui.statOneLabel.textContent'),'ROBOT FACTORIES PLACED');
assert.equal(run('ui.towerDamage.textContent'),'1/5');
assert.equal(run('ui.statTwoLabel.textContent'),'ACTIVE MINI ROBOTS');
assert.equal(run('ui.towerAttackSpeed.textContent'),'0/50');
assert.equal(run('ui.upgradePreview.textContent'),'Deploys Mini Robot Elephants from the track exit. Robot Factories Placed: 1/5 • Active Mini Robots: 0/50 • Heater Warmth: Inactive');
assert.equal(run('state.miniRobots.length'),1);

// Robot Factories are stationary buildings: Food, Fume, and Engineer Orbs
// cannot select or displace them, and legacy movement state is repaired.
run('reset();tutorialData.completed=true;state.tutorialActive=false;const stationaryFactory=createRobotElephant(260,280);state.towers=[stationaryFactory];const foodNearFactory={special:true,specialType:"food",x:270,y:280,attracted:[]},fumeNearFactory={special:true,specialType:"fume",x:270,y:280,attracted:[]},engineerNearFactory={special:true,specialType:"engineer",x:270,y:280,attracted:[]};affectElephants(foodNearFactory);affectElephants(fumeNearFactory);affectElephants(engineerNearFactory);const factorySpecialState={x:stationaryFactory.x,y:stationaryFactory.y,behavior:stationaryFactory.behavior,lure:stationaryFactory.lureOrb,food:foodNearFactory.attracted.length,fume:fumeNearFactory.attracted.length,engineer:engineerNearFactory.attracted.length};stationaryFactory.x=333;stationaryFactory.y=199;stationaryFactory.behavior="following";stationaryFactory.lureOrb=foodNearFactory;update(0);const repairedFactoryState={x:stationaryFactory.x,y:stationaryFactory.y,behavior:stationaryFactory.behavior,lure:stationaryFactory.lureOrb}')
assert.deepEqual(JSON.parse(JSON.stringify(run('factorySpecialState'))),{x:260,y:280,behavior:'home',lure:null,food:0,fume:0,engineer:0});
assert.deepEqual(JSON.parse(JSON.stringify(run('repairedFactoryState'))),{x:260,y:280,behavior:'home',lure:null});

// Heaters are stationary support buildings.  Food, Fume, and Engineer Orbs
// must not consume their attraction slots or move them, including legacy state.
run('reset();tutorialData.completed=true;state.tutorialActive=false;const stationaryHeater=HeaterTestHooks.createHeater(260,280),foodEligible=createElephant("elephant",270,280),fumeEligible=createElephant("elephant",300,280),engineerEligible=createElephant("elephant",330,280),heaterFood={special:true,specialType:"food",state:"active",x:255,y:280,attracted:[]},heaterFume={special:true,specialType:"fume",state:"active",x:255,y:280,attracted:[]},heaterEngineer={special:true,specialType:"engineer",state:"active",x:255,y:280,attracted:[]};state.towers=[stationaryHeater,foodEligible,fumeEligible,engineerEligible];state.balls=[heaterFood,heaterFume,heaterEngineer];affectElephants(heaterFood);releaseElephants(heaterFood);for(const tower of [foodEligible,fumeEligible,engineerEligible])tower.behavior="home";affectElephants(heaterFume);releaseElephants(heaterFume);for(const tower of [foodEligible,fumeEligible,engineerEligible])tower.behavior="home";affectElephants(heaterEngineer);const heaterSpecialTargets={food:heaterFood.attracted.includes(stationaryHeater),fume:heaterFume.attracted.includes(stationaryHeater),engineer:heaterEngineer.attracted.includes(stationaryHeater),eligibleFleeing:foodEligible.behavior};const heaterWarmthBefore=HeaterTestHooks.heaterWarmthLevel(foodEligible);stationaryHeater.x=415;stationaryHeater.y=190;stationaryHeater.behavior="following";stationaryHeater.lureOrb=heaterFood;stationaryHeater.fleeTo={x:480,y:180};stationaryHeater.fumeAffected=true;heaterFood.attracted=[stationaryHeater];update(0);const repairedHeaterState={x:stationaryHeater.x,y:stationaryHeater.y,behavior:stationaryHeater.behavior,lure:stationaryHeater.lureOrb,food:heaterFood.attracted.length,warmth:HeaterTestHooks.heaterWarmthLevel(foodEligible)}');
assert.deepEqual(JSON.parse(JSON.stringify(run('heaterSpecialTargets'))),{food:false,fume:false,engineer:false,eligibleFleeing:'fleeingFumeOrb'});
assert.deepEqual(JSON.parse(JSON.stringify(run('repairedHeaterState'))),{x:260,y:280,behavior:'home',lure:null,food:0,warmth:run('heaterWarmthBefore')});

// Heater support structures never consume elephant/Robot Factory placement
// slots, including after they are sold.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.currency=9999;state.towers=Array.from({length:CONFIG.ELEPHANT_LIMIT},(_,index)=>createElephant("elephant",120+index*70,560));const heaterSlotCountBefore=reservedTotalUnitCount(),heaterSlotLimitReached=!canPlaceReservedElephant("elephant"),placementHeaters=[HeaterTestHooks.createHeater(220,720),HeaterTestHooks.createHeater(340,720),HeaterTestHooks.createHeater(460,720)];state.towers.push(...placementHeaters);updateUI();const heaterSlotState={kind:placementHeaters[0].kind,before:heaterSlotCountBefore,afterPlacement:reservedTotalUnitCount(),limitReached:heaterSlotLimitReached,label:extendedUI.totalUnitCount.textContent};state.selectedTower=placementHeaters[0];sellSelected();state.selectedTower=placementHeaters[1];sellSelected();state.selectedTower=placementHeaters[2];sellSelected();heaterSlotState.afterSale=reservedTotalUnitCount();heaterSlotState.remainingHeaters=state.towers.filter(tower=>tower.towerType==="heater").length');
assert.deepEqual(JSON.parse(JSON.stringify(run('heaterSlotState'))),{kind:'support',before:15,afterPlacement:15,limitReached:true,label:'Elephant Towers + Robot Factories: 15',afterSale:15,remainingHeaters:0});

// Mini Robots shut down at the start before they can attack freshly spawned orbs.
run('const endpointOwner=restoredRobot;endpointOwner.miniSpawnTimer=999;const startPoint=path[0],endpointMini={owner:endpointOwner,x:startPoint.x,y:startPoint.y,backSeg:0,hp:10,maxHp:10,damage:99,attackSpeed:1,cooldown:0,weapon:"gun",dead:false};const freshOrb={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:50,maxHp:50,reward:9,x:startPoint.x,y:startPoint.y};state.currency=321;state.miniRobots=[endpointMini];state.balls=[freshOrb];state.miniRobotEffects=[];updateMiniRobots(.1)');
assert.equal(run('state.miniRobots.length'),0);
assert.equal(run('freshOrb.hp'),50);
assert.equal(run('state.currency'),321);
assert.equal(run('state.miniRobotEffects.some(effect=>effect.reason==="shutdown")'),true);

// Each special-orb introduction is acknowledged once per run, and skipped introductions combine.
run('reset();state.tutorialActive=false;const ghostWarning=warningLinesForSequence([],15);state.pendingWaveStart={wave:15,spawnSequence:[],warningTypes:ghostWarning.map(line=>line.type)};continueSpecialWarning()');
assert.deepEqual(Array.from(run('ghostWarning.map(line=>line.type)')),['ghost']);
assert.deepEqual(Array.from(run('warningLinesForSequence([],16).map(line=>line.type)')),[]);
run('const foodWarning=warningLinesForSequence([],20);state.pendingWaveStart={wave:20,spawnSequence:[],warningTypes:foodWarning.map(line=>line.type)};continueSpecialWarning()');
assert.deepEqual(Array.from(run('foodWarning.map(line=>line.type)')),['food']);
run('const fumeWarning=warningLinesForSequence([],25);state.pendingWaveStart={wave:25,spawnSequence:[],warningTypes:fumeWarning.map(line=>line.type)};continueSpecialWarning()');
assert.deepEqual(Array.from(run('fumeWarning.map(line=>line.type)')),['fume']);
assert.equal(run('fumeWarning[0].text.includes("mutate into Engineer Orbs")'),true);
assert.deepEqual(Array.from(run('warningLinesForSequence([],30).map(line=>line.type)')),[]);
run('reset();const combinedWarning=warningLinesForSequence([],25)');
assert.deepEqual(Array.from(run('combinedWarning.map(line=>line.type)')),['ghost','food','fume']);

// Level 5 Minis keep their spawn weapon; all three weapons retain equal damage.
run('const robotWeaponTarget={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:300,maxHp:300,reward:1,x:backwardMini.x+30,y:backwardMini.y};state.balls=[robotWeaponTarget];const robotDamage=backwardMini.damage;backwardMini.glitchBatch=false;backwardMini.permanentWeapon="gun";gameRandom=()=>.8;miniRobotAttack(backwardMini,robotWeaponTarget);const gunHp=robotWeaponTarget.hp,gunType=state.miniRobotEffects.at(-1).type;robotWeaponTarget.hp=300;gameRandom=()=>.01;miniRobotAttack(backwardMini,robotWeaponTarget);const gunHpAgain=robotWeaponTarget.hp,gunTypeAgain=state.miniRobotEffects.at(-1).type;const rpgMini={...backwardMini,permanentWeapon:"rpg",weapon:"rpg",activeWeapon:"rpg",cooldown:0};robotWeaponTarget.hp=300;miniRobotAttack(rpgMini,robotWeaponTarget);const rpgHp=robotWeaponTarget.hp,rpgType=state.miniRobotEffects.at(-1).type;const crowbarMini={...backwardMini,permanentWeapon:"crowbar",weapon:"crowbar",activeWeapon:"crowbar",cooldown:0};robotWeaponTarget.hp=300;miniRobotAttack(crowbarMini,robotWeaponTarget);const crowbarHp=robotWeaponTarget.hp,crowbarType=state.miniRobotEffects.at(-1).type');
assert.deepEqual(Array.from(run('[gunHp,gunHpAgain,rpgHp,crowbarHp]')),[300-run('robotDamage'),300-run('robotDamage'),300-run('robotDamage'),300-run('robotDamage')]);
assert.deepEqual(Array.from(run('[gunType,gunTypeAgain,rpgType,crowbarType]')),['gun','gun','rpg','crowbar']);
run('reset();state.forceMiniRobotGlitchBatch=true;const glitchOwner={level:5,miniSpawnTimer:999};const glitchMinis=Array.from({length:21},()=>createMiniRobot(glitchOwner));gameRandom=()=>.8');
assert.equal(run('glitchMinis.slice(0,20).every(mini=>mini.glitchBatch)'),true);
assert.equal(run('glitchMinis[20].glitchBatch'),false);
// Weapon access is fixed at spawn: upgrading a factory never arms Minis already in motion.
run('reset();const weaponSnapshotFactory={level:1,robotSpecialization:"standard",miniSpawnTimer:999};const preUpgradeMini=createMiniRobot(weaponSnapshotFactory);weaponSnapshotFactory.level=5;weaponSnapshotFactory.robotSpecialization="ghost";const postUpgradeMini=createMiniRobot(weaponSnapshotFactory);const snapshotTarget={special:false,ghost:false,targetable:true,state:"active",hp:100,maxHp:100,x:postUpgradeMini.x+10,y:postUpgradeMini.y};state.balls=[snapshotTarget];state.miniRobotEffects=[];miniRobotAttack(preUpgradeMini,snapshotTarget);const preUpgradeHp=snapshotTarget.hp,preUpgradeEffects=state.miniRobotEffects.length;miniRobotAttack(postUpgradeMini,snapshotTarget);const postUpgradeHp=snapshotTarget.hp;const staleMini={owner:weaponSnapshotFactory,spawnFactoryLevel:1,hasLevelFiveWeapons:true,permanentWeapon:"rpg",activeWeapon:"rpg",weaponLife:1,glitchBatch:true,robotSpecialization:"ghost"};normalizeMiniRobotSpawnProfile(staleMini)');
assert.equal(run('preUpgradeMini.hasLevelFiveWeapons'),false);
assert.equal(run('preUpgradeMini.permanentWeapon'),null);
assert.equal(run('preUpgradeHp'),100);
assert.equal(run('preUpgradeEffects'),0);
assert.equal(run('postUpgradeMini.hasLevelFiveWeapons'),true);
assert.equal(run('postUpgradeHp<100'),true);
assert.equal(run('staleMini.permanentWeapon'),null);
assert.equal(run('staleMini.glitchBatch'),false);
run('const ghostMiniTarget={special:false,ghost:true,targetable:true,state:"active",hp:20,x:100,y:100},foodMiniTarget={special:true,specialType:"food",targetable:true,state:"active",hp:20,x:100,y:100},fumeMiniTarget={special:true,specialType:"fume",targetable:true,state:"active",hp:20,x:110,y:100},engineerMiniTarget={special:true,specialType:"engineer",targetable:true,state:"active",hp:20,x:120,y:100};setMiniRobotFacing(backwardMini,0,-1,true)');
assert.equal(run('miniRobotCanTarget(ghostMiniTarget)'),false);
assert.equal(run('miniRobotCanTarget(foodMiniTarget)'),false);
assert.equal(run('miniRobotCanTarget(fumeMiniTarget)'),false);
assert.equal(run('Math.abs(backwardMini.turn)<=Math.PI/2'),true);
run('const afraidMini={owner:{level:1,miniSpawnTimer:999},x:100,y:100,backSeg:1,hp:30,maxHp:30,damage:99,attackSpeed:1,cooldown:0,weapon:"gun",permanentWeapon:"gun",activeWeapon:"gun",dead:false,facing:1,turn:0,targetTurn:0,fleeLife:0};const normalMiniTarget={special:false,ghost:false,targetable:true,state:"active",hp:100,maxHp:100,reward:1,x:102,y:100};state.towers=[];state.miniRobots=[afraidMini];state.balls=[normalMiniTarget,engineerMiniTarget];updateMiniRobots(.1)');
assert.equal(run('afraidMini.fleeLife>0'),true);
assert.equal(run('normalMiniTarget.hp'),100);

// Ramming resolves all three current-health outcomes and gives Mini Robots a destruction effect.
run('gameRandom=()=>.5;const collisionOwner=robots[0];collisionOwner.miniSpawnTimer=999;function collisionCase(miniHp,orbHp){const mini={owner:collisionOwner,x:100,y:100,backSeg:1,hp:miniHp,maxHp:miniHp,damage:0,attackSpeed:1,cooldown:1,weapon:"gun",dead:false};const orb={special:false,ghost:false,targetable:true,state:"active",tier:1,hp:orbHp,maxHp:orbHp,reward:1,x:100,y:100,wave:0};state.miniRobots=[mini];state.balls=[orb];state.miniRobotEffects=[];updateMiniRobots(0);return{miniAlive:state.miniRobots.length,orbAlive:state.balls.length,effects:state.miniRobotEffects.length}}var miniLoses=collisionCase(5,10),orbLoses=collisionCase(10,5),bothLose=collisionCase(7,7)');
assert.deepEqual(JSON.parse(JSON.stringify(run('miniLoses'))),{miniAlive:0,orbAlive:1,effects:1});
assert.deepEqual(JSON.parse(JSON.stringify(run('orbLoses'))),{miniAlive:1,orbAlive:0,effects:0});
assert.deepEqual(JSON.parse(JSON.stringify(run('bothLose'))),{miniAlive:0,orbAlive:0,effects:1});

// Q owns Floor Management; R rotates a placement in four safe, persistent poses.
assert.match(html,/id="floorManage" class="floor-manage" type="button" hidden><b>Q<\/b>/);
assert.match(fs.readFileSync('./game.js','utf8'),/event\.key\.toLowerCase\(\)===\'q\'/);
assert.match(fs.readFileSync('./game.js','utf8'),/MINI_ROBOT_SPAWN_INTERVAL=8\/1\.5/);
assert.match(html,/id="rotatePlacementHint"[^>]*>R — ROTATE/);
run('reset();state.placement="elephant";state.placementRotation=0;const rotation0=placementPreviewPose();state.placementRotation=1;const rotation90=placementPreviewPose();state.placementRotation=2;const rotation180=placementPreviewPose();state.placementRotation=3;const rotation270=placementPreviewPose()');
assert.equal(run('rotation0.facing'),1);
assert.equal(run('rotation90.angle'),Math.PI/2);
assert.deepEqual(JSON.parse(JSON.stringify(run('rotation180'))),{angle:-.4,facing:-1});
assert.equal(run('rotation270.angle'),-Math.PI/2);
run('state.placementRotation=2;const rotatedPlaced=createElephant("base",360,340);state.placement=null');
assert.deepEqual(JSON.parse(JSON.stringify(run('({angle:rotatedPlaced.angle,facing:rotatedPlaced.facing,rotation:rotatedPlaced.placementRotation})'))),{angle:-.4,facing:-1,rotation:2});

// Clear attacks retain damage while exposing their target and the RPG destruction cloud metadata.
run('state.balls=[{special:false,ghost:false,targetable:true,state:"active",tier:1,hp:1,maxHp:1,reward:1,x:backwardMini.x+30,y:backwardMini.y}];gameRandom=()=>.4;miniRobotAttack(backwardMini,state.balls[0])');
assert.equal(run('state.miniRobotEffects.at(-1).destroyedTarget'),true);
assert.equal(run('state.miniRobotEffects.at(-1).hitX'),run('backwardMini.x+30'));

// The post-Wave-50 finale has a cinematic, fixed sequence, fixed boss HP, and replay UI.
const finaleCss=fs.readFileSync('./finale.css','utf8');
assert.match(html,/id="finaleCutscene"/);
assert.match(html,/id="skipFinaleCutscene"/);
assert.match(html,/id="pauseIceOpeningCutscene"/);
assert.match(html,/id="pauseFinaleCutscene"/);
assert.match(html,/id="bossHealthHud"/);
assert.match(html,/<section id="bossHealthHud"/);
assert.doesNotMatch(html,/<aside id="bossHealthHud"/);
assert.match(html,/id="replayFinale"/);
assert.match(finaleCss,/\.finale-scene\.fusion/);
assert.match(finaleCss,/\.boss-health-hud/);
assert.match(finaleCss,/\.boss-health-hud\{[^}]*height:auto;[^}]*pointer-events:none/);
assert.deepEqual(Array.from(run('FINAL_ENCOUNTER_SEQUENCE.map(marker=>marker.boss?"boss":marker.special?marker.specialType:`tier-${marker.tier}`)')),[
  'tier-0','tier-1','tier-2','tier-3','tier-4','tier-5','food','tier-6','fume','tier-7','engineer','tier-8','tier-9','tier-10','boss'
]);
const expectedFinalBossHp=10000;
assert.equal(run('calculateFinalBossMaximumHealth()'),expectedFinalBossHp);

// Watching or skipping always enters the encounter; replaying later does not start it again.
run('clearFinaleSave();reset();tutorialData.completed=true;state.tutorialActive=false;state.wave=50;state.waveJobs=[{wave:50,total:1,spawned:1,resolved:1,destroyed:1,rewarded:true}];beginFinaleFromWave50()');
assert.equal(run('state.finale.phase'),'cutscene');
assert.equal(run('setFinaleCutscenePaused(true)'),true);
const finalePauseTime=run('state.finale.cutsceneTime');
run('updateFinaleCutscene(2)');
assert.equal(run('state.finale.cutsceneTime'),finalePauseTime,'Finale pause must freeze its cinematic clock.');
assert.equal(run('state.paused'),true,'Finale pause must not alter the existing gameplay pause state.');
assert.equal(run('setFinaleCutscenePaused(false)'),false);
run('updateFinaleCutscene(11)');
assert.equal(run('state.finale.phase'),'encounter');
assert.equal(run('state.balls.length'),0);
run('state.finale.phase="complete";state.status="won";showFinaleCutscene(true,0);endFinaleCutscene()');
assert.equal(run('state.finale.phase'),'complete');
assert.equal(run('state.balls.length'),0);
run('state.status="playing";state.finale={phase:"cutscene",cutsceneTime:0,nextIndex:0,bossMaxHp:0};endFinaleCutscene()');
assert.equal(run('state.finale.phase'),'encounter');

// Exactly one finale orb is active, and the pre-boss markers use their normal special mechanics.
run('state.finale.nextIndex=0;state.finale.spawnDelay=0;state.balls=[];updateFinalEncounter(0)');
assert.equal(run('state.balls.length'),1);
assert.equal(run('state.balls[0].tier'),0);
run('updateFinalEncounter(10)');
assert.equal(run('state.balls.length'),1);
run('state.balls=[];let finaleRandom=.137;gameRandom=()=>{finaleRandom=(finaleRandom+.271)%1;return finaleRandom};const finaleSpecials=[];for(const index of [6,8,10]){const orb=spawnFinalEncounterOrb(index);finaleSpecials.push({type:orb.specialType,durability:orb.maxDurability,hole:!!orb.engineerHole});state.balls=[]}');
assert.deepEqual(JSON.parse(JSON.stringify(run('finaleSpecials'))),[
  {type:'food',durability:10,hole:false},{type:'fume',durability:10,hole:false},{type:'engineer',durability:10,hole:false}
]);

// The boss is a non-Ghost target for every attacking elephant family and exposes exact health.
run('state.balls=[];state.finale.bossMaxHp=calculateFinalBossMaximumHealth();const finaleBoss=createFusedPrismaticBoss(14);updateBossHealthHud()');
assert.equal(run('finaleBoss.maxHp'),expectedFinalBossHp);
assert.equal(run('finaleBoss.ghost'),false);
assert.equal(run('finaleBoss.bossEndpointDamage'),100);
assert.equal(run('["base","eyewear","foodie","gas","splash"].every(type=>canTowerTarget({towerType:type,lureOrb:null},finaleBoss))'),true);
assert.equal(run('finaleUI.bossText.textContent'),`${expectedFinalBossHp.toLocaleString()} / ${expectedFinalBossHp.toLocaleString()} HP`);
run('state.finale.bossMaxHp=1;const fixedBoss=createFusedPrismaticBoss(14)');
assert.equal(run('fixedBoss.maxHp'),10000);
run('state.balls=state.balls.filter(orb=>orb!==fixedBoss);state.finale.bossMaxHp=10000');
run('drawBall(finaleBoss)');

// Saving during the cutscene or encounter restores the exact stage, completed index, and active orb HP/position.
run('state.finale={phase:"cutscene",cutsceneTime:4.25,nextIndex:0,bossMaxHp:0,spawnDelay:0};saveFinaleState();const cutsceneSave=loadFinaleState();state.finale={phase:"idle"};restoreFinaleSave(cutsceneSave)');
assert.equal(run('state.finale.phase'),'cutscene');
assert.equal(run('state.finale.cutsceneTime'),4.25);
run('endFinaleCutscene();state.finale.nextIndex=5;state.finale.spawnDelay=0;state.balls=[];const savedActive=spawnFinalEncounterOrb(5);savedActive.hp=Math.max(1,savedActive.maxHp-17);savedActive.x=321;savedActive.y=222;saveFinaleState();const encounterSave=loadFinaleState();state.balls=[];state.finale={phase:"idle"};restoreFinaleSave(encounterSave)');
assert.equal(run('state.finale.phase'),'encounter');
assert.equal(run('state.finale.nextIndex'),5);
assert.equal(run('state.balls[0].finalEncounterIndex'),5);
assert.equal(run('state.balls[0].x'),321);
assert.equal(run('state.balls[0].hp'),run('Math.max(1,state.balls[0].maxHp-17)'));

// Defeating the boss wins once; leaking it applies the boss-only 100 endpoint damage and loses the run.
run('clearFinaleSave();reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.wave=50;state.finale={phase:"encounter",nextIndex:14,bossMaxHp:calculateFinalBossMaximumHealth(),spawnDelay:0};state.waveJobs=[createFinalEncounterJob(14)];const defeatedBoss=createFusedPrismaticBoss(14);defeatedBoss.phaseTriggered=[8000,6000,4000,2000];defeatedBoss.hp=1;hitOrb({towerType:"base",damage:2,lureOrb:null},defeatedBoss)');
assert.equal(run('state.finale.phase'),'complete');
assert.equal(run('state.status'),'won');
run('clearFinaleSave();reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.currentHealth=100;state.wave=50;state.finale={phase:"encounter",nextIndex:14,bossMaxHp:calculateFinalBossMaximumHealth(),spawnDelay:0};state.waveJobs=[createFinalEncounterJob(14)];const leakedBoss=createFusedPrismaticBoss(14);const finaleExit=path[path.length-1];leakedBoss.x=finaleExit.x;leakedBoss.y=finaleExit.y;leakedBoss.seg=path.length-1;update(0)');
assert.equal(run('state.finale.phase'),'idle');
assert.equal(run('state.status'),'lost');
assert.equal(run('state.currentHealth'),0);
assert.equal(run('state.stats.healthLost'),100);
assert.equal(run('state.finale.phase'),'idle');
assert.equal(run('finaleUI.bossHud.classList.contains("hidden")'),true);
run('clearFinaleSave()');

// A loss or restart must clear the compact boss HUD and finale references; Wave 1 stays a normal run.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.wave=50;state.finale={phase:"encounter",nextIndex:14,bossMaxHp:calculateFinalBossMaximumHealth(),spawnDelay:0};state.waveJobs=[createFinalEncounterJob(14)];const staleHudBoss=createFusedPrismaticBoss(14);updateBossHealthHud()');
assert.equal(run('finaleUI.bossHud.classList.contains("hidden")'),false);
run('finish("lost")');
assert.equal(run('state.finale.phase'),'idle');
assert.equal(run('state.balls.some(orb=>orb.isFusedBoss)'),false);
assert.equal(run('state.waveJobs.some(job=>job.finalEncounter)'),false);
assert.equal(run('finaleUI.bossHud.classList.contains("hidden")'),true);
assert.equal(run('finaleUI.bossText.textContent'),'');
run('reset()');
assert.equal(run('state.wave'),0);
assert.equal(run('state.status'),'playing');
assert.equal(run('finaleUI.bossHud.classList.contains("hidden")'),true);
assert.equal(run('state.towers.length'),0);
assert.equal(run('restoreFinaleSave(null)'),false);

// Boss thresholds create a private 22-orb normal reinforcement set and stay immune until that exact set is gone.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.finale={phase:"encounter",nextIndex:14,bossMaxHp:10000,spawnDelay:0};const phaseBoss=createFusedPrismaticBoss(14);phaseBoss.hp=8000;bossPhaseForDamage(phaseBoss)');
assert.equal(run('phaseBoss.shieldActive'),true);
assert.equal(run('phaseBoss.shieldReinforcementIds.length'),22);
assert.equal(run('state.balls.filter(orb=>orb.bossReinforcement&&!orb.ghost).length'),22);
assert.equal(run('state.balls.filter(orb=>orb.bossReinforcement&&orb.ghost).length'),0);
assert.equal(run('state.balls.some(orb=>orb.bossReinforcement&&orb.special)'),false);
run('var shieldHp=phaseBoss.hp;hitOrb({towerType:"base",damage:9999,lureOrb:null},phaseBoss)');
assert.equal(run('phaseBoss.hp'),run('shieldHp'));
// The shield is a hard immunity boundary: direct Mini attacks, Mini rams,
// tower fire, and landmine damage must neither move HP nor set a hit flash.
run('phaseBoss.hit=0;const shieldMini={x:phaseBoss.x,y:phaseBoss.y,damage:9999,attackSpeed:.5,cooldown:0,spawnFactoryLevel:5,hasLevelFiveWeapons:true,permanentWeapon:"gun",activeWeapon:"gun",weapon:"gun",weaponLife:0,fleeLife:0,dead:false,backSeg:1,hp:1,maxHp:1,robotSpecialization:"standard"};miniRobotAttack(shieldMini,phaseBoss);var shieldMiniAttackHp=phaseBoss.hp,shieldImpactAfterMini=phaseBoss.shieldImpact?.life||0;fire({x:phaseBoss.x-40,y:phaseBoss.y,towerType:"base",damage:9999,lureOrb:null},phaseBoss);damageOrbFromLevelTwoMine(phaseBoss,{x:phaseBoss.x+20,y:phaseBoss.y});state.miniRobots=[{...shieldMini,cooldown:999,dead:false,weaponLife:0,attackFacingUntil:0}];updateMiniRobots(0);var shieldRamHp=phaseBoss.hp');
assert.equal(run('shieldMiniAttackHp'),run('shieldHp'));
assert.equal(run('shieldRamHp'),run('shieldHp'));
assert.equal(run('phaseBoss.hit'),0);
assert.equal(run('shieldImpactAfterMini>0'),true);
assert.equal(run('state.miniRobots.length'),0);
run('phaseBoss.shieldReinforcementDestroyedIds=[...phaseBoss.shieldReinforcementIds];state.balls=state.balls.filter(orb=>!orb.bossReinforcement);updateBossPhaseShield(phaseBoss)');
assert.equal(run('phaseBoss.shieldActive'),false);
run('phaseBoss.hp=6000;bossPhaseForDamage(phaseBoss);phaseBoss.hp=4000;phaseBoss.shieldActive=false;state.balls=state.balls.filter(orb=>!orb.bossReinforcement);bossPhaseForDamage(phaseBoss);phaseBoss.hp=2000;phaseBoss.shieldActive=false;state.balls=state.balls.filter(orb=>!orb.bossReinforcement);bossPhaseForDamage(phaseBoss)');
assert.deepEqual(Array.from(run('phaseBoss.phaseTriggered')),[8000,6000,4000,2000]);

// Engineer Orbs block factories without moving them, duplicating planks, or consuming their spawn countdown.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";const blockedFactory=createRobotElephant(320,360);blockedFactory.miniSpawnTimer=4;state.towers=[blockedFactory];debugSpecialOrb("engineer");var factoryHome={x:blockedFactory.x,y:blockedFactory.y};updateMiniRobots(5)');
assert.equal(run('Math.round(blockedFactory.factoryBlockedFor)'),10);
assert.equal(run('blockedFactory.miniSpawnTimer'),4);
assert.deepEqual(JSON.parse(JSON.stringify(run('[blockedFactory.x,blockedFactory.y]'))),JSON.parse(JSON.stringify(run('[factoryHome.x,factoryHome.y]'))));
run('debugSpecialOrb("engineer");state.paused=true;updateMiniRobots(5);state.paused=false');
assert.equal(run('Math.round(blockedFactory.factoryBlockedFor)'),15);
run('updateMiniRobots(15)');
assert.equal(run('blockedFactory.factoryBlockedFor'),0);
assert.equal(run('blockedFactory.factoryPlankBreakLife>0'),true);
assert.equal(run('blockedFactory.miniSpawnTimer'),4);
assert.equal(run('finaleUI.bossHud.classList.contains("hidden")'),true);
run('state.status="playing";state.wave=50;state.finale={phase:"encounter",nextIndex:14,bossMaxHp:calculateFinalBossMaximumHealth(),spawnDelay:0};state.waveJobs=[createFinalEncounterJob(14)];createFusedPrismaticBoss(14);updateBossHealthHud()');
assert.equal(run('finaleUI.bossHud.classList.contains("hidden")'),false);
run('debugSetWave(1)');
assert.equal(run('state.finale.phase'),'idle');
assert.equal(run('finaleUI.bossHud.classList.contains("hidden")'),true);
run('clearFinaleSave()');

// Robot Level 5 specialization panel, targeting rules, visible state, and shared Mini Robot cap.
assert.match(html,/id="robotSpecializationModal"/);
assert.match(html,/data-robot-specialization="ghost"/);
assert.match(html,/data-robot-specialization="food"/);
assert.match(html,/data-robot-specialization="fume"/);
assert.match(fs.readFileSync('./robot-specialization.css','utf8'),/\.robot-specialization-modal\{position:fixed/);

run("state.difficulty='easy';state.difficultyLocked=true;state.balls=[];debugNormalOrb(0)");
const easyOrb=run('state.balls[0]');
assert.equal(easyOrb.maxHp,Math.round(require('./orb-progression.js').hpFor(Math.max(1,run('state.wave||1')),0,run('CONFIG.TIER0_ORB_HEALTH'))*.97));
assert.ok(Math.abs(run("damageAgainst({towerType:'base',damage:100}, {special:false,ghost:false,tier:1})")-105)<1e-9);
assert.ok(Math.abs(run('orbMovementSpeed(state.balls[0])-62*.98'))<1e-9);
run("state.difficulty='hard';state.balls=[];debugNormalOrb(0)");
const hardOrb=run('state.balls[0]');
assert.equal(hardOrb.maxHp,Math.round(require('./orb-progression.js').hpFor(Math.max(1,run('state.wave||1')),0,run('CONFIG.TIER0_ORB_HEALTH'))*1.03));
assert.ok(Math.abs(run("damageAgainst({towerType:'base',damage:100}, {special:false,ghost:false,tier:1})")-93)<1e-9);
assert.ok(Math.abs(run('orbMovementSpeed(state.balls[0])-62*1.02'))<1e-9);
run("state.difficulty='hard';state.balls=[];createFusedPrismaticBoss(14)");
assert.equal(run('state.balls[0].maxHp'),10000);
run("state.difficulty='normal';state.balls=[];debugNormalOrb(0)");
assert.equal(run('state.balls[0].maxHp'),require('./orb-progression.js').hpFor(Math.max(1,run('state.wave||1')),0,run('CONFIG.TIER0_ORB_HEALTH')));
run('clearFinaleSave();reset();tutorialData.completed=true;state.tutorialActive=false;state.currency=9999;const autoRobot=createRobotElephant(340,330);state.towers=[autoRobot];selectTower(autoRobot);upgradeSelected();upgradeSelected();upgradeSelected();upgradeSelected()');
assert.equal(run('autoRobot.level'),5);
assert.equal(run('autoRobot.robotSpecializationPending'),true);
assert.equal(run('robotSpecializationUI.modal.classList.contains("hidden")'),false);
run('closeRobotSpecialization()');
assert.equal(run('autoRobot.robotSpecializationChosen'),false);
assert.equal(run('autoRobot.robotSpecializationPending'),true);
run('selectTower(null);selectTower(autoRobot)');
assert.equal(run('robotSpecializationUI.modal.classList.contains("hidden")'),false);
run('chooseRobotSpecialization("standard")');
assert.equal(run('autoRobot.robotSpecialization'),'standard');
assert.equal(run('autoRobot.robotSpecializationChosen'),true);

run('const specRobots=["ghost","food","fume"].map((type,index)=>{const tower=createRobotElephant(420+index*70,330);tower.level=5;tower.robotSpecializationPending=true;state.towers.push(tower);openRobotSpecialization(tower);chooseRobotSpecialization(type);return tower})');
assert.deepEqual(Array.from(run('specRobots.map(tower=>tower.robotSpecialization)')),['ghost','food','fume']);
assert.equal(run('specRobots.every(tower=>tower.robotSpecializationChosen)'),true);

// Rebalanced final stats apply after level scaling, and Ghost damage only takes its extra normal-orb penalty.
run('state.wave=10;const robotSpecGhostOwner=specRobots[0];const robotSpecFoodOwner=specRobots[1];const robotSpecFumeOwner=specRobots[2];const robotSpecStandardOwner=autoRobot;state.miniRobots=[];const robotSpecGhostMini=createMiniRobot(robotSpecGhostOwner),robotSpecFoodMini=createMiniRobot(robotSpecFoodOwner),robotSpecFumeMini=createMiniRobot(robotSpecFumeOwner),robotSpecStandardMini=createMiniRobot(robotSpecStandardOwner);const robotSpecGhostTarget={special:false,ghost:true,targetable:true,state:"active",hp:500,maxHp:500,x:robotSpecGhostMini.x+10,y:robotSpecGhostMini.y};const robotSpecNormalTarget={special:false,ghost:false,targetable:true,state:"active",hp:500,maxHp:500,x:robotSpecGhostMini.x+10,y:robotSpecGhostMini.y};const robotSpecFoodTarget={special:true,specialType:"food",targetable:true,state:"active",durability:10,maxDurability:10,hp:10,maxHp:10,x:robotSpecFoodMini.x+16,y:robotSpecFoodMini.y};const robotSpecFumeTarget={special:true,specialType:"fume",targetable:true,state:"active",durability:10,maxDurability:10,hp:10,maxHp:10,x:robotSpecFumeMini.x+20,y:robotSpecFumeMini.y};const robotSpecBaseMiniHp=miniRobotBaseMaximumHealth(robotSpecGhostOwner),robotSpecBaseMiniDamage=CONFIG.ELEPHANT_DAMAGE*Math.pow(1+CONFIG.DAMAGE_PER_LEVEL,robotSpecGhostOwner.level-1);state.balls=[robotSpecGhostTarget,robotSpecNormalTarget,robotSpecFoodTarget,robotSpecFumeTarget]');
assert.equal(run('robotSpecGhostMini.maxHp'),run('Math.round(robotSpecBaseMiniHp*.85)'));
approximately(run('robotSpecGhostMini.damage'),run('robotSpecBaseMiniDamage*.9'));
assert.equal(run('miniRobotCanTarget(robotSpecGhostTarget,robotSpecGhostMini)'),true);
assert.equal(run('miniRobotCanTarget(robotSpecGhostTarget,robotSpecStandardMini)'),false);
assert.equal(run('miniRobotCanTarget(robotSpecFoodTarget,robotSpecFoodMini)'),true);
assert.equal(run('miniRobotCanTarget(robotSpecFoodTarget,robotSpecStandardMini)'),false);
assert.equal(run('miniRobotFumeThreat(robotSpecFumeMini)'),null);
run('robotSpecGhostMini.permanentWeapon="gun";robotSpecGhostMini.glitchBatch=false;miniRobotAttack(robotSpecGhostMini,robotSpecGhostTarget);const robotSpecGhostDamage=500-robotSpecGhostTarget.hp;robotSpecGhostTarget.hp=500;miniRobotAttack(robotSpecGhostMini,robotSpecNormalTarget);const robotSpecGhostNormalDamage=500-robotSpecNormalTarget.hp;robotSpecFoodMini.permanentWeapon="gun";robotSpecFoodMini.glitchBatch=false;miniRobotAttack(robotSpecFoodMini,robotSpecFoodTarget)');
approximately(run('robotSpecGhostDamage'),run('robotSpecGhostMini.damage'));
approximately(run('robotSpecGhostNormalDamage'),run('robotSpecGhostMini.damage*.98'));
assert.equal(run('robotSpecFoodTarget.durability'),9);

// Food is priority-targeted; Fume immune Minis continue attacking rather than fleeing.
run('robotSpecFoodMini.cooldown=0;robotSpecFoodMini.backSeg=1;robotSpecFoodMini.x=100;robotSpecFoodMini.y=100;robotSpecFoodTarget.x=145;robotSpecFoodTarget.y=100;const robotSpecNearbyNormal={special:false,ghost:false,targetable:true,state:"active",hp:500,maxHp:500,x:130,y:100};const robotSpecNearbyFume={special:true,specialType:"fume",targetable:true,state:"active",durability:10,maxDurability:10,hp:10,maxHp:10,x:110,y:100};robotSpecFumeMini.cooldown=0;robotSpecFumeMini.backSeg=1;robotSpecFumeMini.y=100;robotSpecFumeMini.x=100;const robotSpecFumeNormal={special:false,ghost:false,targetable:true,state:"active",hp:500,maxHp:500,x:145,y:100};state.towers=[];state.miniRobots=[robotSpecFoodMini,robotSpecFumeMini];state.balls=[robotSpecNearbyNormal,robotSpecFoodTarget,robotSpecNearbyFume,robotSpecFumeNormal];const robotSpecFoodPriority=state.balls.filter(orb=>miniRobotCanTarget(orb,robotSpecFoodMini)).sort((a,b)=>Number(b.special&&b.specialType==="food")-Number(a.special&&a.specialType==="food")||dist(robotSpecFoodMini,a)-dist(robotSpecFoodMini,b))[0];updateMiniRobots(.01)');
assert.equal(run('robotSpecFoodPriority===robotSpecFoodTarget'),true);
assert.equal(run('robotSpecFumeMini.fleeLife||0'),0);
assert.equal(run('robotSpecFumeMini.attackTarget?.special'),false);

// Ready factories share the last slot, pause at cap, and refill after a loss.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.wave=10;const capOwners=[createRobotElephant(100,300),createRobotElephant(200,300),createRobotElephant(300,300)];for(const owner of capOwners){owner.miniSpawnTimer=0;owner.level=5;owner.robotSpecialization="standard";owner.robotSpecializationChosen=true}state.towers=capOwners;state.miniRobots=[];state.miniRobotSpawnCursor=0;for(let i=0;i<49;i++)createMiniRobot(capOwners[0]);updateMiniRobots(0);const countAtCap=activeMiniRobotCount();const capSpawnOrder=state.miniRobots.map(mini=>mini.owner.towerId);const pausedTimers=capOwners.map(owner=>owner.miniSpawnTimer);updateMiniRobots(3);const frozenTimers=capOwners.map(owner=>owner.miniSpawnTimer);destroyMiniRobot(state.miniRobots[0]);for(const owner of capOwners)owner.miniSpawnTimer=0;updateMiniRobots(0);for(const owner of capOwners)owner.miniSpawnTimer=0;updateMiniRobots(0);const replacementOwner=state.miniRobots.at(-1).owner.towerId;state.miniRobots[0].backSeg=0;updateMiniRobots(0);const afterDespawn=activeMiniRobotCount();updateMiniRobots(0)');
assert.equal(run('countAtCap'),50);
assert.equal(run('capSpawnOrder.length'),50);
assert.equal(run('afterDespawn'),49);
assert.equal(run('state.miniRobots.length'),50);
assert.deepEqual(JSON.parse(JSON.stringify(run('pausedTimers'))),JSON.parse(JSON.stringify(run('frozenTimers'))));
assert.equal(run('replacementOwner'),run('capOwners[1].towerId'));
run("state.currency=100;delete state.currencyScientific;executeDebugCommand('/money 10^10000000000000')");
assert.equal(run('state.currencyScientific.exponent'),'10000000000000');
assert.equal(run('formatCurrency(state.currency)'),'1e+10000000000000');
assert.equal(run('state.currency'),1e308);
run("executeDebugCommand('/money 500');buy();closeDebugConsole();updateUI()");
assert.equal(run('state.placement'),'elephant');
assert.equal(run("parseSafeCurrencyAmount('10^-2').error!==undefined"),true);
assert.equal(run("parseSafeCurrencyAmount('10^1.5').error!==undefined"),true);
assert.equal(run("parseSafeCurrencyAmount('10^1000000000000001').error!==undefined"),true);

// Snow-Covered mutation gating, all orb variants, resistance capacities,
// sequential regeneration, and the exact 30-second frozen state.
assert.equal(run('SnowMutationTestHooks.activeRules'),null);
assert.equal(run('SnowMutationTestHooks.frozenRules.spawnChance'),.1);
assert.equal(run('SnowMutationTestHooks.shouldSnowMutate(13,0,SnowMutationTestHooks.frozenRules)'),false);
assert.equal(run('SnowMutationTestHooks.shouldSnowMutate(14,.099,SnowMutationTestHooks.frozenRules)'),true);
assert.equal(run('SnowMutationTestHooks.shouldSnowMutate(14,.1,SnowMutationTestHooks.frozenRules)'),false);
assert.equal(run('SnowMutationTestHooks.iceShieldRules.spawnChance'),.07);
run('const iceShieldVariants=[{special:false,ghost:false},{special:false,ghost:true},{special:true,specialType:"food"},{special:true,specialType:"fume"},{special:true,specialType:"engineer"}];for(const orb of iceShieldVariants)SnowMutationTestHooks.markIceShieldMutation(orb,14,SnowMutationTestHooks.iceShieldRules,0)');
assert.equal(run('iceShieldVariants.every(orb=>orb.iceShieldChecked&&orb.iceShieldHits>=1&&orb.iceShieldHits<=5&&orb.iceShieldHits===orb.iceShieldMaxHits)'),true);
assert.deepEqual(Array.from(run('[0,.2,.4,.6,.999].map(roll=>SnowMutationTestHooks.rollIceShieldDurability(SnowMutationTestHooks.iceShieldRules,roll))')),[1,2,3,4,5]);
run('const persistentIceShield={};SnowMutationTestHooks.markIceShieldMutation(persistentIceShield,14,SnowMutationTestHooks.iceShieldRules,0,.6);const persistentIceShieldSnapshot=finaleOrbSnapshot(persistentIceShield);SnowMutationTestHooks.markIceShieldMutation(persistentIceShield,14,SnowMutationTestHooks.iceShieldRules,0,0)');
assert.deepEqual(JSON.parse(JSON.stringify(run('persistentIceShieldSnapshot'))),{difficultyApplied:false,iceShieldChecked:true,iceShieldHits:4,iceShieldMaxHits:4});
assert.equal(run('persistentIceShield.iceShieldHits===4&&persistentIceShield.iceShieldMaxHits===4'),true);
run('const snowOrbVariants=[{special:false,ghost:false},{special:false,ghost:true},{special:true,specialType:"food"},{special:true,specialType:"fume"},{special:true,specialType:"engineer"}];for(const orb of snowOrbVariants)SnowMutationTestHooks.markSnowMutation(orb,14,SnowMutationTestHooks.frozenRules,0)');
assert.equal(run('snowOrbVariants.every(orb=>orb.snowCovered&&orb.snowMutationChecked&&orb.snowFreezeTimer>=5&&orb.snowFreezeTimer<=10)'),true);
run('const resistanceTypes=["frost","gas","foodie","eyewear","base","splash","robot","future_attacker"],resistanceTowers=resistanceTypes.map((towerType,index)=>({kind:"elephant",towerType,towerId:index+1,sold:false,behavior:"home",x:index*20,y:100,radius:150}));state.towers=resistanceTowers;for(const tower of resistanceTowers)SnowMutationTestHooks.ensureFreezeResistance(tower)');
assert.deepEqual(Array.from(run('resistanceTowers.map(tower=>tower.freezeResistanceMax)')),[3,2,2,2,1,1,1,1]);
run('const regenerationFrost=resistanceTowers[0];SnowMutationTestHooks.applyFreezeHit(regenerationFrost,SnowMutationTestHooks.frozenRules);SnowMutationTestHooks.applyFreezeHit(regenerationFrost,SnowMutationTestHooks.frozenRules);SnowMutationTestHooks.updateTowerFreeze(regenerationFrost,119,SnowMutationTestHooks.frozenRules)');
assert.equal(run('regenerationFrost.freezeResistanceRemaining'),1);
run('SnowMutationTestHooks.updateTowerFreeze(regenerationFrost,1,SnowMutationTestHooks.frozenRules)');
assert.equal(run('regenerationFrost.freezeResistanceRemaining'),2);
run('SnowMutationTestHooks.updateTowerFreeze(regenerationFrost,120,SnowMutationTestHooks.frozenRules)');
assert.equal(run('regenerationFrost.freezeResistanceRemaining'),3);
run('const frozenWater=resistanceTowers[4];SnowMutationTestHooks.applyFreezeHit(frozenWater,SnowMutationTestHooks.frozenRules)');
assert.equal(run('SnowMutationTestHooks.towerIsFrozen(frozenWater)'),true);
assert.equal(run('SnowMutationTestHooks.validFreezeTarget(frozenWater)'),false);
run('SnowMutationTestHooks.updateTowerFreeze(frozenWater,29,SnowMutationTestHooks.frozenRules)');
assert.equal(run('Math.ceil(frozenWater.freezeWarmingRemaining)'),1);
run('SnowMutationTestHooks.updateTowerFreeze(frozenWater,1,SnowMutationTestHooks.frozenRules)');
assert.equal(run('SnowMutationTestHooks.towerIsFrozen(frozenWater)'),false);
assert.equal(run('frozenWater.freezeResistanceRemaining'),1);
assert.equal(run('SnowMutationTestHooks.partitionFrozenTowers(resistanceTowers).frozen.length'),0);

// Heater warmth uses the strongest overlapping level: L1/L2 speed recovery
// and thawing only; L3 alone reflects one 25%-max-HP backlash per attempt.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.currency=500;const heater=HeaterTestHooks.createHeater(300,300),overlapHeater=HeaterTestHooks.createHeater(305,300),heatedWater=createElephant("elephant",300,300),heatedGhost=createElephant("eyewear",300,300),heatedFoodie=createElephant("foodie",300,300),heatedFrost=createElephant("frost",300,300),heatedSplash=createElephant("splash",300,300),heatedGas=createElephant("gas",300,300),heatedRobot=createRobotElephant(300,300);state.towers=[heater,overlapHeater,heatedWater,heatedGhost,heatedFoodie,heatedFrost,heatedSplash,heatedGas,heatedRobot];const heaterProtectedTypes=[heatedWater,heatedGhost,heatedFoodie,heatedFrost,heatedSplash,heatedGas,heatedRobot].every(HeaterTestHooks.heaterFootprintProtected);SnowMutationTestHooks.ensureFreezeResistance(heatedWater);const resistanceBeforeHeater=heatedWater.freezeResistanceRemaining;const heaterSnowOrb={snowCovered:true,special:false,hp:100,maxHp:100,x:420,y:300,state:"active",targetable:true};state.balls=[heaterSnowOrb];SnowMutationTestHooks.applyFreezeHit(heatedWater,SnowMutationTestHooks.frozenRules,heaterSnowOrb);const levelOneBacklashHp=heaterSnowOrb.hp,levelOneResistanceAfter=heatedWater.freezeResistanceRemaining;heatedWater.freezeWarmingRemaining=30;SnowMutationTestHooks.updateTowerFreeze(heatedWater,24,SnowMutationTestHooks.frozenRules);const levelOneThawed=heatedWater.freezeWarmingRemaining;heatedWater.freezeResistanceRemaining=0;heatedWater.freezeResistanceRegenTimer=120;SnowMutationTestHooks.updateTowerFreeze(heatedWater,96,SnowMutationTestHooks.frozenRules);const levelOneRecovered=heatedWater.freezeResistanceRemaining;heater.level=2;applyLevelStats(heater);overlapHeater.level=1;applyLevelStats(overlapHeater);heatedWater.freezeWarmingRemaining=30;SnowMutationTestHooks.updateTowerFreeze(heatedWater,20,SnowMutationTestHooks.frozenRules);const levelTwoThawed=heatedWater.freezeWarmingRemaining;heatedWater.freezeResistanceRemaining=0;heatedWater.freezeResistanceRegenTimer=120;SnowMutationTestHooks.updateTowerFreeze(heatedWater,80,SnowMutationTestHooks.frozenRules);const levelTwoRecovered=heatedWater.freezeResistanceRemaining;heater.level=3;applyLevelStats(heater);SnowMutationTestHooks.ensureFreezeResistance(heatedWater);const levelThreeResistanceBefore=heatedWater.freezeResistanceRemaining;heaterSnowOrb.hp=100;SnowMutationTestHooks.applyFreezeHit(heatedWater,SnowMutationTestHooks.frozenRules,heaterSnowOrb);const heaterBacklashHp=heaterSnowOrb.hp,heaterResistanceAfter=heatedWater.freezeResistanceRemaining;heatedWater.x=heater.radius+TOWER_R+302;const heaterOutsideProtection=HeaterTestHooks.heaterFootprintProtected(heatedWater);SnowMutationTestHooks.applyFreezeHit(heatedWater,SnowMutationTestHooks.frozenRules,heaterSnowOrb);const heaterUnprotectedResistance=heatedWater.freezeResistanceRemaining');
assert.equal(run('heaterProtectedTypes'),true);
assert.equal(run('levelOneBacklashHp'),100);
assert.equal(run('levelOneResistanceAfter'),run('resistanceBeforeHeater-1'));
assert.equal(run('levelOneThawed'),0);
assert.equal(run('levelOneRecovered'),1);
assert.equal(run('levelTwoThawed'),0);
assert.equal(run('levelTwoRecovered'),1);
assert.equal(run('heaterBacklashHp'),75);
assert.equal(run('heaterResistanceAfter'),run('levelThreeResistanceBefore'));
assert.equal(run('heaterOutsideProtection'),false);
assert.equal(run('heaterUnprotectedResistance'),run('levelThreeResistanceBefore-1'));
run('const heaterEdge=HeaterTestHooks.createHeater(500,500),heaterEdgeTower=createElephant("elephant",500+heaterEdge.radius,500);state.towers=[heaterEdge,heaterEdgeTower];const heaterCenterAndEdge={center:HeaterTestHooks.heaterFootprintProtected(heaterEdgeTower),level:HeaterTestHooks.heaterWarmthLevel(heaterEdgeTower)};heaterEdgeTower.x+=.01;heaterCenterAndEdge.outside=HeaterTestHooks.heaterFootprintProtected(heaterEdgeTower)');
assert.deepEqual(JSON.parse(JSON.stringify(run('heaterCenterAndEdge'))),{center:true,level:1,outside:false});
run('const upgradeHeater=HeaterTestHooks.createHeater(100,100);state.towers=[upgradeHeater];state.selectedTower=upgradeHeater;state.currency=500;upgradeSelected();const heaterLevelTwoRadius=upgradeHeater.radius;upgradeSelected();const heaterLevelThreeRadius=upgradeHeater.radius;const heaterUpgradeBlocked=ui.upgrade.disabled;state.selectedTower=upgradeHeater;const heaterRefundBeforeSell=state.currency;sellSelected()');
assert.equal(run('upgradeHeater.level'),3);
assert.equal(run('heaterLevelTwoRadius'),150);
assert.equal(run('heaterLevelThreeRadius'),190);
assert.equal(run('heaterUpgradeBlocked'),true);
assert.equal(run('state.currency'),run('heaterRefundBeforeSell+25'));

// A Snow-Covered Orb may only choose towers whose *live* range contains it.
// This also proves a distant tower cannot be frozen merely because it is the
// closest eligible tower somewhere else on the map.
run('const snowRangeNear={kind:"elephant",towerType:"base",towerId:101,sold:false,behavior:"home",x:250,y:250,radius:155},snowRangeMiddle={kind:"elephant",towerType:"base",towerId:102,sold:false,behavior:"home",x:700,y:250,radius:230},snowRangeEnd={kind:"elephant",towerType:"base",towerId:103,sold:false,behavior:"home",x:1060,y:250,radius:155};state.towers=[snowRangeNear,snowRangeMiddle,snowRangeEnd];const snowRangeOrb={x:400,y:250};var snowTargetInsideRange=SnowMutationTestHooks.closestFreezeTarget(snowRangeOrb);snowRangeOrb.x=431;var snowTargetOutsideEveryRange=SnowMutationTestHooks.closestFreezeTarget(snowRangeOrb)');
assert.equal(run('snowTargetInsideRange===snowRangeNear'),true);
assert.equal(run('snowTargetOutsideEveryRange'),null);
assert.equal(run('SnowMutationTestHooks.validFreezeTarget(snowRangeNear,{x:405,y:250})'),true);
assert.equal(run('SnowMutationTestHooks.validFreezeTarget(snowRangeNear,{x:406,y:250})'),false);

// A Snow-Capped Food Orb must ignore only the elephants chasing that exact
// Food Orb. Other nearby elephants, and a different Food Orb, remain normal
// freeze targets. Releasing the Food Orb immediately removes that exclusion.
run('reset();tutorialData.completed=true;state.tutorialActive=false;const foodFreezeRules=SnowMutationTestHooks.frozenRules,foodOne={special:true,specialType:"food",snowCovered:true,state:"active",targetable:true,x:300,y:300,attracted:[]},foodTwo={special:true,specialType:"food",snowCovered:true,state:"active",targetable:true,x:305,y:300,attracted:[]},foodChaserA=createElephant("elephant",290,300),foodChaserB=createElephant("eyewear",292,300),foodBystander=createElephant("elephant",315,300);foodChaserA.lureOrb=foodOne;foodChaserA.behavior="following";foodChaserB.lureOrb=foodOne;foodChaserB.behavior="following";foodOne.attracted=[foodChaserA,foodChaserB];state.towers=[foodChaserA,foodChaserB,foodBystander];state.balls=[foodOne,foodTwo];SnowMutationTestHooks.ensureFreezeResistance(foodChaserA);SnowMutationTestHooks.ensureFreezeResistance(foodChaserB);SnowMutationTestHooks.ensureFreezeResistance(foodBystander);const foodFreezeState={oneExcludesA:!SnowMutationTestHooks.validFreezeTarget(foodChaserA,foodOne),oneExcludesB:!SnowMutationTestHooks.validFreezeTarget(foodChaserB,foodOne),oneTargetIsBystander:SnowMutationTestHooks.closestFreezeTarget(foodOne)===foodBystander,twoAllowsA:SnowMutationTestHooks.validFreezeTarget(foodChaserA,foodTwo),twoAllowsB:SnowMutationTestHooks.validFreezeTarget(foodChaserB,foodTwo),aResistanceBefore:foodChaserA.freezeResistanceRemaining,bResistanceBefore:foodChaserB.freezeResistanceRemaining,bystanderResistanceBefore:foodBystander.freezeResistanceRemaining};foodFreezeState.aApplied=SnowMutationTestHooks.applyFreezeHit(foodChaserA,foodFreezeRules,foodOne);foodFreezeState.bApplied=SnowMutationTestHooks.applyFreezeHit(foodChaserB,foodFreezeRules,foodOne);foodFreezeState.bystanderApplied=SnowMutationTestHooks.applyFreezeHit(foodBystander,foodFreezeRules,foodOne);foodFreezeState.aResistanceAfter=foodChaserA.freezeResistanceRemaining;foodFreezeState.bResistanceAfter=foodChaserB.freezeResistanceRemaining;foodFreezeState.bystanderResistanceAfter=foodBystander.freezeResistanceRemaining;releaseElephants(foodOne);foodFreezeState.afterReleaseA=SnowMutationTestHooks.validFreezeTarget(foodChaserA,foodTwo);foodFreezeState.afterReleaseB=SnowMutationTestHooks.validFreezeTarget(foodChaserB,foodTwo);foodFreezeState.returningA=foodChaserA.behavior;foodFreezeState.returningB=foodChaserB.behavior');
assert.deepEqual(JSON.parse(JSON.stringify(run('foodFreezeState'))),{oneExcludesA:true,oneExcludesB:true,oneTargetIsBystander:true,twoAllowsA:true,twoAllowsB:true,aResistanceBefore:1,bResistanceBefore:2,bystanderResistanceBefore:1,aApplied:false,bApplied:false,bystanderApplied:true,aResistanceAfter:1,bResistanceAfter:2,bystanderResistanceAfter:0,afterReleaseA:true,afterReleaseB:true,returningA:'returning',returningB:'returning'});

// Owner and Admin use the same optional final mutation parser. Omitting it is
// an explicit unmutated override, even on late Ice-map waves.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.wave=20;debugWrite=(message,kind)=>{state.debugMessage=message;state.debugKind=kind};adminDebugWrite=(message,kind)=>{state.adminDebugMessage=message;state.adminDebugKind=kind};executeDebugCommand("/spawn normal 0 2");executeDebugCommand("/spawn ghost 1 2");executeDebugCommand("/spawn food 2");executeDebugCommand("/spawn fume 1");executeDebugCommand("/spawn engineer 1")');
assert.equal(run('state.balls.length'),8);
assert.equal(run('state.balls.every(orb=>orb.snowMutationChecked&&orb.snowCovered===false&&!orb.iceShieldHits)'),true);
run('state.balls=[];executeDebugCommand("/spawn normal 0 2 SnOwCaP");executeDebugCommand("/spawn ghost 2 2 snowcap");executeDebugCommand("/spawn food 2 snowcap");executeDebugCommand("/spawn fume 1 snowcap");executeDebugCommand("/spawn engineer 1 snowcap")');
assert.equal(run('state.balls.length'),8);
assert.equal(run('state.balls.every(orb=>orb.snowMutationChecked&&orb.snowCovered&&orb.snowFreezeTimer>=5&&orb.snowFreezeTimer<=10)'),true);
run('const ownerCountBeforeUnknown=state.balls.length;executeDebugCommand("/spawn normal 0 2 blizzard")');
assert.equal(run('state.balls.length'),run('ownerCountBeforeUnknown'));
assert.equal(run('state.debugMessage'),'Unknown mutation: blizzard. Available mutations: snowcap, iceshield.');
run('executeDebugCommand("/spawn invalid 2 snowcap")');
assert.equal(run('state.debugMessage'),'Invalid spawn type. Use normal, ghost, food, fume, or engineer.');
run('executeDebugCommand("/help")');
assert.equal(run('state.debugMessage.includes("/spawn engineer [count] [mutation]")&&state.debugMessage.includes("Mutations available: snowcap, iceshield")&&state.debugMessage.includes("/spawn normal 5 3 iceshield")'),true);
run('state.balls=[];executeAdminDebugCommand("/spawn normal 0 2");executeAdminDebugCommand("/spawn ghost 1 2");executeAdminDebugCommand("/spawn food 2");executeAdminDebugCommand("/spawn fume 1");executeAdminDebugCommand("/spawn engineer 1")');
assert.equal(run('state.balls.length'),8);
assert.equal(run('state.balls.every(orb=>orb.snowMutationChecked&&orb.snowCovered===false&&!orb.iceShieldHits)'),true);
run('state.balls=[];executeAdminDebugCommand("/spawn normal 2 snowcap");executeAdminDebugCommand("/spawn ghost 2 2 SNOWCAP");executeAdminDebugCommand("/spawn food 2 snowcap");executeAdminDebugCommand("/spawn fume 1 snowcap");executeAdminDebugCommand("/spawn engineer 1 snowcap")');
assert.equal(run('state.balls.length'),7);
assert.equal(run('state.balls.every(orb=>orb.snowCovered)'),true);
run('const adminCountBeforeUnknown=state.balls.length;executeAdminDebugCommand("/spawn food 2 freezer")');
assert.equal(run('state.balls.length'),run('adminCountBeforeUnknown'));
assert.equal(run('state.adminDebugMessage'),'Unknown mutation: freezer. Available mutations: snowcap, iceshield.');
run('executeAdminDebugCommand("/help")');
assert.equal(run('state.adminDebugMessage.includes("/spawn normal <tier> [count] [mutation]")&&state.adminDebugMessage.includes("Mutations available: snowcap, iceshield")&&state.adminDebugMessage.includes("/spawn normal 5 3 iceshield")'),true);
assert.equal(run('state.adminDebugMessage.includes("ADMIN COMMANDS")&&!state.adminDebugMessage.includes("/kill")&&!state.adminDebugMessage.includes("/win")&&!state.adminDebugMessage.includes("/map")'),true);

// Check that different shield durabilities block damage until the last layer breaks.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.paused=false;const iceDirect={special:false,ghost:false,tier:0,hp:100,maxHp:100,x:300,y:200,state:"active",targetable:true,reward:1,wave:14,iceShieldHits:2,iceShieldMaxHits:2};state.balls=[iceDirect];const shieldWater=createElephant("elephant",200,200);hitOrb(shieldWater,iceDirect);const directAfterFirst=iceDirect.hp;hitOrb(shieldWater,iceDirect);const directAfterSecond=iceDirect.hp;hitOrb(shieldWater,iceDirect);const directAfterThird=iceDirect.hp');
assert.equal(run('iceDirect.iceShieldHits'),0);
assert.equal(run('directAfterFirst'),100);
assert.equal(run('directAfterSecond'),100);
assert.ok(run('directAfterThird<100'));
run('const iceShieldCaseResults=[];for(const durability of [1,3,5]){const orb={special:false,ghost:false,tier:0,hp:100,maxHp:100,x:300,y:200,state:"active",targetable:true,reward:1,iceShieldHits:durability,iceShieldMaxHits:durability};state.balls=[orb];for(let hit=0;hit<durability;hit++)hitOrb(shieldWater,orb);const hpAfterBlocked=orb.hp;hitOrb(shieldWater,orb);iceShieldCaseResults.push({durability,hits:orb.iceShieldHits,hpAfterBlocked,hpAfterNext:orb.hp})}');
assert.deepEqual(JSON.parse(JSON.stringify(run('iceShieldCaseResults'))),[{durability:1,hits:0,hpAfterBlocked:100,hpAfterNext:70.3},{durability:3,hits:0,hpAfterBlocked:100,hpAfterNext:70.3},{durability:5,hits:0,hpAfterBlocked:100,hpAfterNext:70.3}]);
run('const iceSplash={special:false,ghost:false,tier:0,hp:100,maxHp:100,x:300,y:200,state:"active",targetable:true,reward:1,iceShieldHits:3,iceShieldMaxHits:3};state.balls=[iceSplash];const shieldSplash=createElephant("splash",200,200);for(let pulse=0;pulse<3;pulse++){shieldSplash.splashAttack={hitApplied:false};applySplashPulseHit(shieldSplash)}const splashHpAfterBlocked=iceSplash.hp;shieldSplash.splashAttack={hitApplied:false};applySplashPulseHit(shieldSplash);const splashHpAfterNext=iceSplash.hp');
assert.equal(run('iceSplash.iceShieldHits'),0);
assert.equal(run('splashHpAfterBlocked'),100);
assert.ok(run('splashHpAfterNext<100'));
run('const iceFrost={special:false,ghost:false,tier:0,hp:50,maxHp:100,x:330,y:200,state:"active",targetable:true,iceShieldHits:2,iceShieldMaxHits:2};state.balls=[iceFrost];const shieldFrost={kind:"elephant",towerType:"frost",x:200,y:200,attack:0,recoil:0};fire(shieldFrost,iceFrost);fire(shieldFrost,iceFrost);const frostStacksWhileShielded=iceFrost.frostSlowStacks||0,frostHpWhileShielded=iceFrost.hp;iceFrost.iceShieldHits=0;fire(shieldFrost,iceFrost)');
assert.equal(run('frostStacksWhileShielded'),0);
assert.equal(run('frostHpWhileShielded'),50);
assert.equal(run('iceFrost.iceShieldHits'),0);
assert.equal(run('iceFrost.frostSlowStacks'),1);
// Frost attacks never consume Ice Shield layers or trigger Snow-Capped heal,
// regardless of normal/ghost/special orb type.
run('const frostShieldVariants=[{special:false,ghost:false,tier:2,hp:80,maxHp:100},{special:false,ghost:true,tier:2,hp:80,maxHp:100},{special:true,specialType:"food",durability:3,maxDurability:3,hp:3,maxHp:3},{special:true,specialType:"fume",durability:3,maxDurability:3,hp:3,maxHp:3},{special:true,specialType:"engineer",durability:3,maxDurability:3,hp:3,maxHp:3},{special:false,ghost:false,tier:2,snowCovered:true,hp:80,maxHp:100}];for(const [index,orb] of frostShieldVariants.entries()){Object.assign(orb,{x:360+index*8,y:220,state:"active",targetable:true,iceShieldHits:2,iceShieldMaxHits:2});state.balls=[orb];fire(shieldFrost,orb);fire(shieldFrost,orb)}const frostShieldVariantResults=frostShieldVariants.map(orb=>({hits:orb.iceShieldHits,hp:orb.hp,durability:orb.durability,slow:orb.frostSlowStacks||0,heals:orb.snowWeightHeals||0}))');
assert.deepEqual(JSON.parse(JSON.stringify(run('frostShieldVariantResults'))),[{hits:2,hp:80,slow:0,heals:0},{hits:2,hp:80,slow:0,heals:0},{hits:2,hp:3,durability:3,slow:0,heals:0},{hits:2,hp:3,durability:3,slow:0,heals:0},{hits:2,hp:3,durability:3,slow:0,heals:0},{hits:2,hp:80,slow:0,heals:0}]);
// Frost remains a zero-damage control tower in Foundry, while Frozen Expanse
// gives unshielded normal orbs half of Water's base damage plus normal rules.
run('const frostDamageMapBefore=GameContent.activeMap;GameContent.activeMap=GameContent.indexes.maps.frozen_expanse;reset();tutorialData.completed=true;state.tutorialActive=false;const iceDamageFrost=createElephant("frost",200,200),iceDamageNormal={special:false,ghost:false,tier:2,hp:100,maxHp:100,x:300,y:200,state:"active",targetable:true},iceDamageSpecial={special:true,specialType:"food",durability:4,maxDurability:4,hp:4,x:320,y:200,state:"active",targetable:true},iceDamageSnow={special:false,ghost:false,tier:2,snowCovered:true,hp:50,maxHp:100,x:340,y:200,state:"active",targetable:true},iceDamageShield={special:false,ghost:false,tier:2,hp:100,maxHp:100,x:360,y:200,state:"active",targetable:true,iceShieldHits:3,iceShieldMaxHits:3};state.balls=[iceDamageNormal];fire(iceDamageFrost,iceDamageNormal);state.balls=[iceDamageSpecial];fire(iceDamageFrost,iceDamageSpecial);state.balls=[iceDamageSnow];fire(iceDamageFrost,iceDamageSnow);state.balls=[iceDamageShield];fire(iceDamageFrost,iceDamageShield);const iceFrostDamageState={base:iceDamageFrost.damage,normalHp:iceDamageNormal.hp,normalSlow:iceDamageNormal.frostSlowStacks,specialDurability:iceDamageSpecial.durability,snowHp:iceDamageSnow.hp,snowSlow:iceDamageSnow.frostSlowStacks||0,shieldHp:iceDamageShield.hp,shieldHits:iceDamageShield.iceShieldHits,shieldSlow:iceDamageShield.frostSlowStacks||0,easy:(state.difficulty="easy",damageAgainst(iceDamageFrost,iceDamageNormal)),normal:(state.difficulty="normal",damageAgainst(iceDamageFrost,iceDamageNormal)),hard:(state.difficulty="hard",damageAgainst(iceDamageFrost,iceDamageNormal))};GameContent.activeMap=frostDamageMapBefore;state.difficulty="normal";const foundryFrost=createElephant("frost",200,200),foundryFrostOrb={special:false,ghost:false,tier:2,hp:100,maxHp:100,x:300,y:200,state:"active",targetable:true};state.balls=[foundryFrostOrb];fire(foundryFrost,foundryFrostOrb);iceFrostDamageState.foundryBase=foundryFrost.damage;iceFrostDamageState.foundryHp=foundryFrostOrb.hp');
approximately(run('iceFrostDamageState.base'),13.5);
approximately(run('iceFrostDamageState.normalHp'),86.5);
assert.equal(run('iceFrostDamageState.normalSlow'),1);
assert.equal(run('iceFrostDamageState.specialDurability'),4);
approximately(run('iceFrostDamageState.snowHp'),55);
assert.equal(run('iceFrostDamageState.snowSlow'),0);
assert.deepEqual(JSON.parse(JSON.stringify(run('({shieldHp:iceFrostDamageState.shieldHp,shieldHits:iceFrostDamageState.shieldHits,shieldSlow:iceFrostDamageState.shieldSlow})'))),{shieldHp:100,shieldHits:3,shieldSlow:0});
approximately(run('iceFrostDamageState.easy'),14.175);
approximately(run('iceFrostDamageState.normal'),13.5);
approximately(run('iceFrostDamageState.hard'),12.555);
assert.equal(run('iceFrostDamageState.foundryBase'),0);
assert.equal(run('iceFrostDamageState.foundryHp'),100);
run('const iceMini={special:false,ghost:false,tier:0,hp:100,maxHp:100,x:420,y:220,state:"active",targetable:true,iceShieldHits:2,iceShieldMaxHits:2};state.balls=[iceMini];const iceShieldFactory=createRobotElephant(420,220);iceShieldFactory.level=5;applyLevelStats(iceShieldFactory);const iceShieldMiniRobot=createMiniRobot(iceShieldFactory);iceShieldMiniRobot.x=420;iceShieldMiniRobot.y=220;miniRobotAttack(iceShieldMiniRobot,iceMini);miniRobotAttack(iceShieldMiniRobot,iceMini);const miniAfterBlocked=iceMini.hp;miniRobotAttack(iceShieldMiniRobot,iceMini);const miniAfterThird=iceMini.hp');
assert.equal(run('iceMini.iceShieldHits'),0);
assert.equal(run('miniAfterBlocked'),100);
assert.ok(run('miniAfterThird<100'));
run('const iceCollision={special:false,ghost:false,tier:0,hp:10,maxHp:10,x:450,y:220,state:"active",targetable:true,iceShieldHits:2,iceShieldMaxHits:2};state.balls=[iceCollision];state.towers=[];const collisionFactory=createRobotElephant(450,220);collisionFactory.level=5;applyLevelStats(collisionFactory);const collisionMini=createMiniRobot(collisionFactory);collisionMini.x=450;collisionMini.y=220;collisionMini.backSeg=2;collisionMini.cooldown=10;state.miniRobots=[collisionMini];updateMiniRobots(.01);const collisionStillPresent=state.balls.includes(iceCollision);updateMiniRobots(.01);const collisionShieldBroken=iceCollision.iceShieldHits===0;updateMiniRobots(.01)');
assert.equal(run('collisionStillPresent'),true);
assert.equal(run('collisionShieldBroken'),true);
assert.equal(run('state.balls.includes(iceCollision)'),false);
run('state.balls=[];executeDebugCommand("/spawn normal 0 iceshield");executeDebugCommand("/spawn ghost 1 iceshield");executeDebugCommand("/spawn food iceshield");executeDebugCommand("/spawn fume iceshield");executeDebugCommand("/spawn engineer iceshield")');
assert.equal(run('state.balls.length'),5);
assert.equal(run('state.balls.every(orb=>orb.iceShieldHits>=1&&orb.iceShieldHits<=5&&orb.iceShieldHits===orb.iceShieldMaxHits&&!orb.snowCovered)'),true);
run('state.balls=[];executeAdminDebugCommand("/spawn normal 0 iceshield");executeAdminDebugCommand("/spawn ghost 1 iceshield");executeAdminDebugCommand("/spawn food iceshield");executeAdminDebugCommand("/spawn fume iceshield");executeAdminDebugCommand("/spawn engineer iceshield")');
assert.equal(run('state.balls.length'),5);
assert.equal(run('state.balls.every(orb=>orb.iceShieldHits>=1&&orb.iceShieldHits<=5&&orb.iceShieldHits===orb.iceShieldMaxHits&&!orb.snowCovered)'),true);
run('state.balls=[];for(let index=0;index<100;index++)executeDebugCommand("/spawn normal 0 iceshield");const ownerIceShieldDurabilities=[...new Set(state.balls.map(orb=>orb.iceShieldMaxHits))].sort();state.balls=[];for(let index=0;index<100;index++)executeAdminDebugCommand("/spawn normal 0 iceshield");const adminIceShieldDurabilities=[...new Set(state.balls.map(orb=>orb.iceShieldMaxHits))].sort()');
assert.deepEqual(Array.from(run('ownerIceShieldDurabilities')),[1,2,3,4,5]);
assert.deepEqual(Array.from(run('adminIceShieldDurabilities')),[1,2,3,4,5]);
// A mutation token in the optional count position still represents one orb.
run('state.balls=[];executeDebugCommand("/spawn normal 5 iceshield");var ownerIceShieldOne=state.balls.length,ownerIceShieldOneMessage=state.debugMessage;executeDebugCommand("/spawn normal 5 3 iceshield");var ownerIceShieldTotal=state.balls.length,ownerIceShieldManyMessage=state.debugMessage');
assert.equal(run('ownerIceShieldOne'),1);
assert.equal(run('ownerIceShieldTotal'),4);
assert.equal(run('ownerIceShieldOneMessage'),'Spawned 1 Tier 5 Normal Orb(s) with Ice Shield.');
assert.equal(run('ownerIceShieldManyMessage'),'Spawned 3 Tier 5 Normal Orb(s) with Ice Shield.');
assert.equal(run('state.balls.every(orb=>orb.iceShieldHits>=1&&orb.iceShieldHits<=5&&orb.iceShieldHits===orb.iceShieldMaxHits)'),true);
run('state.balls=[];executeAdminDebugCommand("/spawn normal 5 iceshield");var adminIceShieldOne=state.balls.length,adminIceShieldOneMessage=state.adminDebugMessage;executeAdminDebugCommand("/spawn normal 5 3 iceshield");var adminIceShieldTotal=state.balls.length,adminIceShieldManyMessage=state.adminDebugMessage');
assert.equal(run('adminIceShieldOne'),1);
assert.equal(run('adminIceShieldTotal'),4);
assert.equal(run('adminIceShieldOneMessage'),'Spawned 1 Tier 5 Normal Orb(s) with Ice Shield.');
assert.equal(run('adminIceShieldManyMessage'),'Spawned 3 Tier 5 Normal Orb(s) with Ice Shield.');
assert.equal(run('state.balls.every(orb=>orb.iceShieldHits>=1&&orb.iceShieldHits<=5&&orb.iceShieldHits===orb.iceShieldMaxHits)'),true);
run('state.balls=[];const ownerTierTwoShieldResult=executeDebugCommand("/spawn normal 2 5 iceshield"),ownerTierTwoShieldMessage=state.debugMessage,ownerTierTwoShieldCount=state.balls.length;state.balls=[];const adminTierTwoShieldResult=executeAdminDebugCommand("/spawn normal 2 5 iceshield"),adminTierTwoShieldMessage=state.adminDebugMessage,adminTierTwoShieldCount=state.balls.length');
assert.equal(run('ownerTierTwoShieldResult.ok'),true);
assert.equal(run('adminTierTwoShieldResult.ok'),true);
assert.equal(run('ownerTierTwoShieldCount'),5);
assert.equal(run('adminTierTwoShieldCount'),5);
assert.equal(run('ownerTierTwoShieldMessage'),'Spawned 5 Tier 2 Normal Orb(s) with Ice Shield.');
assert.equal(run('adminTierTwoShieldMessage'),'Spawned 5 Tier 2 Normal Orb(s) with Ice Shield.');
assert.equal(run('state.balls.every(orb=>orb.iceShieldHits>=1&&orb.iceShieldHits<=5&&orb.iceShieldHits===orb.iceShieldMaxHits)'),true);
assert.deepEqual(JSON.parse(JSON.stringify(run('["/spawn normal 5 snowcap","/spawn normal 5 3 snowcap","/spawn normal 5","/spawn normal 5 3","/spawn ghost 2 iceshield","/spawn ghost 2 3 iceshield","/spawn food iceshield","/spawn food 3 iceshield","/spawn fume iceshield","/spawn engineer iceshield"].map(command=>SnowMutationTestHooks.parseDebugSpawn(command)).map(parsed=>[parsed.type,parsed.tier,parsed.count,parsed.mutation])'))),[['normal',5,1,'snowcap'],['normal',5,3,'snowcap'],['normal',5,1,null],['normal',5,3,null],['ghost',2,1,'iceshield'],['ghost',2,3,'iceshield'],['food',null,1,'iceshield'],['food',null,3,'iceshield'],['fume',null,1,'iceshield'],['engineer',null,1,'iceshield']]);

// Flame Elephant behavior and persistence.
assert.equal(run('FlameElephantTestHooks.definition.cost'),225);
assert.equal(run('FlameElephantTestHooks.definition.shopDescription'),'Burns orbs • Melts Ice Shields • Freeze immune');
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.currency=5000;const flameTower=FlameElephantTestHooks.createFlameElephant(220,220);state.towers=[flameTower];selectTower(flameTower);const flameSelectedName=ui.towerName.textContent;for(let level=1;level<5;level++)upgradeSelected();const flameLevelFive=flameTower.level,flameSnapshot=finaleTowerSnapshot(flameTower),flameRefundBefore=state.currency;sellSelected();const flameRefund=state.currency-flameRefundBefore');
assert.equal(run('flameSelectedName'),'FLAME ELEPHANT');
assert.equal(run('flameLevelFive'),5);
assert.equal(run('flameRefund'),113);
assert.equal(run('flameSnapshot.towerType'),'flame');
assert.equal(run('flameSnapshot.contentId'),'flame_elephant');

run('reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.paused=false;const burnTower=FlameElephantTestHooks.createFlameElephant(200,200),burnOrb={special:false,ghost:false,tier:1,hp:100,maxHp:100,x:260,y:200,state:"active",targetable:true,reward:1};state.towers=[burnTower];state.balls=[burnOrb];FlameElephantTestHooks.applyBurn(burnTower,burnOrb);const burnHpSteps=[];for(let second=0;second<5;second++){FlameElephantTestHooks.updateBurns(1);burnHpSteps.push(Math.round(burnOrb.hp*100)/100)}const burnEffectsAfterFive=FlameElephantTestHooks.burnList(burnOrb).length');
assert.deepEqual(Array.from(run('burnHpSteps')),[94.33,88.66,82.99,77.32,71.65]);
assert.equal(run('burnEffectsAfterFive'),0);
run('const hardBurnOrb={special:false,ghost:false,tier:1,hp:100,maxHp:100,x:265,y:200,state:"active",targetable:true,reward:1};state.difficulty="hard";state.balls=[hardBurnOrb];FlameElephantTestHooks.applyBurn(burnTower,hardBurnOrb);FlameElephantTestHooks.updateBurns(1);const hardBurnTickDamage=100-hardBurnOrb.hp;state.difficulty="normal"');
approximately(run('hardBurnTickDamage'),5.67);
run('const refreshOrb={special:false,ghost:false,tier:1,hp:200,maxHp:200,x:270,y:200,state:"active",targetable:true,reward:1};state.balls=[refreshOrb];FlameElephantTestHooks.applyBurn(burnTower,refreshOrb);FlameElephantTestHooks.updateBurns(.5);FlameElephantTestHooks.applyBurn(burnTower,refreshOrb);const sameTowerBurnCount=FlameElephantTestHooks.burnList(refreshOrb).length,sameTowerRefreshedRemaining=FlameElephantTestHooks.burnList(refreshOrb)[0].remaining;const secondFlame=FlameElephantTestHooks.createFlameElephant(210,210);state.towers.push(secondFlame);FlameElephantTestHooks.applyBurn(secondFlame,refreshOrb);const differentTowerBurnCount=FlameElephantTestHooks.burnList(refreshOrb).length;FlameElephantTestHooks.updateBurns(.5);const refreshedFirstTickDamage=200-refreshOrb.hp');
assert.equal(run('sameTowerBurnCount'),1);
assert.equal(run('sameTowerRefreshedRemaining'),5);
assert.equal(run('differentTowerBurnCount'),2);
approximately(run('refreshedFirstTickDamage'),5.67);

run('const meltFull={special:false,ghost:false,tier:0,hp:100,maxHp:100,x:300,y:200,state:"active",targetable:true,iceShieldHits:2,iceShieldMaxHits:2,snowCovered:true},meltCracked={special:false,ghost:false,tier:0,hp:100,maxHp:100,x:330,y:200,state:"active",targetable:true,iceShieldHits:1,iceShieldMaxHits:2,snowCovered:true};state.balls=[meltFull,meltCracked];const meltFullResult=FlameElephantTestHooks.flameHit(burnTower,meltFull),meltCrackedResult=FlameElephantTestHooks.flameHit(burnTower,meltCracked)');
assert.equal(run('meltFullResult'),'melt');
assert.equal(run('meltCrackedResult'),'melt');
assert.deepEqual(JSON.parse(JSON.stringify(run('[meltFull,meltCracked].map(orb=>({hits:orb.iceShieldHits,max:orb.iceShieldMaxHits,hp:orb.hp,snow:orb.snowCovered,melt:orb.iceShieldMeltLife>0}))'))),[{hits:0,max:2,hp:100,snow:true,melt:true},{hits:0,max:2,hp:100,snow:true,melt:true}]);

run('state.balls=[];state.towers=[burnTower];const ghostFlameTarget={ghost:true,targetable:true,state:"active"},bossBurnTarget={special:false,ghost:false,isFusedBoss:true,shieldActive:true,tier:10,hp:500,maxHp:500,x:320,y:200,state:"active",targetable:true},engineerBurnTarget={special:true,specialType:"engineer",hp:10,durability:10,maxDurability:10,x:340,y:200,state:"active",targetable:true,digInvincible:true};state.balls=[bossBurnTarget,engineerBurnTarget];const flameCanSeeGhost=canTowerTarget(burnTower,ghostFlameTarget),bossBurnApplied=FlameElephantTestHooks.applyBurn(burnTower,bossBurnTarget),engineerBurnApplied=FlameElephantTestHooks.applyBurn(burnTower,engineerBurnTarget);FlameElephantTestHooks.updateBurns(5)');
assert.equal(run('flameCanSeeGhost'),false);
assert.equal(run('bossBurnApplied'),false);
assert.equal(run('engineerBurnApplied'),false);
assert.equal(run('bossBurnTarget.hp'),500);
assert.equal(run('engineerBurnTarget.hp'),10);

run('state.balls=[];state.towers=[burnTower];burnTower.freezeResistanceMax=1;burnTower.freezeResistanceRemaining=1;const freezeAttemptOrb={snowCovered:true,special:false,hp:100,maxHp:100,x:220,y:200,state:"active",targetable:true};state.balls=[freezeAttemptOrb];const flameSteamBefore=FlameElephantTestHooks.freezeSteamCount();SnowMutationTestHooks.applyFreezeHit(burnTower,SnowMutationTestHooks.frozenRules,freezeAttemptOrb);const flameSteamAfter=FlameElephantTestHooks.freezeSteamCount(),flameWarmthLevel=HeaterTestHooks.heaterWarmthLevel(burnTower)');
assert.equal(run('burnTower.freezeResistanceRemaining'),1);
assert.equal(run('burnTower.freezeWarmingRemaining||0'),0);
assert.equal(run('flameSteamAfter'),run('flameSteamBefore+1'));
assert.equal(run('flameWarmthLevel'),0);

run('const cleanupOrb={special:false,ghost:false,tier:0,hp:100,maxHp:100,x:250,y:200,state:"active",targetable:true};state.balls=[cleanupOrb];state.towers=[burnTower];FlameElephantTestHooks.applyBurn(burnTower,cleanupOrb);const cleanupSnapshot=finaleOrbSnapshot(cleanupOrb),burnPresentBeforeCleanup=FlameElephantTestHooks.burnList(cleanupOrb).length;FlameElephantTestHooks.clearFlameRuntime();const burnPresentAfterCleanup=FlameElephantTestHooks.burnList(cleanupOrb).length');
assert.equal(run('burnPresentBeforeCleanup'),1);
assert.equal(run('burnPresentAfterCleanup'),0);
assert.equal(run('cleanupSnapshot.flameBurns'),undefined);
assert.match(fs.readFileSync('./snow-mutation.js','utf8'),/Permanent Flame Immunity/);
assert.match(css,/linear-gradient\(90deg,#ffe75d 0%,#ffb12e 42%,#f36d2e 76%,#e64a26 100%\)/);
assert.match(css,/\.flame-preview/);
assert.match(fs.readFileSync('./flame-elephant.js','utf8'),/function drawFlameStreams/);
assert.match(fs.readFileSync('./flame-elephant.js','utf8'),/iceShieldMeltLife/);

// Frost hits add exactly one game-time stack each, cap at five, and apply one
// final 5%-per-stack slow after every preceding orb-speed modifier.
run('reset();tutorialData.completed=true;state.tutorialActive=false;state.status="playing";state.paused=false;state.gameSpeed=1;const frostTowers=Array.from({length:5},(_,index)=>({kind:"elephant",towerType:"frost",towerId:900+index,x:20,y:20,attack:0,recoil:0}));const frostNormal={special:false,ghost:false,tier:0,hp:100,maxHp:100,x:300,y:200,state:"active",targetable:true};state.balls=[frostNormal];const frostBaseSpeed=orbMovementSpeed(frostNormal);const frostSpeedSteps=[];for(const tower of frostTowers){fire(tower,frostNormal);frostSpeedSteps.push(orbMovementSpeed(frostNormal)/frostBaseSpeed)}');
assert.deepEqual(Array.from(run('frostSpeedSteps')),[.95,.9,.85,.8,.75]);
assert.equal(run('frostNormal.frostSlowStacks'),5);
assert.equal(run('frostNormal.hp'),100);
run('const frostLifeBeforeRefresh=frostNormal.frostSlowLife;fire(frostTowers[0],frostNormal)');
assert.equal(run('frostNormal.frostSlowStacks'),5);
assert.ok(run('frostNormal.frostSlowLife>=frostLifeBeforeRefresh'));
approximately(run('orbMovementSpeed(frostNormal)'),run('frostBaseSpeed*.75'));
run('const frostVariants=[{special:false,ghost:true,tier:0,hp:100,maxHp:100,x:340,y:200,state:"active",targetable:true},{special:true,specialType:"food",originalSpeed:80,hits:0,maxDurability:10,durability:10,hp:10,x:380,y:200,state:"active",targetable:true},{special:true,specialType:"fume",originalSpeed:80,hits:0,maxDurability:10,durability:10,hp:10,x:420,y:200,state:"active",targetable:true},{special:true,specialType:"engineer",originalSpeed:80,hits:0,maxDurability:10,durability:10,hp:10,x:460,y:200,state:"active",targetable:true}];state.balls=[...frostVariants];for(const orb of frostVariants){const base=orbMovementSpeed(orb);for(const tower of frostTowers)fire(tower,orb);orb.frostSlowRatio=orbMovementSpeed(orb)/base}');
assert.equal(run('frostVariants.every(orb=>orb.frostSlowStacks===5&&Math.abs(orb.frostSlowRatio-.75)<1e-9)'),true);
// Snow-Capped normal, Ghost, Food, Fume, and Engineer variants are healed by
// Frost instead. They gain no normal Frost stacks and accrue 2% snow weight
// per real heal, with special-orb durability restored alongside displayed HP.
run('const snowCapVariants=[{special:false,ghost:false,tier:0,hp:50,maxHp:100,snowCovered:true,x:500,y:200,state:"active",targetable:true},{special:false,ghost:true,tier:0,hp:50,maxHp:100,snowCovered:true,x:540,y:200,state:"active",targetable:true},{special:true,specialType:"food",originalSpeed:80,hits:5,maxDurability:10,durability:5,hp:5,snowCovered:true,x:580,y:200,state:"active",targetable:true},{special:true,specialType:"fume",originalSpeed:80,hits:5,maxDurability:10,durability:5,hp:5,snowCovered:true,x:620,y:200,state:"active",targetable:true},{special:true,specialType:"engineer",originalSpeed:80,hits:5,maxDurability:10,durability:5,hp:5,snowCovered:true,x:660,y:200,state:"active",targetable:true}];state.balls=[...snowCapVariants];for(const orb of snowCapVariants){for(let index=0;index<3;index++)fire(frostTowers[index],orb);const weight=orb.snowWeightHeals;orb.snowWeightHeals=0;const base=orbMovementSpeed(orb);orb.snowWeightHeals=weight;orb.snowWeightRatio=orbMovementSpeed(orb)/base}');
assert.equal(run('snowCapVariants.every(orb=>orb.frostSlowStacks===0&&orb.frostSlowLife===0&&orb.snowWeightHeals===3&&Math.abs(orb.snowWeightRatio-.94)<1e-9)'),true);
approximately(run('snowCapVariants[0].hp'),65);
approximately(run('snowCapVariants[2].hp'),6.5);
approximately(run('snowCapVariants[2].durability'),6.5);
run('const snowWeightFloorOrb={special:false,ghost:false,tier:0,hp:50,maxHp:100,snowCovered:true,x:700,y:200,state:"active",targetable:true};state.balls=[snowWeightFloorOrb];const snowWeightBaseSpeed=orbMovementSpeed(snowWeightFloorOrb);snowWeightFloorOrb.snowWeightHeals=100;const snowWeightFloorRatio=orbMovementSpeed(snowWeightFloorOrb)/snowWeightBaseSpeed;for(let index=0;index<40;index++)fire(frostTowers[0],snowCapVariants[0])');
approximately(run('snowWeightFloorRatio'),.25);
assert.equal(run('snowCapVariants[0].hp'),100);
run('state.balls=[frostNormal];frostNormal.frostSlowStacks=3;frostNormal.frostSlowLife=1.35;state.paused=true;update(scaledGameDelta(.4));var pausedFrostLife=frostNormal.frostSlowLife;state.paused=false;state.gameSpeed=1;update(scaledGameDelta(.2));var oneXLife=frostNormal.frostSlowLife;state.gameSpeed=1.5;update(scaledGameDelta(.2));var oneHalfXLife=frostNormal.frostSlowLife;state.gameSpeed=2;update(scaledGameDelta(.2));var twoXLife=frostNormal.frostSlowLife;update(scaledGameDelta(.5))');
approximately(run('pausedFrostLife'),1.35);
approximately(run('oneXLife'),1.15);
approximately(run('oneHalfXLife'),.85);
approximately(run('twoXLife'),.45);
assert.equal(run('frostNormal.frostSlowStacks'),0);
assert.equal(run('frostNormal.frostSlowLife'),0);
run('clearFinaleSave()');


// Frozen scenery blocks only the actual ground footprint. A tower body may be
// near an iceberg without its feet/shadow entering the visible silhouette.
assert.equal(run('overlapsFrozenScenery({x:454,y:82})'),false);
run('const frozenSceneryPlacementTypes=["elephant","eyewear","foodie","gas","splash","frost","robot","papaya","goldenPapaya"];const everyFrozenDecorationBlocksEveryPlacement=frozenSceneryPlacementTypes.every(type=>{state.placement=type;return FROZEN_SCENERY.every(item=>pointOverlapsFrozenScenery({x:item.x,y:item.y}))});state.placement=null');
assert.equal(run('everyFrozenDecorationBlocksEveryPlacement'),true);
run('state.placement="elephant";const firstIceberg=FROZEN_SCENERY.find(item=>item.kind==="iceberg"),nearIcebergWithoutBaseOverlap={x:firstIceberg.x-105,y:firstIceberg.y-40};const nearbyIcebergPlacementBlocked=pointOverlapsFrozenScenery(nearIcebergWithoutBaseOverlap);state.placement=null');
assert.equal(run('nearbyIcebergPlacementBlocked'),false);

// Compare the real renderer's drawing commands at identical time/scale for
// gameplay and its cutscene adapter, including tier markings and mutations.
vm.runInContext(fs.readFileSync('./cutscene-presentation.js','utf8'),context);
vm.runInContext(fs.readFileSync('./features/ice-base-action/ice-base-action.js','utf8'),context);
vm.runInContext(fs.readFileSync('./ice-opening-cutscene.js','utf8'),context);
run(`
  const artCommands=[];
  let recordingOrb=false;
  const savedArtMethods={};
  for(const name of ['save','restore','translate','rotate','scale','setTransform','beginPath','closePath','arc','ellipse','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','fill','stroke','fillRect','strokeRect','roundRect','setLineDash','clip']){
    savedArtMethods[name]=ctx[name];
    ctx[name]=(...args)=>{if(recordingOrb)artCommands.push([name,...args])};
  }
  for(const name of ['fillStyle','strokeStyle','lineWidth','shadowColor','shadowBlur','globalAlpha','globalCompositeOperation','lineCap','lineJoin']){
    let value=ctx[name];
    Object.defineProperty(ctx,name,{configurable:true,get:()=>value,set:next=>{value=next;if(recordingOrb)artCommands.push([name,next])}});
  }
  const gameplayArtTime=state.gameTime;
  const orbArtComparisons=[];
  for(let tier=0;tier<=10;tier++){
    for(const mutation of [{},{snowCovered:true},{iceShieldHits:2,iceShieldMaxHits:2}]){
      const subject={special:false,tier,roll:0,hp:100,maxHp:100,...mutation},before=JSON.stringify(subject);
      state.gameTime=17;artCommands.length=0;recordingOrb=true;
      drawBall({...subject,x:75,y:75});
      recordingOrb=false;const gameplayArt=JSON.stringify(artCommands);
      artCommands.length=0;state.gameTime=gameplayArtTime;
      const sprite=captureCutsceneGameplaySprite(actor=>{recordingOrb=true;try{drawBall(actor)}finally{recordingOrb=false}},subject,150,1,0,17);
      orbArtComparisons.push(!!sprite&&gameplayArt===JSON.stringify(artCommands)&&JSON.stringify(subject)===before&&state.gameTime===gameplayArtTime);
    }
  }
  // Compare the actual gameplay shell with the cinematic adapter side by side
  // in command space.  Only the five decorative dots may differ.
  const freezeActor={kind:'elephant',towerType:'base',sold:false,x:75,y:75,freezeWarmingRemaining:1};
  artCommands.length=0;recordingOrb=true;drawElephant(freezeActor);recordingOrb=false;
  const gameplayFreezeCommands=artCommands.slice();
  artCommands.length=0;recordingOrb=true;drawCutsceneTowerFreeze(freezeActor);recordingOrb=false;
  const cutsceneFreezeCommands=artCommands.slice();
  const shellIndex=gameplayFreezeCommands.findIndex(command=>command[0]==='roundRect'&&command[1]===-37);
  const adapterShellIndex=cutsceneFreezeCommands.findIndex(command=>command[0]==='roundRect');
  const freezeShellMatches=JSON.stringify(gameplayFreezeCommands.slice(shellIndex-7,shellIndex+3))===JSON.stringify(cutsceneFreezeCommands.slice(adapterShellIndex-7,adapterShellIndex+3));
  const cutsceneFreezeHasDots=cutsceneFreezeCommands.some(command=>command[0]==='arc');
  artCommands.length=0;recordingOrb=true;drawCutsceneTowerFreeze({...freezeActor,freezeWarmingRemaining:0,freezeFrostLife:0,freezeThawLife:0});recordingOrb=false;
  const thawedIceCommandCount=artCommands.length;
  const ghostGlassesComparisons=[];
  for(const pose of [{facing:1,angle:0,walking:false},{facing:-1,angle:0,walking:true},{facing:1,angle:.22,walking:true},{facing:1,angle:0,walking:false,attack:1,recoil:.5}]){
    const scout={kind:'elephant',towerType:'eyewear',x:75,y:75,...pose};
    artCommands.length=0;recordingOrb=true;drawElephant(scout);recordingOrb=false;
    const normalScout=JSON.stringify(artCommands);
    artCommands.length=0;recordingOrb=true;drawElephant({...scout,cutsceneOnly:true});recordingOrb=false;
    ghostGlassesComparisons.push(normalScout===JSON.stringify(artCommands)&&artCommands.filter(c=>c[0]==='ellipse'&&c[3]===5.2&&c[4]===4.8).length===2);
  }
  for(const [name,method] of Object.entries(savedArtMethods))ctx[name]=method;
`);
assert.equal(run('orbArtComparisons.length'),33);
assert.equal(run('freezeShellMatches'),true,'Shell silhouette, alpha, fill, outline and glow match gameplay.');
assert.equal(run('cutsceneFreezeHasDots'),false,'The adapter must not restore floating dots.');
assert.equal(run('thawedIceCommandCount'),0,'Thawed actors leave no ice artwork behind.');
assert.equal(run('ghostGlassesComparisons.every(Boolean)'),true,'The cutscene scout must match gameplay, with two round cyan lenses in idle, walking, turned, and action poses.');
assert.equal(run('orbArtComparisons.every(Boolean)'),true,'Every cutscene tier and mutation must issue the same artwork commands as gameplay and restore time/source state.');
run(`
  const baseRenderImages=[],baseRenderFilters=[];
  const baseOutput=new Proxy({}, {get(target,key){
    if(key==='drawImage')return(...args)=>baseRenderImages.push(args);
    if(key==='createLinearGradient'||key==='createRadialGradient')return()=>({addColorStop(){}});
    return()=>{};
  },set(target,key,value){if(key==='filter')baseRenderFilters.push(value);return true}});
  const previousPresentation=globalThis.CutscenePresentation;
  globalThis.CutscenePresentation={
    ...previousPresentation,
    viewport:()=>baseRect,
    rect:(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height}),
    paintedBounds:(sprite,x,y,scale)=>({left:x-35*scale,top:y-35*scale,width:70*scale,height:70*scale}),
    visibleBounds:()=>({radius:35})
  };
  document.querySelector('#iceOpeningScene').dataset={};
  const baseRuntime=iceOpeningCutsceneRuntime,baseRect={width:1100,height:680};
  baseRuntime.baseActors=IceBaseAction.createActors();
  const renderStages=[['base-orb-breach',3.4],['base-snowcap-freeze',3],['base-shield-defense',2],
    ['base-fire-break',.2],['base-fire-break',.5],['base-fire-break',1],['base-fire-break',1.2],['base-fire-break',2.5],['base-fire-break',3.2],['base-fire-break',3.6],
    ['base-fire-immunity',.7],['base-fire-immunity',1.3],['base-snowcap-defeat-one',.8],['base-snowcap-defeat-one',1.4],['base-snowcap-defeat-one',2.5],
    ['base-snowcap-defeat-two',.8],['base-snowcap-defeat-two',1.4],['base-snowcap-defeat-two',2.5],['base-ghost-rescue',0],['base-ghost-rescue',1.4],['base-ghost-rescue',3.4],
    ['base-heater-one',1.2],['base-heater-two',1.2],['base-heater-three',1.2],['base-heater-success',2],['fade',.5]];
  for(const [phase,time] of renderStages){baseRuntime.elapsed=time;baseRuntime.cinematicTime+=time;IceBaseAction.advance(baseRuntime.baseActors,phase,time);IceBaseCutsceneTestHooks.render(baseOutput,baseRect,phase,time)}
  const renderedSurvivor=baseRuntime.baseActors.find(a=>a.id==='base-snowcap-survivor');
  const prisonerWindow=CutscenePresentation.baseProps(baseRect).window;
  const survivorRemainsStored=renderedSurvivor.state==='captured'&&renderedSurvivor.x*baseRect.width>prisonerWindow.left&&renderedSurvivor.x*baseRect.width<prisonerWindow.right&&renderedSurvivor.y*baseRect.height>prisonerWindow.top&&renderedSurvivor.y*baseRect.height<prisonerWindow.bottom;
  const prismaticPrisoner=baseRuntime.baseActors.find(a=>a.id==='base-iceshield'),secondWindow=CutscenePresentation.baseProps(baseRect).cells[1].window;
  const bothPrisonersStored=survivorRemainsStored&&prismaticPrisoner.state==='captured'&&prismaticPrisoner.x*baseRect.width>secondWindow.left&&prismaticPrisoner.x*baseRect.width<secondWindow.right&&prismaticPrisoner.y*baseRect.height>secondWindow.top&&prismaticPrisoner.y*baseRect.height<secondWindow.bottom;
  const heaterChecks=[];
  for(const phase of ['base-heater-one','base-heater-two','base-heater-three','base-heater-success']){
    baseRenderImages.length=0;baseRenderFilters.length=0;
    IceBaseCutsceneTestHooks.heater(baseOutput,baseRect,phase,1.2);
    heaterChecks.push(baseRenderImages.length===1&&baseRenderImages[0][3]===126&&baseRenderImages[0][4]===126&&
      baseRenderFilters[0]===(phase==='base-heater-success'?'brightness(1)':'brightness(0.28)'));
  }
  const routeHooks=IceBaseCutsceneTestHooks,routeEnd=routeHooks.route(baseRect,0).completeAt;
  const carryRouteChecks=[],trayRouteChecks=[],fireScaleChecks=[],lockChecks=[];
  const sourceElephant=drawElephant,sourceOrb=drawBall;
  let capturedType=null;
  drawElephant=function(actor,...args){capturedType=actor.towerType;return sourceElephant(actor,...args)};
  drawBall=function(actor){capturedType=null;return sourceOrb(actor)};
  let routeImages=[],trayOutlines=[],cellLabels=[];
  const routeOutput=new Proxy({}, {get(target,key){
    if(key==='drawImage')return(...args)=>routeImages.push({type:capturedType,args});
    if(key==='strokeRect')return(...args)=>trayOutlines.push(args);
    if(key==='fillText')return(text)=>cellLabels.push(text);
    if(key==='createLinearGradient'||key==='createRadialGradient')return()=>({addColorStop(){}});
    return()=>{};
  },set:()=>true});
  const trayReference=JSON.stringify(routeHooks.tray(baseRect));
  for(const speed of [1,1.5,2]){
    for(let elapsed=0;elapsed<=routeEnd;elapsed+=.02*speed*.5){
      baseRuntime.cinematicTime=elapsed;
      const route=routeHooks.route(baseRect,elapsed);
      carryRouteChecks.push(JSON.stringify(routeHooks.tray(baseRect))===trayReference);
      carryRouteChecks.push(routeHooks.tray(baseRect).x-route.position.x>=49.999);
      if(route.syringeVisible){
        const actor={facing:1,angle:0,recoil:0,walking:route.walking,attack:route.injectionTravel?1:0};
        const carry=routeHooks.carry(baseRect,elapsed,actor),tip=FlameArtwork.trunkTip({...actor,x:75,y:75},elapsed);
        carryRouteChecks.push(Math.abs(carry.x-route.position.x-(tip.x-75)*.94-10*route.injectionTravel)<1e-8&&Math.abs(carry.y-route.position.y-(tip.y-75)*.94)<1e-8);
      }
    }
    const route=routeHooks.route(baseRect,0);
    for(const elapsed of [0,route.takeSyringeAt-.01,route.takeSyringeAt+.01,route.injectionStartAt+.2,route.transformationSwapAt-.01,route.transformationSwapAt+.01,routeEnd-.01]){
      baseRuntime.elapsed=elapsed;baseRuntime.cinematicTime=elapsed;
      routeImages=[];trayOutlines=[];
      routeHooks.render(routeOutput,baseRect,'base-serum-injection',elapsed);
      const tray=routeHooks.tray(baseRect);
      trayRouteChecks.push(trayOutlines.length===1&&JSON.stringify(trayOutlines[0])===JSON.stringify([tray.x,tray.y,tray.width,tray.height]));
      for(const image of routeImages.filter(image=>image.type==='flame'))fireScaleChecks.push(image.args[3]/image.args[0].width===routeHooks.testBodyScale);
    }
    for(const phase of ['base-fire-result','base-north-motion','base-orb-breach','base-snowcap-freeze','base-shield-defense','base-fire-break','base-fire-immunity','base-snowcap-defeat-one','base-snowcap-defeat-two']){
      routeImages=[];baseRuntime.elapsed=.5;baseRuntime.cinematicTime=.5;
      baseRuntime.baseActors=IceBaseAction.createActors();IceBaseAction.advance(baseRuntime.baseActors,phase,.5);
      routeHooks.render(routeOutput,baseRect,phase,.5);
      const fireImages=routeImages.filter(image=>image.type==='flame');
      fireScaleChecks.push(fireImages.length===1&&fireImages[0].args[3]/fireImages[0].args[0].width===routeHooks.testBodyScale);
    }
  }
  for(let index=0;index<3;index++)for(let oldTime=0;oldTime<=2;oldTime+=.05){
    const oldProgress=Math.max(0,Math.min(1,(oldTime-index*.25)/1.2));
    carryRouteChecks.push(Math.abs(routeHooks.freeze(oldTime/1.2,index)-oldProgress)<1e-10);
  }
  for(const elapsed of [0,1.3,2.1,2.6,2.82,2.84,3.4]){
    cellLabels=[];for(const index of [0,1])routeHooks.cell(routeOutput,baseRect,elapsed,'back',index);
    for(const index of [0,1])routeHooks.cell(routeOutput,baseRect,elapsed,'front',index);
    lockChecks.push(cellLabels.filter(label=>label==='ORB CONTAINMENT').length===2&&cellLabels.filter(label=>label==='LOCKED').length===(elapsed>=2.83?2:0));
  }
  drawElephant=sourceElephant;drawBall=sourceOrb;
  globalThis.CutscenePresentation=previousPresentation;
`);
assert.equal(run('survivorRemainsStored'),true,'The captured Snowcap remains in containment during all heater attempts.');
assert.equal(run('bothPrisonersStored'),true,'Both surviving actors must remain visibly stored in distinct cells during heater testing.');
assert.equal(run('heaterChecks.every(Boolean)'),true,'All four attempts use one compact native heater sprite at the same scale as adjacent elephants; only its light intensity changes.');
assert.equal(run('carryRouteChecks.every(Boolean)'),true,'The tray stays fixed, the syringe follows the native trunk, and only the freeze curve accelerates by 1.2×.');
assert.equal(run('trayRouteChecks.every(Boolean)'),true,'The only tray outline remains at its fixed workbench coordinates through pickup and injection.');
assert.equal(run('fireScaleChecks.every(Boolean)'),true,'The Fire Elephant must keep the pre-injection test body scale through all transformation and combat shots.');
assert.equal(run('lockChecks.every(Boolean)'),true,'Both cells must display LOCKED only after their physical bolts have finished engaging.');
run(`
  const frameScene=document.querySelector('#iceOpeningScene'),frameSpeech=document.querySelector('.ice-scientist-speech');
  frameScene.dataset={};frameSpeech.dataset={};
  frameScene.removeAttribute=name=>{if(name==='data-replaying')delete frameScene.dataset.replaying};
  const framePresentation=globalThis.CutscenePresentation;
  globalThis.CutscenePresentation={
    ...previousPresentation,
    viewport:()=>({left:0,top:0,width:1100,height:680}),
    localBounds:node=>node?.getBoundingClientRect?.(),
    rect:(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height}),
    paintedBounds:(sprite,x,y,scale)=>({left:x-35*scale,top:y-35*scale,width:70*scale,height:70*scale}),
    visibleBounds:()=>({radius:35}),place(){}
  };
  const visibleWrites=[];
  for(const id of ['#iceOpeningBackground','#iceOpeningCharacters','#iceOpeningInjection']){
    const node=document.querySelector(id);
    node.getContext=()=>new Proxy({}, {get:(target,key)=>{
      if(key==='drawImage'||key==='clearRect')return()=>visibleWrites.push(id+':'+key);
      return()=>{};
    },set:()=>true});
  }
  const replayRenderChecks=[];
  for(const speed of [1,1.5,2])for(let replay=0;replay<2;replay++){
    startIceMapOpeningCutscene({replay:true});setIceOpeningCutscenePlaybackSpeed(speed);
    for(let phase=0;phase<ICE_OPENING_SCENES.length;phase++){
      IceBaseCutsceneTestHooks.phase(phase);
      replayRenderChecks.push(iceOpeningCutsceneRuntime.renderReady===true&&iceOpeningCutsceneRuntime.lastRenderError===null&&frameScene.dataset.renderPending===undefined);
      setIceOpeningCutscenePaused(true);
      const heldTime=iceOpeningCutsceneRuntime.elapsed,heldWrites=visibleWrites.length;
      update(.05);
      replayRenderChecks.push(iceOpeningCutsceneRuntime.elapsed===heldTime&&visibleWrites.length===heldWrites);
      setIceOpeningCutscenePaused(false);update(.01);
      replayRenderChecks.push(iceOpeningCutsceneRuntime.renderReady===true&&iceOpeningCutsceneRuntime.lastRenderError===null);
    }
    finishIceOpeningCutscene();
  }
  // Reproduce a transient gameplay-sprite capture failure at a scene boundary.
  // No visible canvas is cleared or painted until all incoming artwork is ready.
  startIceMapOpeningCutscene({replay:true});
  const frameDrawBall=drawBall,frameConsole=console,expectedFrameErrors=[];
  let failCapture=true;
  console={...console,error:(...args)=>expectedFrameErrors.push(args)};
  drawBall=function(orb){if(failCapture){failCapture=false;throw new Error('transient sprite capture failure')}return frameDrawBall(orb)};
  visibleWrites.length=0;
  IceBaseCutsceneTestHooks.phase(ICE_OPENING_SCENES.findIndex(phase=>phase.id==='freeze-intro'));
  const failedFrameWasRetained=visibleWrites.length===0&&iceOpeningCutsceneRuntime.renderReady===false&&frameScene.dataset.renderPending==='true';
  const failedFrameTime=iceOpeningCutsceneRuntime.elapsed;
  setIceOpeningCutscenePaused(true);update(.2);
  const failedFramePauseHeld=visibleWrites.length===0&&iceOpeningCutsceneRuntime.elapsed===failedFrameTime;
  setIceOpeningCutscenePaused(false);update(.01);
  const failedFrameRecovered=iceOpeningCutsceneRuntime.renderReady===true&&iceOpeningCutsceneRuntime.lastRenderError===null&&frameScene.dataset.renderPending===undefined;
  drawBall=frameDrawBall;console=frameConsole;finishIceOpeningCutscene();
  globalThis.CutscenePresentation=framePresentation;
`);
assert.equal(run('replayRenderChecks.every(Boolean)'),true,'Every scene must draw a complete frame at 1×/1.5×/2× through Pause/Resume and repeated replays.');
assert.equal(run('failedFrameWasRetained'),true,'A sprite failure must not paint an empty rectangular fallback over the scene.');
assert.equal(run('failedFramePauseHeld'),true,'A pending transition remains frozen when paused.');
assert.equal(run('failedFrameRecovered'),true,'Resume retries the failed artwork and removes only the pending transition cover once ready.');
// Boot the map loader again against the saved run, including a Mini from a sold factory.
for(const balance of [10000,1e99]){
  run(`reset();state.status='playing';state.difficulty='normal';state.difficultyLocked=true;state.currency=${balance};
    if(${balance}===1e99){state.currency=0;executeDebugCommand('/money 1e99')}
    var savedFactory=createRobotElephant(300,350),soldMiniOwner=createRobotElephant(400,350);
    state.towers=[savedFactory,soldMiniOwner];
    for(let i=0;i<5;i++)createMiniRobot(i===0?soldMiniOwner:savedFactory);
    selectTower(soldMiniOwner);sellSelected();
    saveActiveMapRun();state.towers=[];state.miniRobots=[];state.currency=0;
    localStorage.removeItem('elephant-track-owner-map-launch-v1')`);
  vm.runInContext(fs.readFileSync('./map-system.js','utf8'),context);
  assert.equal(run('robotUI.count.textContent'),'Robot Factories Placed: 1/5');
  assert.equal(run('activeMiniRobotLabel.textContent'),'Active Mini Robots: 5/50');
  assert.equal(run('state.miniRobots.filter(mini=>mini.owner===state.towers[0]).length'),4);
  assert.equal(run('state.miniRobots[0].owner.sold'),true);
  assert.equal(run('state.currency'),balance===1e99?1e308:balance+run('sellRefundFor(soldMiniOwner)'));
}
run(`reset();tutorialData.completed=true;state.tutorialActive=false;state.difficulty='normal';state.difficultyLocked=true;
  state.currency=0;executeDebugCommand('/money 1e99');
  function dispatchTowerTestClick(element,event={}){
    let stopped=false;
    const listeners=(element.listeners||[]).filter(entry=>entry.type==='click').sort((a,b)=>Number(b.capture)-Number(a.capture));
    for(const {handler} of listeners){
      handler({pointerType:'touch',preventDefault(){},stopImmediatePropagation(){stopped=true},...event});
      if(stopped)break;
    }
  }
  function deployTowerTestCard(selector,type){
    const card=document.querySelector(selector),before=state.towers.length;
    if(card.disabled)throw new Error('Blocked shop card: '+selector+' '+card.title);
    dispatchTowerTestClick(card);
    if(state.placement!==type)throw new Error('No preview for '+type);
    for(let y=45;y<CONFIG.WORLD_HEIGHT-45;y+=45)for(let x=45;x<CONFIG.WORLD_WIDTH-45;x+=45){
      if(!placementAllowed({x,y}))continue;
      const rect=canvas.getBoundingClientRect();
      dispatchTowerTestClick(canvas,{clientX:rect.left+(x-state.cameraX)*rect.width/viewportWorldWidth(),clientY:rect.top+(y-state.cameraY)*rect.height/viewportWorldHeight()});
      if(state.towers.length!==before+1)throw new Error('Placement failed for '+type);
      return;
    }
    throw new Error('No valid tile for '+type);
  }
  for(const [selector,type,count] of [['#buyFlame','flame',15],['#buyEyewear','eyewear',7],['#buyFoodie','foodie',4],['#buyRobot','robot',5]]){
    for(let i=0;i<count;i++)deployTowerTestCard(selector,type);
  }
`);
assert.equal(run('extendedUI.totalUnitCount.textContent'),'Elephant Towers + Robot Factories: 31');
assert.equal(run('extendedUI.gasMaskCount.textContent'),'Fume Immune / Gas Mask Elephants: 0/5');
assert.equal(run('extendedUI.buyGasMask.disabled'),false);
run(`dispatchTowerTestClick(extendedUI.buyGasMask);dispatchTowerTestClick(canvas,{clientX:0,clientY:0});cancelPlacement()`);
assert.equal(run('extendedUI.totalUnitCount.textContent'),'Elephant Towers + Robot Factories: 31');
run(`deployTowerTestCard('#buyFoodie','foodie');for(let i=0;i<5;i++)deployTowerTestCard('#buyGasMask','gas')`);
assert.equal(run('extendedUI.totalUnitCount.textContent'),'Elephant Towers + Robot Factories: 37');
assert.equal(run('extendedUI.buyGasMask.title'),'Gas Mask Elephant limit reached: 5/5.');
assert.equal(run('extendedUI.buyGasMask.disabled && robotUI.buy.disabled'),true);
assert.equal(run('robotFactoryPlacementCheck().reason'),'Robot Factory limit reached: 5/5');
run(`selectTower(state.towers.find(t=>t.towerType==='gas'));sellSelected()`);
assert.equal(run('extendedUI.buyGasMask.disabled'),false);
assert.equal(run('robotUI.buy.disabled'),true);
run(`deployTowerTestCard('#buyGasMask','gas');saveActiveMapRun();state.towers=[]`);
vm.runInContext(fs.readFileSync('./map-system.js','utf8'),context);
assert.equal(run('extendedUI.totalUnitCount.textContent'),'Elephant Towers + Robot Factories: 37');
assert.equal(run('extendedUI.gasMaskCount.textContent'),'Fume Immune / Gas Mask Elephants: 5/5');
console.log('Game integration tests passed: gameplay systems, controls, persistence, and 33 gameplay/cutscene artwork comparisons.');
