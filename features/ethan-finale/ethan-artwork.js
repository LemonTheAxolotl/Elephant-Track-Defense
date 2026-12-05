// Ethan's face is painted in the same local coordinates in every appearance.
(function(root){
  'use strict';
  const clamp=value=>Math.max(0,Math.min(1,value));
  const between=(time,start,end)=>clamp((time-start)/(end-start));
  const ease=value=>value*value*(3-2*value);
  const lerp=(a,b,t)=>a+(b-a)*t;
  const outline=[[-48,-26],[-31,-43],[6,-51],[38,-41],[53,-15],[56,14],[44,35],[17,48],[-17,47],[-45,33],[-56,9],[-55,-11]];
  const mouth=[[-39,-20],[-22,-31],[9,-33],[29,-28],[38,-17],[42,6],[35,25],[15,34],[-15,34],[-34,24],[-43,8],[-43,-11]];
  function polygon(out,points,fill,stroke,width=2){
    out.beginPath();
    points.forEach(([x,y],i)=>i?out.lineTo(x,y):out.moveTo(x,y));
    out.closePath();
    if(fill){out.fillStyle=fill;out.fill()}
    if(stroke){out.strokeStyle=stroke;out.lineWidth=width;out.stroke()}
  }
  function gradient(out,y1,y2,colors){
    const fill=out.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
    return fill;
  }
  function identity(out,x,y,r,alpha=1){
    out.save();out.globalAlpha*=alpha;
    out.fillStyle='#d1ae68';out.beginPath();out.arc(x,y,r,0,Math.PI*2);out.fill();
    out.fillStyle='#ffe3a0';out.fillRect(x-r*.4,y-r*.5,r*.55,r*.45);
    out.restore();
  }
  function paint(out,x,y,{scale=1,jaw=0,growth=1,time=0}={}){
    out.save();out.translate(x,y);out.scale(scale,scale);out.lineJoin='round';
    const flex=jaw*9,form=outline.map(([a,b],i)=>{
      const angle=(i/outline.length)*Math.PI*2-2.58;
      return [lerp(Math.cos(angle)*22,a,growth),lerp(Math.sin(angle)*22,b+(b>20?flex:b<-20?-flex*.25:0),growth)];
    });
    out.fillStyle='#091e2984';out.beginPath();out.ellipse(0,37+flex,49*growth,12*growth,0,0,7);out.fill();
    polygon(out,form,gradient(out,-51,54,['#d6f9ff','#7eb9d1','#385e7c']),'#214360',3);
    if(growth>.12){
      out.save();out.globalAlpha=between(growth,.12,.82);out.scale(lerp(.4,1,growth),lerp(.46,1,growth));
      const hollow=mouth.map(([a,b])=>[a,b+(b>18?flex*.6:0)]);
      polygon(out,hollow,gradient(out,-30,35,['#08131e','#101e2c','#06131c']),'#366480',1.5);
      polygon(out,[[-26,-18],[22,-22],[30,-9],[25,19],[-21,23],[-28,15]],'#192e3b');
      identity(out,-5,4,3.6,.62+Math.sin(time*2)*.08);
      polygon(out,[[-48,-24],[-31,-42],[6,-48],[35,-38],[46,-25],[25,-30],[7,-29],[-15,-26],[-37,-18]],'#e5f8ff');
      polygon(out,[[-42,-24],[-20,-34],[7,-39],[33,-35],[23,-32],[-23,-28]],'#f8ffff');
      for(const [a,b,w,h] of [[-38,-21,8,14],[-24,-26,9,19],[-5,-30,10,23],[13,-31,8,13],[28,-28,10,19]]){
        polygon(out,[[a-w/2,b],[a+w/2,b-2],[a-2,b+h]],gradient(out,b,b+h,['#e6fcff','#6ec2e2']));
      }
      polygon(out,[[-44,24],[-30,31+flex],[-13,36+flex],[18,35+flex],[44,26+flex],[41,35+flex],[16,46+flex],[-16,44+flex],[-38,35+flex]],'#4c7b99');
      polygon(out,[[-30,39+flex],[-11,42+flex],[16,42+flex],[42,32+flex],[37,39+flex],[15,47+flex],[-12,46+flex]],'#c5ebf8');
      out.restore();
    }
    out.restore();
  }
  function sample(out,x,y,r){
    out.fillStyle=gradient(out,y-r,y+r,['#749aaa','#394e65','#162132']);
    out.beginPath();out.arc(x,y,r,0,Math.PI*2);out.fill();
    out.strokeStyle='#a9c4ce';out.lineWidth=1.5;out.stroke();
    identity(out,x-5,y+4,r*.17);
  }
  function lab(out,time,scientistArt,shieldArt){
    const pick=between(time,2.8,3.8),walk=ease(between(time,3.8,5.3)),dose=ease(between(time,5.65,7.35)),withdraw=ease(between(time,7.35,8.15));
    const spreading=ease(between(time,10.1,15.1)),brace=ease(between(time,15.05,15.85)),breakTime=16.15,exitTime=20.75;
    const run=between(time,breakTime,exitTime),door=ease(between(time,18.55,19.45));
    const sx=246+121*walk-74*ease(between(time,10.55,12.5)),sy=260;
    const cx=492,cy=304,subjectX=cx+456*ease(run),subjectY=cy+15*Math.sin(run*Math.PI);
    out.fillStyle=gradient(out,348,500,['#365461','#121e27']);out.fillRect(0,348,900,152);
    out.strokeStyle='#6f9ca740';out.lineWidth=2;for(let i=0;i<6;i++)out.strokeRect(-60+i*177,367,i*14+82,110);
    out.fillStyle='#102d3b';out.fillRect(752,151,108,222);
    out.fillStyle='#060f19';out.fillRect(762,160,90,206);
    polygon(out,[[759,167],[844-82*door,160+30*door],[844-82*door,359-14*door],[759,368]],'#345566','#638d9b',3);
    if(door<.3){out.fillStyle='#d38255';out.fillRect(824,255,8,14)}
    out.fillStyle='#49646e';out.fillRect(111,330,200,14);
    out.fillStyle='#243944';out.fillRect(119,344,14,64);out.fillRect(286,344,14,64);
    out.fillStyle='#1a303c';out.fillRect(144,302,68,23);
    out.strokeStyle='#668692';out.strokeRect(149,309,55,9);
    out.fillStyle='#44c6ef';out.fillRect(232,290,13,26);out.fillStyle='#defbff';out.fillRect(230,285,17,5);
    out.fillStyle='#bdeef6';out.font='700 11px Inter,sans-serif';out.fillText('ICE SHIELD SERUM',112,289);
    if(scientistArt)out.drawImage(scientistArt,sx-72,sy-72,144,144);
    out.fillStyle='#223a4d';out.fillRect(419,195,146,185);
    out.fillStyle='#2b4d5a';out.fillRect(413,373,159,21);
    if(time<breakTime){
      out.fillStyle='#0d2636';out.fillRect(427,205,130,161);
      out.fillStyle='#72b9d31f';out.fillRect(432,208,120,151);
    }else{
      polygon(out,[[426,205],[550,205],[544,251],[554,269],[540,298],[555,329],[551,370],[430,366],[444,325],[433,286],[441,274]],'#111c2b','#6b929f');
      polygon(out,[[428,216],[456,208],[442,249],[448,268],[430,293]],'#8dc4d447','#a5d2df',1.5);
      polygon(out,[[476,370],[499,342],[515,365],[544,351],[553,372]],'#9ccadc5c','#a5d2df',1.5);
    }
    if(time<10.1){
      sample(out,cx,cy,23);
      if(time>=7.35&&shieldArt){out.save();out.globalAlpha=between(time,7.35,8.05);out.drawImage(shieldArt,cx-79,cy-79,158,158);out.restore();identity(out,cx-5,cy+4,3.6,.82)}
    }else{
      if(spreading<.4){out.save();out.globalAlpha=1-spreading/.4;sample(out,cx,cy,23);if(shieldArt)out.drawImage(shieldArt,cx-79,cy-79,158,158);out.restore()}
      out.save();out.globalAlpha=between(spreading,0,.4);
      paint(out,subjectX,subjectY,{scale:lerp(1,1.46,spreading),growth:spreading,jaw:brace*(1-between(time,16.8,18.5)),time});
      out.restore();
    }
    if(time<breakTime){
      out.strokeStyle='#81b8c8';out.lineWidth=4;out.strokeRect(427,204,130,163);
      polygon(out,[[430,210],[450,208],[433,270]],'#d5faff38');
      cracks(out,between(time,12,breakTime));
    }else shards(out,cx,cy,time-breakTime);
    // Paint the needle in front of the glass so it stays visible during the dose.
    if(time<3.8){
      syringe(out,lerp(176,sx+39,pick),lerp(311,sy+19,pick),0);
    }else{
      const approach=ease(between(time,5.3,5.7))*(1-withdraw);
      const setDown=ease(between(time,11.45,12.45));
      const needleX=lerp(sx+39,cx-56+dose*12,approach);
      const needleY=lerp(sy+19,cy-2,approach);
      syringe(out,lerp(needleX,273,setDown),lerp(needleY,326,setDown),dose);
    }
    const trolley=ease(between(time,17.5,18.45));
    out.save();out.translate(629+42*trolley,347+15*trolley);out.rotate(trolley*.87);
    out.fillStyle='#647f87';out.fillRect(-33,-20,66,8);out.fillRect(-28,-12,7,42);out.fillRect(22,-12,7,42);
    out.fillStyle='#030d15';out.fillRect(-29,26,10,10);out.fillRect(20,26,10,10);
    out.fillStyle='#9ad4dd';out.fillRect(-23,-38,13,18);out.fillStyle='#86acb9';out.fillRect(9,-33,18,13);out.restore();
    if(time>=18.6)shards(out,781,286,time-18.6);
    if(time>19.45){
      out.save();out.beginPath();out.rect(852,146,50,227);out.clip();
      out.fillStyle='#07151b';out.fillRect(852,146,50,227);out.restore();
    }
    return {x:sx,y:sy-37};
  }
  function syringe(out,x,y,spent){
    out.save();out.translate(x,y);
    const plunger=spent*11;
    out.fillStyle='#c7ebf1';out.fillRect(-19+plunger,-1,14-plunger,2);out.fillRect(-20+plunger,-5,2,10);
    out.fillRect(-6,-6,22,12);out.fillStyle='#36bce8';out.fillRect(15-20*(1-spent),-4,20*(1-spent),8);
    out.fillStyle='#e8fbff';out.fillRect(16,-1,16,2);out.restore();
  }
  function cracks(out,amount){
    if(!amount)return;
    out.save();out.strokeStyle='#c6f6ff';out.lineWidth=1.7;out.globalAlpha=amount;
    for(const [x,y,dx,dy] of [[429,248,53,38],[556,217,-54,60],[555,353,-60,-27],[428,366,34,-48]]){
      out.beginPath();out.moveTo(x,y);out.lineTo(x+dx*.4*amount,y+dy*.2*amount);
      out.lineTo(x+dx*.58*amount,y+dy*.7*amount);out.lineTo(x+dx*amount,y+dy*amount);out.stroke();
    }
    out.restore();
  }
  function shards(out,x,y,time){
    if(time>1.35)return;
    for(let i=0;i<17;i++){
      const angle=i*2.399,dx=Math.cos(angle)*(58+4*i),dy=Math.sin(angle)*(49+3*i);
      const fall=y+dy*(.36+time)+time*time*35;
      out.save();out.globalAlpha=1-time/1.35;out.translate(x+dx*(.36+time),Math.min(470,fall));out.rotate(angle+4*time);
      polygon(out,[[-5,-4],[7,-8],[4,5],[-3,8]],i%2?'#94cbdc':'#dffaff');out.restore();
    }
  }
  function track(out,time,path,spawn){
    out.fillStyle=gradient(out,0,500,['#9db9c9','#c7deea','#779aaa']);out.fillRect(0,0,900,500);
    out.save();out.translate(302,237);out.scale(1.48,1.48);out.translate(-spawn.x,-spawn.y);
    polygon(out,[[125,61],[154,23],[188,41],[213,67],[232,74],[121,78]],'#d9edf3','#92b2be',2);
    polygon(out,[[317,114],[346,75],[388,87],[405,122]],'#a6c4d1','#7d9faf',2);
    polygon(out,[[317,114],[346,75],[388,87],[366,92],[352,87],[332,108]],'#e0edf3');
    out.lineCap='round';out.lineJoin='round';
    for(const [color,width] of [['#071015',78],['#475b65',64],['#26343b',46]]){
      out.beginPath();out.moveTo(path[0].x,path[0].y);path.slice(1).forEach(p=>out.lineTo(p.x,p.y));
      out.strokeStyle=color;out.lineWidth=width;out.stroke();
    }
    const entrance=path[0];
    polygon(out,[[entrance.x-69,entrance.y+42],[entrance.x-58,entrance.y-49],[entrance.x+5,entrance.y-81],[entrance.x+54,entrance.y-50],[entrance.x+60,entrance.y+42]],'#719db5','#395b70',3);
    polygon(out,[[entrance.x-59,entrance.y-48],[entrance.x+5,entrance.y-81],[entrance.x+54,entrance.y-50],[entrance.x+37,entrance.y-45],[entrance.x+5,entrance.y-65],[entrance.x-24,entrance.y-50]],'#cde5ef');
    polygon(out,[[entrance.x+54,entrance.y-50],[entrance.x+60,entrance.y+42],[entrance.x+41,entrance.y+32],[entrance.x+36,entrance.y-24]],'#496f86');
    polygon(out,[[entrance.x-34,entrance.y+31],[entrance.x-27,entrance.y-25],[entrance.x+5,entrance.y-45],[entrance.x+36,entrance.y-24],[entrance.x+41,entrance.y+32]],'#0c1a27');
    const arrival=ease(between(time,21.6,23.45));
    paint(out,lerp(entrance.x,spawn.x,arrival),spawn.y,{scale:1.07,jaw:.19+Math.sin(time*3)*.08,time});
    out.restore();
    out.fillStyle='#effaffab';for(let i=0;i<45;i++)out.fillRect((i*137+time*11)%900,(i*83+time*(12+i%3))%500,2,2);
  }
  root.EthanArtwork={paint,lab,track,between};
})(globalThis);
