(function(root){
  'use strict';
  const rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
  const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function ease(value){const t=clamp(value,0,1);return t*t*(3-2*t)}
  function viewport(scene){return rect(0,0,scene.clientWidth||scene.offsetWidth||1100,scene.clientHeight||650)}
  function localBounds(node,container){
    const b=node?.getBoundingClientRect?.(),c=container?.getBoundingClientRect?.();
    if(!b?.width||!c?.width)return null;
    const sx=(container.offsetWidth||c.width)/c.width,sy=(container.offsetHeight||c.height)/c.height;
    return rect((b.left-c.left)*sx-(container.clientLeft||0),(b.top-c.top)*sy-(container.clientTop||0),b.width*sx,b.height*sy);
  }
  function visibleBounds(sprite){
    if(sprite.visibleBounds)return sprite.visibleBounds;
    const {width:w,height:h}=sprite,data=sprite.getContext('2d').getImageData(0,0,w,h).data;
    let l=w,t=h,r=0,b=0,radius=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>12){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);radius=Math.max(radius,Math.hypot(x-w/2,y-h/2))}
    return sprite.visibleBounds={...rect(l,t,Math.max(1,r-l),Math.max(1,b-t)),radius};
  }
  function paintedBounds(sprite,x,y,scale=1){const b=visibleBounds(sprite);return rect(x+(b.left-sprite.width/2)*scale,y+(b.top-sprite.height/2)*scale,b.width*scale,b.height*scale)}
  function outdoorLayout(v){
    const raise=Math.min(64,v.height*.1);
    const scientist={x:v.width*.83,y:v.height*.36-raise},elephant={x:v.width*.29,y:v.height*.70-raise};
    const nearOrb={x:v.width*.56,y:v.height*.60-raise},farOrb={x:v.width*.74,y:v.height*.65-raise};
    // Use one framing envelope across shots so changing effects cannot shift the camera.
    const bounds=rect(elephant.x-64,scientist.y-192,scientist.x+192-(elephant.x-64),elephant.y+64-(scientist.y-192));
    return{scientist,elephant,nearOrb,farOrb,bounds};
  }
  function baseProps(v){
    const narrow=v.width<600,left=narrow?(v.width-268)/2:v.width*.45-60,bottom=narrow?Math.min(v.height*.56,v.height-210):v.height*.70;
    const cells=[0,1].map(i=>{const cell=rect(left+i*148,bottom-146,120,146);return{cell,window:rect(cell.left+16,cell.top+34,88,84)}});
    const {cell,window}=cells[0];
    const heater={x:narrow?v.width*.70:cells[1].cell.right+124,y:narrow?bottom+100:bottom+36,scale:.84};
    const work={x:heater.x-69,y:heater.y+2};
    const x=Math.min(v.width*.25-44,cell.left-12),y=Math.min(cell.top-18,work.y-62),right=Math.max(cells[1].cell.right+20,heater.x+48),bottomEdge=Math.max(v.height*.78+45,heater.y+48);
    const bounds=rect(x,y,right-x,bottomEdge-y);
    const cx=Math.min(x,v.width*.20-48),cy=Math.min(y,v.height*.61-50);
    const captureBounds=rect(cx,cy,Math.max(right,v.width*.91+50)-cx,Math.max(bottomEdge,v.height*.67+50)-cy);
    return{cell,window,cells,heater,work,bounds,captureBounds};
  }
  function frameGroup(scene,bounds){
    const v=viewport(scene),margin=20,scale=Math.min(1,(v.width-margin*2)/bounds.width,(v.height-margin*2)/bounds.height);
    const tx=clamp(0,margin-bounds.left*scale,v.width-margin-bounds.right*scale),ty=clamp(0,margin-bounds.top*scale,v.height-margin-bounds.bottom*scale);
    const layer=cameraLayer(scene,null);layer.style.transformOrigin='0 0';layer.style.transform=`translate(${tx}px,${ty}px) scale(${scale})`;
    return{scale,tx,ty};
  }
  function fit(out,sprite,x,y,diameter){
    if(!sprite)return;
    const b=visibleBounds(sprite),scale=diameter/Math.max(b.width,b.height);
    out.drawImage(sprite,x-(b.left+b.width/2)*scale,y-(b.top+b.height/2)*scale,sprite.width*scale,sprite.height*scale);
  }
  function cameraLayer(scene,speech){
    const isBackdrop=child=>child.matches?.('.ice-base-exterior,.ice-lab-wall,.ice-lab-light,.ice-lab-frost,.ice-outdoor-test,.ice-opening-background');
    let layer=scene.querySelector?.(':scope > .cutscene-camera');
    if(!layer){layer=document.createElement('div');layer.className='cutscene-camera';
      for(const child of [...scene.children])if(child!==speech&&!isBackdrop(child)&&!child.matches('.cutscene-pause-button,.cutscene-menu,.finale-kicker,h2,.finale-caption,.ice-scientist-speech,.finale-speech'))layer.appendChild(child);
      scene.prepend(layer);
    }
    // Rehome backgrounds from reused camera wrappers so reframing cannot expose empty edges.
    for(const child of [...(layer.children||[])])if(isBackdrop(child))scene.appendChild(child);
    return layer;
  }
  function place(scene,speech,actor,controls,lineKey){
    if(!actor?.bounds)throw new Error(`Missing cutscene actor for ${lineKey}`);
    const v=viewport(scene),margin=14,gap=24,layer=cameraLayer(scene,speech);
    // Measure in the untransformed camera's local coordinates on every frame.
    speech.style.width=`${Math.min(320,v.width-margin*2)}px`;
    const w=speech.offsetWidth,h=speech.offsetHeight;
    const zones=controls.filter(node=>node?.getAttribute?.('aria-hidden')!=='true').map(node=>localBounds(node,scene)).filter(Boolean).map(b=>rect(b.left-10,b.top-10,b.width+20,b.height+20));
    // Reserve the open menu's footprint even before its width transition runs.
    const menu=controls.find(node=>node?.classList?.contains('cutscene-menu'));
    const menuBounds=localBounds(menu,scene);
    if(menuBounds&&menu.classList.contains('open'))zones.push(rect(v.width-140,Math.max(0,menuBounds.top-10),140,198));
    const s=actor.bounds,cx=s.left+s.width/2;
    const make=(side,scale=1,tx=0,ty=0)=>{
      const a=rect(s.left*scale+tx,s.top*scale+ty,s.width*scale,s.height*scale),center=a.left+a.width/2;
      const left=clamp(center-w/2,margin,v.width-margin-w),top=side==='above'?a.top-gap-h:a.bottom+gap;
      const box=rect(left,top,w,h),tail=rect(center-10,side==='above'?box.bottom:box.top-12,20,12);
      const action=(actor.actionBounds||[]).map(b=>rect(b.left*scale+tx,b.top*scale+ty,b.width*scale,b.height*scale));
      const group=actor.frameBounds,g=group?rect(group.left*scale+tx,group.top*scale+ty,group.width*scale,group.height*scale):a;
      const safe=box.left>=margin&&box.right<=v.width-margin&&box.top>=margin&&box.bottom<=v.height-margin&&a.top>=margin&&a.bottom<=v.height-margin&&a.left>=margin&&a.right<=v.width-margin&&g.left>=margin&&g.right<=v.width-margin&&g.top>=margin&&g.bottom<=v.height-20&&!zones.concat(action).some(z=>overlap(box,z)||overlap(tail,z));
      return{side,left,top,center,safe,scale,tx,ty};
    };
    const previous=speech._cutscenePlacement;
    // Hold the chosen side throughout a line to keep the bubble from jumping.
    let options=[make('above'),make('below')],chosen;
    if(previous?.key===lineKey){const held=make(previous.side,previous.scale,previous.tx,previous.ty);if(held.safe)chosen=held}
    chosen=chosen||options.find(p=>p.safe);
    if(!chosen){
      const group=actor.frameBounds||s;
      const maxScale=Math.min(1,(v.height-h-gap-margin*2)/s.height,(v.width-margin*2)/s.width,(v.width-margin*2)/group.width,(v.height-margin-20)/group.height);
      for(let step=0;step<20&&!chosen;step++){
        const scale=maxScale*(1-step*.05),halfWidth=Math.max(s.width*scale,w)/2;
        const minTx=margin-group.left*scale,maxTx=v.width-margin-group.right*scale;
        const centers=[cx*scale+clamp(0,minTx,maxTx),clamp(cx*scale,margin+halfWidth,v.width-margin-halfWidth),v.width/2,...zones.flatMap(z=>[z.left-w/2,z.right+w/2])];
        const safeShots=[];
        for(const side of ['above','below'])for(const center of centers){
          const natural=side==='above'?s.top*scale-h-gap:s.bottom*scale+gap;
          const yAtGroupTop=margin-group.top*scale,yAtGroupBottom=v.height-20-group.bottom*scale;
          const tops=[clamp(natural,margin,v.height-h-margin),margin,v.height-h-margin,...[yAtGroupTop,yAtGroupBottom].map(ty=>side==='above'?s.top*scale+ty-gap-h:s.bottom*scale+ty+gap),...zones.flatMap(z=>[z.bottom,z.top-h])];
          for(const top of tops){
            const ty=(side==='above'?top+h+gap:top-gap-s.height*scale)-s.top*scale;
            const shot=make(side,scale,center-cx*scale,ty);
            if(shot.safe)safeShots.push(shot);
          }
        }
        safeShots.sort((a,b)=>(a.side==='below')-(b.side==='below')||Math.abs(a.ty)+Math.abs(a.tx)-Math.abs(b.ty)-Math.abs(b.tx));
        chosen=safeShots[0];
      }
      if(!chosen)throw new Error(`No safe cutscene framing for actor ${actor.id}`);
    }
    layer.style.transformOrigin='0 0';layer.style.transform=`translate(${chosen.tx}px,${chosen.ty}px) scale(${chosen.scale})`;
    speech.style.left=`${chosen.left}px`;speech.style.top=`${chosen.top}px`;
    speech.style.setProperty('--speech-tail-x',`${clamp(chosen.center-chosen.left,18,w-18)}px`);
    speech.dataset.speechPlacement=chosen.side;speech.dataset.speakerId=actor.id;
    speech._cutscenePlacement={key:lineKey,side:chosen.side,scale:chosen.scale,tx:chosen.tx,ty:chosen.ty};
    return chosen;
  }
  function landscape(out,w,h,time){
    const sky=out.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#365c79');sky.addColorStop(.48,'#d1ebf3');sky.addColorStop(1,'#84afc6');
    out.fillStyle=sky;out.fillRect(0,0,w,h);
    function shape(pts,color){
      out.fillStyle=color;out.beginPath();for(const [x,y] of pts)out.lineTo(x*w,y*h);out.closePath();out.fill();
    }
    for(let layer=0;layer<2;layer++){
      for(let i=-1;i<7;i++){
        const x=i*.22+layer*.115,y=.12+layer*.145+.11*Math.sin(i*17+layer*4),base=.58+layer*.05;
        shape([[x-.29,base],[x-.07,y+.113],[x,y],[x+.055,y+.09],[x+.11,y+.14],[x+.32,base]],layer?'#759db4':'#aac9d9');
        shape([[x,y],[x+.055,y+.09],[x+.11,y+.14],[x+.32,base],[x+.05,base],[x-.026,y+.15]],layer?'#507893':'#8aafc6');
        shape([[x-.114,y+.18],[x,y],[x+.053,y+.085],[x+.098,y+.13],[x+.045,y+.105],[x+.028,y+.14],[x,y+.06],[x-.03,y+.135],[x-.039,y+.095]],'#e1f5fc');
      }
    }
    for(let i=0;i<3;i++){
      out.fillStyle=['#afccda','#e4f5fb','#c3dfe9'][i];out.beginPath();out.moveTo(0,h);
      for(let n=0;n<=80;n++)out.lineTo(n*w/80,h*(.41+i*.075+.041*Math.cos(n*.12+i*2)+.009*Math.sin(n*.29)));
      out.lineTo(w,h);out.fill();
    }
    for(let i=0;i<32;i++){
      out.fillStyle=i%2?'#93bdce67':'#ffffff80';out.fillRect((i*191)%w,h*(.62+.34*((i*47)%31)/31),w*(.025+i%7*.009),1+i%3);
    }
    for(let i=0;i<75;i++){const r=1+i%3*.6;out.fillStyle='#faffffb0';out.fillRect((i*137.32+i*i*13+time*9*r)%w,(i*83.7+i*i*5+time*14*r)%h,r,r)}
  }
  root.CutscenePresentation={landscape,ease,rect,viewport,localBounds,visibleBounds,paintedBounds,outdoorLayout,baseProps,frameGroup,fit,place};
})(globalThis);
