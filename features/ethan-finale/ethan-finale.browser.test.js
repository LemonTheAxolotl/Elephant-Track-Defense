// Run with Playwright installed. CHROME_PATH can point to a system Chromium.
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require(process.env.ETD_PLAYWRIGHT||'playwright');
const url=pathToFileURL(path.join(__dirname,'..','..','index.html')).href;

async function openGame(browser,mapId='frozen_expanse'){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.on('pageerror',error=>console.error('Browser error:',error));
  await page.addInitScript(id=>{
    const key='elephant-track-profile-v1';
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
      version:1,selectedMapId:id,unlockedMapIds:['map_foundry_sector_07','frozen_expanse'],maps:{}
    }));
    localStorage.setItem('elephant-track-ice-opening-viewed-v1','viewed');
  },mapId);
  await page.goto(url);
  await page.waitForFunction(()=>typeof FlameArtwork!=='undefined'&&typeof EthanArtwork!=='undefined');
  return page;
}

async function stageWave50(page,difficulty){
  await page.evaluate(key=>{
    tutorialData.completed=true;
    state.tutorialActive=false;
    hideDifficultyChoice();
    state.difficulty=key;
    state.difficultyLocked=true;
    state.wave=CONFIG.TOTAL_WAVES;
    state.waveJobs=[{wave:state.wave,total:22,spawned:22,resolved:22,destroyed:22,rewarded:true,completionRewardIssued:true}];
    state.gameSpeed=1;
    state.balls=[];
    update(0);
  },difficulty);
}

async function skip(page){
  await page.locator('#finaleCutsceneMenuToggle').click();
  await page.locator('#skipFinaleCutscene').click();
}

async function bossStats(page){
  return page.evaluate(()=>{
    const boss=state.balls.find(orb=>orb.bossTypeId==='ethan_c');
    return {count:state.balls.filter(orb=>orb.bossTypeId==='ethan_c').length,hp:boss?.hp,maxHp:boss?.maxHp,x:boss?.x,phase:state.finale.phase};
  });
}

async function balance(page,difficulty,withFire,foundry){
  return page.evaluate(({difficulty,withFire,foundry})=>{
    // Prefer uncovered track so the placement heuristic does not cluster towers.
    const budget=14500;
    state.currency=budget;
    state.difficulty=difficulty;
    const types=['elephant','gas','eyewear','foodie','elephant','splash','frost','gas','elephant','foodie','eyewear','gas','elephant','splash','frost','foodie','elephant','gas','eyewear','robot'];
    if(withFire){types[3]='flame';types[16]='flame'}
    const samples=[],coverage=[];
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1],count=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/24);
      for(let j=0;j<count;j++){
        samples.push({x:a.x+(b.x-a.x)*j/count,y:a.y+(b.y-a.y)*j/count});
        coverage.push(0);
      }
    }
    let count=0;
    for(const type of types){
      if(!canPlaceReservedElephant(type))continue;
      const tower=createElephant(type,0,0);
      if(state.currency<tower.purchasePrice)continue;
      state.currency-=tower.purchasePrice;
      while(tower.level<maxLevel(tower)&&state.currency>=upgradeCost(tower)){
        state.currency-=upgradeCost(tower);tower.level++;applyLevelStats(tower);
      }
      let best=null,bestScore=-1;
      for(let y=44;y<CONFIG.WORLD_HEIGHT-44;y+=30)for(let x=44;x<CONFIG.WORLD_WIDTH-44;x+=30){
        const p={x,y},radius=tower.radius;
        if(!validPlacement(p))continue;
        let score=0;
        for(let i=0;i<samples.length;i++){
          const d=(x-samples[i].x)**2+(y-samples[i].y)**2;
          if(d<=radius**2)score+=1/(1+coverage[i]*.4);
        }
        if(score>bestScore){best=p;bestScore=score}
      }
      if(!best)throw Error('No legal placement');
      Object.assign(tower,best,{homeX:best.x,homeY:best.y});
      state.towers.push(tower);
      for(let i=0;i<samples.length;i++)if(Math.hypot(samples[i].x-best.x,samples[i].y-best.y)<=tower.radius)coverage[i]++;
      count++;
    }
    const spent=budget-state.currency;
    if(foundry){
      // Start at the reference boss index to omit Foundry’s lead-in encounters.
      state.finale.nextIndex=14;
      state.waveJobs=[createFinalEncounterJob(14)];
      state.balls=[];
      createFusedPrismaticBoss(14);
    }
    let elapsed=0,lowest=Infinity;
    while(state.status==='playing'&&elapsed<380){
      state.paused=false;
      update(1/30);
      const boss=state.balls.find(orb=>orb.isBoss);
      if(boss)lowest=Math.min(lowest,boss.hp);
      elapsed+=1/30;
    }
    return {difficulty,withFire,foundry,count,spent,result:state.status,health:state.currentHealth,elapsed:Math.round(elapsed),lowest:Math.round(lowest)};
  },{difficulty,withFire,foundry});
}

(async()=>{
  const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  try{
    if(!process.env.ETD_BALANCE_ONLY)await testPlayback(browser);
    if(process.env.ETD_PLAYBACK_ONLY)return;
    const results=[];
    for(const difficulty of ['normal','hard'])for(const withFire of [false,true]){
      const scenario=await openGame(browser);
      await stageWave50(scenario,difficulty);
      await skip(scenario);
      const result=await balance(scenario,difficulty,withFire,false);
      results.push(result);console.log(JSON.stringify(result));
      assert.equal(result.result,'won');
      assert.ok(result.health>0);
      const completed=await scenario.evaluate(()=>{
        const profile=JSON.parse(localStorage.getItem('elephant-track-profile-v1'));
        const progress=profile.maps.frozen_expanse;
        return {completed:progress.completed,activeRunKey:progress.activeRunKey,currency:state.currency,destroyed:state.stats.destroyed};
      });
      assert.equal(completed.completed,true);
      assert.equal(completed.activeRunKey,null);
      await scenario.locator('#replayFinale').click();
      assert.equal((await bossStats(scenario)).count,0);
      await skip(scenario);
      assert.equal((await bossStats(scenario)).count,0);
      assert.equal(await scenario.evaluate(()=>state.status),'won');
      assert.equal(await scenario.evaluate(()=>state.currency),completed.currency);
      assert.equal(await scenario.evaluate(()=>state.stats.destroyed),completed.destroyed);
      await scenario.close();
    }
    for(const difficulty of ['normal','hard']){
      const reference=await openGame(browser,'map_foundry_sector_07');
      await stageWave50(reference,difficulty);
      await skip(reference);
      const result=await balance(reference,difficulty,false,true);
      console.log(JSON.stringify(result));
      await reference.close();
    }
    assert.equal(results.length,4);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

async function testPlayback(browser){
    const page=await openGame(browser);
    await stageWave50(page,'normal');
    assert.equal((await bossStats(page)).phase,'cutscene');
    await page.locator('#pauseFinaleCutscene').click();
    const frozen=await page.evaluate(()=>state.finale.cutsceneTime);
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(()=>state.finale.cutsceneTime),frozen);
    await page.locator('#pauseFinaleCutscene').click();
    if(process.env.ETD_VISUAL_DIR){
      for(const [time,label] of [[6.35,'injection'],[13.5,'mutation'],[17.7,'breakout'],[24.5,'reveal']]){
        await page.waitForFunction(time=>state.finale.cutsceneTime>=time,time);
        await page.locator('#finaleScene').screenshot({path:path.join(process.env.ETD_VISUAL_DIR,`ethan-${label}.png`)});
      }
    }
    await page.waitForFunction(()=>state.finale.phase==='encounter',{},{timeout:40000});
    assert.equal((await bossStats(page)).maxHp,11000);
    await page.close();

    const resume=await openGame(browser);
    await stageWave50(resume,'hard');
    await resume.locator('#finaleCutsceneMenuToggle').click();
    await resume.locator('[data-finale-cutscene-speed="1.5"]').click();
    assert.equal(await resume.evaluate(()=>finaleCutscenePlaybackSpeed),1.5);
    await resume.locator('[data-finale-cutscene-speed="2"]').click();
    assert.equal(await resume.evaluate(()=>finaleCutscenePlaybackSpeed),2);
    await resume.setViewportSize({width:390,height:760});
    assert.ok(await resume.locator('#pauseFinaleCutscene').isVisible());
    assert.ok(await resume.locator('#skipFinaleCutscene').isVisible());
    await resume.evaluate(()=>{updateFinaleCutscene(2);saveActiveMapRun()});
    await resume.reload();
    await resume.waitForFunction(()=>typeof EthanFinale!=='undefined'&&state.finale.kind==='ethan');
    assert.equal((await bossStats(resume)).phase,'cutscene');
    assert.ok(await resume.evaluate(()=>state.finale.cutsceneTime>=4));
    await skip(resume);
    assert.equal((await bossStats(resume)).maxHp,11330);
    const checks=await resume.evaluate(()=>{
      state.paused=true;state.manualPaused=true;
      const boss=state.balls[0];
      const flame=createElephant('flame',200,200);
      state.towers.push(flame);
      const before=boss.hp;
      fire(flame,boss);
      flame.cooldown=2;
      state.paused=false;
      update(1);
      const fireDamage=before-boss.hp;
      boss.hp=boss.maxHp/2;
      state.paused=false;
      update(.1);
      const windupSpeed=orbMovementSpeed(boss);
      const braceAt=boss.x;
      update(.72);
      const burstSpeed=orbMovementSpeed(boss);
      const braceHeld=boss.x===braceAt;
      state.paused=true;
      saveActiveMapRun();
      return {fireDamage,windupSpeed,burstSpeed,braceHeld,hp:boss.hp,rampageElapsed:boss.rampageElapsed};
    });
    assert.ok(Math.abs(checks.fireDamage-5.67*1.05)<1e-8);
    assert.equal(checks.windupSpeed,0);
    assert.ok(checks.burstSpeed>0&&checks.braceHeld);
    await resume.reload();
    await resume.waitForFunction(()=>typeof EthanFinale!=='undefined'&&state.finale.kind==='ethan');
    assert.equal((await bossStats(resume)).count,1);
    assert.equal((await bossStats(resume)).hp,checks.hp);
    assert.equal(await resume.evaluate(()=>state.balls[0].rampageElapsed),checks.rampageElapsed);
    await resume.evaluate(()=>{
      state.paused=false;const boss=state.balls[0];
      boss.seg=path.length-1;update(.01);
    });
    assert.equal(await resume.evaluate(()=>state.status),'lost');
    await resume.close();
    console.log('Passed Ethan 1x playback, pause, faster controls, skip, refresh and defeat checks.');
}
