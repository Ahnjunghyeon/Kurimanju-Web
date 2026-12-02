import {glassBase,glassLevels,glassRim} from '../../pour-flight.mjs';

export const fps = 24;
export const size = 627;
export const clips = {
  idle: { frames: 72, loop: true },
  food: { frames: 48, loop: false, events: { grip: 16 } },
  sip: { frames: 72, loop: false, events: { grip: 11, lipContact: 28, drinkEnd: 37 } },
  refuse: { frames: 92, loop: false, events: { arrive: 32, lower: 52, setDown: 69, release: 73 } },
  foodReturn: { frames: 24, loop: false, events: { release: 16 } },
  sipReturn: { frames: 44, loop: false, events: { release: 16 } },
};

const ink = '#382016';
const points = (x,y) => ({x,y});
const mix = (a,b,t) => a+(b-a)*t;
const limit = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
const ease = (a,b,f) => {
  const t=limit((f-a)/(b-a),0,1);
  return t*t*(3-2*t);
};
const blend = (a,b,t) => points(mix(a.x,b.x,t),mix(a.y,b.y,t));
const rotate = (x,y,a) => points(x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a));

function line(c,path,fill,stroke,width=5) {
  const p=typeof path==='string'?new Path2D(path):path;
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){
    c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(p);
  }
}

function oval(c,x,y,w,h,color,stroke,width=3) {
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,2*Math.PI);
  if(color){c.fillStyle=color;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}

function gradient(c,x,y,w,h,colors) {
  const g=c.createLinearGradient(x,y,w,h);
  for(const [stop,color] of colors)g.addColorStop(stop,color);
  return g;
}

const plateOnTable=points(313,446), plateHeld=points(313,409);
export const glassOnTable=points(196,452);
export function glassOnCounter(position,scale=1){
  return {...position,y:position.y-51*(scale-1)};
}
const glassLow=points(213,428);
const handsAtSides=[points(181,421),points(439,421)];
const mouth=points(312,303);
const rimOffset=points(38,-51);

function foodHands(plate,start,amount) {
  return [
    blend(start[0],points(plate.x-89,plate.y+5),amount),
    blend(start[1],points(plate.x+86,plate.y+5),amount)
  ];
}

function glassGrip(glass) {
  const local=rotate(-36*glass.scale,9*glass.scale,glass.angle);
  return points(glass.x+local.x,glass.y+local.y);
}

export function sample(clip,frame,serving={}) {
  const spec=clips[clip];
  if(!spec)throw new RangeError('Unknown animation');
  const scale=serving.scale??1;
  const atRest=glassOnCounter(glassOnTable,scale);
  const atChest={x:glassLow.x,y:glassLow.y-12*(scale-1)};
  const f=spec.loop ? ((Math.trunc(frame)%spec.frames)+spec.frames)%spec.frames :
    limit(Math.trunc(frame),0,spec.frames-1);
  const liquid=limit(serving.liquid??.74,0,1);
  const foam=limit(serving.foam??.14,0,1-liquid);
  const result={clip,frame:f,hands:handsAtSides,blink:0,look:0,nod:0,cheer:0,plate:null,glass:null};
  if(clip==='idle'){
    result.nod=1.55*(1-Math.cos(f*2*Math.PI/72));
    result.blink=ease(34,37,f)*(1-ease(38,42,f));
  }
  if(clip==='food'||clip==='foodReturn'){
    const back=clip==='foodReturn';
    const raise=back?1-ease(0,16,f):ease(16,32,f);
    const reach=back?1-ease(release,23,f):ease(8,16,f);
    result.look=back?.65*raise*(1-raise)*4:ease(0,8,f)*(1-ease(28,44,f));
    result.nod=2.4*result.look;
    result.plate={...blend(plateOnTable,plateHeld,raise),held:back?f<16:f>=16};
    result.hands=foodHands(result.plate,handsAtSides,reach);
  }
  if(clip==='refuse'){
    const {arrive,lower,setDown,release}=spec.events;
    const shared=sample('sip',Math.min(f,23),serving);
    if(f<=23)return {...shared,clip};

    const raise=ease(23,arrive,f);
    const lowering=ease(lower,setDown,f);
    const inspection=ease(25,33,f)*(1-ease(72,83,f));
    const inspectPosition=points(247-19*(scale-1),371+18*(scale-1));
    const raised=blend(shared.glass,inspectPosition,raise);
    result.glass={
      ...blend(raised,atRest,lowering),
      angle:-.092*raise*(1-lowering),
      liquid,foam,scale,held:f<release
    };
    result.look=mix(shared.look,1.6,inspection);
    result.nod=mix(shared.nod,5.5,inspection)+.65*ease(63,69,f)*(1-ease(69,76,f));
    result.gazeLeft=5.5*inspection+3.4*inspection*lowering;
    result.pout=ease(26,35,f)*(1-ease(78,88,f));
    result.blink=.93*ease(46,48,f)*(1-ease(49,52,f));
    result.hands=[
      blend(glassGrip(result.glass),handsAtSides[0],ease(release,83,f)),
      handsAtSides[1]
    ];
  }
  if(clip==='sip'||clip==='sipReturn'){
    const back=clip==='sipReturn';
    const lift=ease(11,27,f);
    const lower=ease(43,59,f);
    const tilt=.40*ease(27,34,f)*(1-ease(38,44,f));
    const sip=back?1:ease(28,37,f);
    const release=clips.sipReturn.events.release;
    result.cheer=back?ease(release-1,release+2,f)*(1-ease(32,43,f)):0;
    result.blink=back?0:.94*ease(24,32,f)*(1-ease(43,50,f));
    result.look=back?0:ease(1,7,f)*(1-ease(17,25,f));
    result.nod=back?0:2*result.look+5*ease(35,40,f)*(1-ease(40,48,f));
    const lip=points(mouth.x,mouth.y+result.nod*(572-mouth.y)/460);
    const rotatedRim=rotate(rimOffset.x*scale,rimOffset.y*scale,tilt);
    const touch=points(lip.x-rotatedRim.x,lip.y-rotatedRim.y);
    const setDown=back?ease(1,release,f):0;
    result.glass={
      ...(back?blend(atChest,atRest,setDown):blend(blend(atRest,touch,lift),atChest,lower)),
      angle:back?mix(-.105,0,setDown):tilt-.105*lower,
      liquid:liquid*(1-.31*sip),foam:foam*(1-.42*sip),scale,
      held:back?f<release:f>=11
    };
    const reach=back?1-ease(release,23,f):ease(1,11,f);
    result.hands=[blend(handsAtSides[0],glassGrip(result.glass),reach),blend(handsAtSides[1],points(480,415),result.cheer)];
  }
  return result;
}

function prepBody(idle,createCanvas) {
  const b=createCanvas(size,size), c=b.getContext('2d');
  const fur=gradient(c,155,400,466,470,[[0,'#f9e9cf'],[.54,'#faecd5'],[1,'#f9e8ce']]);
  line(c,'M 171 370 L 452 370 Q 453 401 448 447 L 436 456 L 181 456 L 170 447 Q 165 405 171 370 Z',fur);
  line(c,'M 171 372 Q 167 404 170 448 M 451 372 Q 452 404 448 448',null,ink,7);
  // Keep the illustrated head and lower body. Open the shoulder area for the animated arms.
  c.save();
  c.beginPath();c.rect(0,0,627,374);c.rect(0,444,627,183);c.clip();
  c.drawImage(idle,0,0,size,size);
  c.restore();
  return b;
}

function prepFace(kya,createCanvas) {
  const layer=createCanvas(102,156), c=layer.getContext('2d');
  c.drawImage(kya,520,470,204,312,0,0,102,156);
  const data=c.getImageData(0,0,102,156);
  // Sample artwork only for the expression marks, mouth interior and small breath mark.
  for(let y=0;y<156;y++)for(let x=0;x<102;x++){
    const i=(y*102+x)*4, r=data.data[i],g=data.data[i+1],b=data.data[i+2];
    const insideMouth=y>66&&y<119&&x>31&&x<70;
    const dark=limit((214-(r+g+b)/3)/70,0,1);
    data.data[i+3]*=insideMouth?Math.max(dark,limit((r-g-24)/30,0,1)):dark;
  }
  c.putImageData(data,0,0);
  return layer;
}

export function prepareAssets(images,createCanvas) {
  return {...images,body:prepBody(images.idle,createCanvas),expression:prepFace(images.kya,createCanvas)};
}

function facePatch(c,x,y,rx,ry,shade) {
  const g=c.createRadialGradient(0,0,.74,0,0,1);
  g.addColorStop(0,shade);g.addColorStop(1,'rgba(250,234,207,0)');
  c.save();c.translate(x,y);c.scale(rx,ry);
  oval(c,0,0,1,1,g);
  c.restore();
}

function drawFace(c,assets,s) {
  if(s.look===0&&s.blink===0&&s.cheer===0&&!s.pout)return;
  for(const x of [248,369]){
    facePatch(c,x,262,22,19,'#faebd1');
    c.save();c.translate(x-(s.gazeLeft??0),262+s.look*3);c.scale(1-.04*s.cheer,1-.94*s.blink);
    c.drawImage(assets.idle,(x-17)*2,246*2,68,64,-17,-16,34,32);
    c.restore();
  }
  if(s.pout>0){
    c.save();c.globalAlpha*=s.pout;
    facePatch(c,312,303,41,27,'#faebd2');
    line(c,'M 289 299 Q 293 311 301 308 Q 308 306 309 299 Q 312 293 315 300 Q 318 308 326 307 Q 333 308 337 302',null,ink,5.9);
    line(c,'M 307 318 Q 312 320 317 317',null,ink,3.1);
    c.restore();
  }
  if(s.cheer>0){
    facePatch(c,312,304,37,26,'#faebd2');
    const p=s.cheer;
    // The w mouth opens in place, then expression marks appear above it.
    if(p<.6) {
      const openness=p/.6;
      line(c,`M 286 299 Q 292 311 312 300 Q 330 310 339 299
        Q 332 ${304+14*openness} 325 ${306+20*openness} Q 312 ${315+25*openness} 302 ${305+20*openness}
        Q 293 ${304+12*openness} 286 299 Z`,'#50291f',ink,3.2);
      oval(c,313,310+9*openness,7*openness,5*openness,'#ec93a5');
      line(c,'M 308 321 Q 312 324 317 321',null,ink,3);
    }
    if(p>=.48){
      const weight=ease(.48,.65,p);
      c.save();c.globalAlpha*=weight;
      const scaleY=mix(.72,.93,weight);
      c.drawImage(assets.expression,261,299-64*scaleY,102,156*scaleY);
      c.restore();
    }
  }
}

function drawArm(c,p,mirror=false) {
  c.save();
  if(mirror){c.translate(620,0);c.scale(-1,1);}
  const x=mirror?620-p.x:p.x, y=p.y;
  const d=`M 171 374 C 164 391 ${x-27} ${y-4} ${x-20} ${y+12}
    C ${x-12} ${y+32} ${x+24} ${y+29} ${x+25} ${y-5}
    Q ${x+26} ${y-20} ${x+17} ${y-18}`;
  const fur=gradient(c,x-20,y-18,x+22,y+25,[[0,'#faecd6'],[1,'#fae9cd']]);
  line(c,d+' L 193 372 Z',fur);
  line(c,d,null,ink,7.2);
  c.restore();
}

function drawPlate(c,asset,plate) {
  c.save();c.translate(plate.x,plate.y);
  oval(c,0,6,77,23,'#d2b89b',ink,4.6);
  oval(c,0,2,77,24,'#fff7e6',ink,4.6);
  oval(c,0,1,61,16,'#f5e6d1','#bea38c',2.3);
  c.save();
  c.translate(-313,-409);
  c.clip(new Path2D('M 258 388 L 263 372 Q 271 363 303 354 Q 326 353 349 367 Q 360 369 360 383 L 359 402 Q 344 412 315 424 Q 290 418 258 402 Z'));
  c.drawImage(asset,0,0,size,size);
  c.restore();c.restore();
}

const glassOutline=new Path2D('M -38 -51 Q 0 -63 38 -51 L 31 44 Q 0 59 -31 44 Z');

const innerGlass=new Path2D('M -34 -51 C -33 -61 33 -61 34 -51 L 27 41 Q 0 52 -27 41 Z');

function drawGlass(c,g,flow,surface) {
  const scale=g.scale??1;
  c.save();c.translate(g.x,g.y);c.rotate(g.angle);c.scale(scale,scale);
  const clear=gradient(c,-38,0,38,0,[[0,'#aa89679c'],[.14,'#fff2d7a0'],[.32,'#fff7df33'],[.72,'#fff4df48'],[.89,'#fff2dba0'],[1,'#b99a7caa']]);
  line(c,glassOutline,clear);
  line(c,'M -38 -51 C -38 -63 38 -63 38 -51',null,'#594132',2.6);
  c.save();c.clip(innerGlass);c.rotate(-g.angle);
  drawContents(c,g,surface);
  if(flow){c.scale(1/scale,1/scale);flow(c);}
  c.restore();
  line(c,'M -27 42 Q 0 51 27 42 L 28 45 Q 0 57 -28 45 Z','#eee0c791');
  line(c,'M -38 -51 L -31 44 Q 0 59 31 44 L 38 -51',null,'#634a36',2.6);
  line(c,'M -38 -51 C -38 -40 38 -40 38 -51',null,'#72583e',2.5);
  line(c,'M -31 -48 C -23 -43 24 -43 31 -48',null,'#fff1d9c8',1.55);
  line(c,'M -35 -48 C -23 -37 24 -37 35 -48',null,'#fff9e9ec',1.4);
  line(c,'M -34 -42 L -27 39 L -22 42 L -28 -43 Z',
    gradient(c,-34,0,-22,0,[[0,'#fff2c9b5'],[1,'#fff8df00']]));
  line(c,'M 29 -44 L 22 39 Q 9 45 -1 45 Q 15 49 29 42 L 34 -46 Z',
    gradient(c,21,0,34,0,[[0,'#fff8df00'],[.55,'#ffe4a866'],[1,'#fff9e1c9']]));
  line(c,'M 26 -34 L 22 32',null,'#fff8e68c',3);
  line(c,'M -27 -33 L -23 22',null,'#fff8e65a',1.7);
  line(c,'M -24 43 Q 0 51 24 43',null,'#fff7dfb2',2);
  c.restore();
}

function drawContents(c,g,surface) {
  const {level,foamTop}=glassLevels(g.liquid,g.foam);
  const impact=surface?.impact??0, time=surface?.time??0;
  const wave=impact*1.7*Math.sin(time*24);
  const hit=foamTop;
  if(g.liquid>.001){
    const amber=gradient(c,-34,level,34,54,[[0,'#a6580e'],[.18,'#e49114'],[.34,'#ffc14a'],[.55,'#cf720b'],[.84,'#ffc94b'],[1,'#ad590f']]);
    line(c,`M -62 ${level} Q -18 ${level-wave} -4 ${level+wave*.6}
      Q 18 ${level+wave} 62 ${level} L 62 80 L -62 80 Z`,amber);
    oval(c,0,level,39,2+impact*.6,'#ffd67a');
    const depth=Math.max(1,glassBase-level);
    for(let i=0;i<38;i++){
      const x=-31+i*19%62;
      const y=glassBase-(i*17/79*depth+time*(5+i%5*2))%depth;
      const radius=.35+i%7*.25, drift=x+Math.sin(time*3+i)*.6;
      oval(c,drift,y,radius,radius,'#ffe09b24','#fff2c47e',.38);
      if(radius>1)oval(c,drift-radius*.29,y-radius*.36,.32,.29,'#fff6cfe0');
    }
  }
  if(g.foam>.001){
    const crest=surface?.kind==='foam'?impact*4:0;
    const cream=gradient(c,0,foamTop,0,level+2,[[0,'#fff6dd'],[.6,'#ffedc4'],[1,'#e1c28c']]);
    line(c,`M -62 ${foamTop} Q -24 ${foamTop+wave*.4} -16 ${foamTop-crest*.4}
      Q -4 ${foamTop-crest*1.6} 11 ${foamTop-crest*.35} Q 28 ${foamTop+wave*.3} 62 ${foamTop}
      L 62 ${level+1} Q 0 ${level+4} -62 ${level+1} Z`,cream);
    const cap=Math.min(6,(level-foamTop)*.32);
    if(cap>.3)oval(c,0,foamTop,35,cap,
      gradient(c,0,foamTop-cap,0,foamTop+cap,[[0,'#fffbee'],[.55,'#ffefce'],[1,'#ead09a']]));
    if(level-foamTop>1.8){
      for(let i=0;i<92;i++){
        const x=-34+(i*29%68), y=foamTop+1+(i*37%97)/97*Math.max(0,level-foamTop-1);
        const radius=.42+i%4*.22;
        oval(c,x,y,radius,radius,i%3?'#d5b98034':'#fffdf3','#fff7e0a8',.32);
      }
    }
  }
  if(impact>.03){
    c.save();
    c.globalAlpha*=impact;
    const spread=4+(time*36%10);
    const color=surface.kind==='foam'?'#fff9ec':'#ffeea5';
    oval(c,-4,hit,spread,1.5,'#fff1c04d',color,1);
    for(let i=0;i<4;i++){
      const p=(time*4+i*.23)%1;
      oval(c,-4+(i%2?1:-1)*(5+p*15),hit-24*p*(1-p),.8,1.1,color);
    }
    c.restore();
  }
}

function drawHeldGlass(c,glass) {
  c.save();
  c.translate(glass.x,glass.y);
  c.rotate(glass.angle);
  c.scale(glass.scale,glass.scale);
  const local=(x,y)=>{
    const point=rotate(x-glass.x,y-glass.y,-glass.angle);
    return `${point.x/glass.scale} ${point.y/glass.scale}`;
  };
  const fur=gradient(c,-55,-12,-13,25,[[0,'#faecd6'],[1,'#fae9cd']]);
  const palm='M -52 12 C -47 31 -18 26 -17 9 Q -15 -10 -38 -9';
  const forearm=`M ${local(171,374)} C ${local(164,396)} -59 3 -52 12
    C -47 31 -18 26 -17 9 Q -15 -10 -38 -9
    C -52 -14 ${local(191,390)} ${local(192,384)}`;
  c.save();
  const outsideGlass=new Path2D(glassOutline);
  outsideGlass.rect(-size*2,-size*2,size*4,size*4);
  c.clip(outsideGlass,'evenodd');
  line(c,forearm+` L ${local(193,372)} Z`,fur);
  line(c,forearm,null,ink,7.2);
  c.restore();
  c.restore();
  drawGlass(c,glass);
  c.save();
  c.translate(glass.x,glass.y);
  c.rotate(glass.angle);
  c.scale(glass.scale,glass.scale);
  line(c,palm+' Q -47 -12 -52 12 Z',fur);
  line(c,palm,null,ink,7.2);
  c.restore();
}

export function render(c,assets,clip,frame,options={}) {
  const s=sample(clip,frame,options.serving);
  const w=c.canvas.width,h=c.canvas.height;
  c.clearRect(0,0,w,h);
  c.save();c.scale(w/size,h/size);
  const zoom=options.zoom??1;
  c.translate(615*(1-zoom),465*(1-zoom));
  c.scale(zoom,zoom);
  if(options.bar)c.drawImage(assets.bar,0,-88,size,650);
  c.save();
  c.translate(0,572);c.scale(1,1-s.nod/460);c.translate(0,-572);
  c.drawImage(assets.body,0,0,size,size);
  drawFace(c,assets,s);
  c.restore();
  if(options.bar){
    const barSize=assets.bar.height;
    const crop=(barSize*520/650);
    c.drawImage(assets.bar,0,crop,assets.bar.width,barSize-crop,0,432,size,195);
  }
  if(options.beforeProps)options.beforeProps(c);
  const plate=s.plate??(options.counterPlate?plateOnTable:null);
  if(plate)drawPlate(c,assets.food,plate);
  const glass=s.glass??(options.counterGlass?{angle:0,...(options.counterPosition??glassOnTable),...options.serving}:null);
  if(s.glass?.held)drawHeldGlass(c,glass);
  else drawArm(c,s.hands[0]);
  drawArm(c,s.hands[1],true);
  if(glass&&!s.glass?.held)drawGlass(c,glass,s.glass?null:options.flow,s.glass?null:options.surface);
  if(options.afterProps)options.afterProps(c);
  c.restore();
  return s;
}
