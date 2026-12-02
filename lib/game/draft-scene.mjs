import {glassRim,paintFlight} from './pour-flight.mjs';

export const tapStand = {x:512,y:452};
export const tapOutlet={x:tapStand.x,y:332};
const dark='#35231d';

function fill(c,shape,color,stroke=dark,width=5){
  const path=new Path2D(shape);
  c.fillStyle=color;
  c.fill(path);
  if(stroke){
    c.strokeStyle=stroke;
    c.lineWidth=width;
    c.lineJoin='round';
    c.stroke(path);
  }
}

function metal(c,fromX,toX,colors){
  const gradient=c.createLinearGradient(fromX,0,toX,0);
  colors.forEach(([at,color])=>gradient.addColorStop(at,color));
  return gradient;
}

function ellipse(c,x,y,rx,ry,color){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  c.fillStyle=color;c.fill();
}

function dispenser(c,lever){
  ellipse(c,552,519,65,12,'#49271665');
  fill(c,'M 523 505 Q 551 492 608 503 L 608 517 Q 567 534 523 520 Z','#67432e');
  fill(c,'M 549 488 L 549 314 Q 549 292 572 292 L 579 292 Q 602 292 602 313 L 602 495 Q 580 513 549 499 Z',
    metal(c,550,603,[[0,'#72442d'],[.27,'#d69c5b'],[.46,'#f7cc88'],[.67,'#b17944'],[1,'#79452e']]));
  fill(c,'M 501 329 L 501 308 Q 501 293 516 293 L 558 293 Q 568 292 568 305 Q 568 317 558 317 L 525 317 L 525 331 Q 512 339 501 329 Z',
    metal(c,501,568,[[0,'#9f6c46'],[.26,'#f6cf8e'],[.56,'#c68a50'],[1,'#805035']]));
  ellipse(c,513,331,9,3,'#473126');
  fill(c,'M 554 330 L 597 330 L 595 347 L 553 347 Z','#8c5b39','#4b3023',3);
  ellipse(c,575,401,14,17,'#754b32');
  ellipse(c,573,399,10,12,'#e6b473');
  c.save();
  c.translate(520,301);c.rotate(-.24+lever*.36);
  fill(c,'M -4 -8 L -4 -47 L 5 -47 L 5 -8 Q 0 1 -4 -8 Z','#c68d4d',dark,3.7);
  fill(c,'M -10 -54 Q -10 -63 0 -63 Q 12 -63 12 -53 L 10 -28 Q 10 -23 0 -23 Q -9 -24 -9 -28 Z',
    metal(c,-10,12,[[0,'#4d3025'],[.48,'#6f4532'],[.69,'#9b6242'],[1,'#492b22']]),dark,4);
  c.restore();
}

function stream(c,x,from,to,kind,time){
  if(to<=from)return;
  const beer=kind==='beer';
  const width=beer?4.5:5.5;
  const drift=Math.sin(time*28)*(beer?1:1.8);
  const middle=(from+to)/2;
  fill(c,`M ${x-width} ${from} Q ${x-width+drift} ${middle} ${x-width*.64} ${to}
     L ${x+width*.64} ${to} Q ${x+width+drift} ${middle} ${x+width} ${from} Z`,
    metal(c,x-width,x+width,beer?[[0,'#b4612d'],[.48,'#ffdb80'],[1,'#c57930']]:
      [[0,'#e2cf9f'],[.5,'#fff7df'],[1,'#ead9b2']]),null);
}

function puddle(c,amount,glass){
  const spread=.72+.38*(1-Math.exp(-amount/8));
  c.save();
  c.translate(glass.x-28,517);
  c.scale(spread,spread);
  const amber=metal(c,-112,103,[[0,'#9b4c17c0'],[.43,'#dc8325b8'],[.74,'#f5b754be'],[1,'#a45b24cd']]);
  fill(c,'M -114 17 Q -126 8 -103 1 Q -88 -5 -64 -5 Q -34 -11 -23 -15 Q 6 -23 30 -15 Q 57 -9 75 -6 Q 110 0 108 13 Q 105 24 73 30 Q 46 34 25 40 Q -4 48 -22 43 Q -44 36 -69 35 Q -100 36 -97 26 Q -97 21 -114 17 Z',amber,'#96501ebd',2.2);
  fill(c,'M -103 9 Q -73 -1 -52 1 Q -30 0 -18 -8 Q 4 -18 26 -11 Q 2 -12 -14 -4 Q -32 5 -52 5 Q -81 4 -103 9 Z','#ffd38aad',null);
  fill(c,'M 99 12 Q 91 24 48 30 Q 28 32 13 37 Q -10 43 -25 38 Q -3 39 14 33 Q 45 25 70 24 Q 90 21 99 12 Z','#ffe1a69e',null);
  for(const [x,y,width,height] of [[-106,39,8,2.6],[-63,46,6,1.8],[58,41,12,2.9],[108,30,6,2.3],[-116,-4,5,1.8]]){
    ellipse(c,x,y,width,height,'#ba6928b2');
    ellipse(c,x-1,y-.6,width*.52,height*.34,'#ffd89cae');
  }
  for(let i=0;i<15;i++){
    const x=7+i*17%56,y=-9+i*13%19;
    const r=1.3+i%4*.65;
    ellipse(c,x,y,r,r*.5,'#fbe4b6bc');
  }
  c.restore();
}

export function draftLayers({mode,lever,time,spill,atTap,segments,glass,scale}) {
  const rimY=glass.y+glassRim*scale;
  return {
    beforeProps(c){
      if(spill>0)puddle(c,spill,glass);
      dispenser(c,lever);
      if(atTap)paintFlight(c,segments,0,rimY);
    },
    flow(c){
      if(atTap)paintFlight(c,segments,rimY,glass.y+44*scale,glass.x,glass.y);
    },
    afterProps(c){
      if(atTap&&spill>0&&mode)stream(c,glass.x+34*scale,rimY+2,510,mode,time);
    }
  };
}
