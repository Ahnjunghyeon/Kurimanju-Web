import {canvasLayer} from './canvas.mjs';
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

function dispenser(c){
  const graphite=metal(c,547,606,[[0,'#19191a'],[.12,'#393838'],[.29,'#595551'],[.42,'#373635'],[.77,'#272625'],[.96,'#161617'],[1,'#393531']]);
  const brass=metal(c,501,558,[[0,'#76512c'],[.11,'#f9d38a'],[.23,'#ffedb6'],[.37,'#bc853e'],[.63,'#815329'],[.84,'#edc578'],[1,'#81532f']]);
  ellipse(c,549,516,76,10,'#311e1870');
  fill(c,'M 472 502 Q 477 493 549 486 Q 599 481 608 493 L 610 506 Q 598 518 495 519 Q 471 519 472 511 Z','#282523','#181716',2);
  ellipse(c,514,504,34,7,'#59534a');
  for(let i=-2;i<=2;i++)ellipse(c,514,504+i*1.7,27-Math.abs(i)*3,.55,'#24211d');
  fill(c,'M 547 265 C 547 252 605 252 605 265 L 605 458 Q 605 478 609 492 C 610 505 542 508 543 494 Q 547 472 547 458 Z',graphite,'#211e1c',2);
  fill(c,'M 551 270 Q 555 272 558 271 L 556 452 Q 554 469 550 477 Z',metal(c,550,558,[[0,'#f4bf8130'],[.5,'#ffe5b436'],[1,'#dca66400']]),null);
  fill(c,'M 595 270 Q 600 269 603 266 L 603 451 L 595 455 Z',metal(c,595,603,[[0,'#a6cad100'],[.72,'#98b4ba24'],[1,'#1a1a1b00']]),null);
  fill(c,'M 547 453 Q 579 464 605 453 L 605 455 Q 579 466 547 455 Z','#1615129c',null);
  ellipse(c,576,264,28,6,'#46433e');
  ellipse(c,576,263,23,4,'#292725');
  ellipse(c,553,305,10,14,'#cea761');
  ellipse(c,552,305,7,11,'#76562d');
  fill(c,'M 502 330 L 504 308 Q 505 295 519 295 L 552 298 Q 559 304 551 312 L 522 312 Q 518 312 518 318 L 517 331 Z',brass,'#654629',1.5);
  fill(c,'M 505 322 Q 505 300 519 298 L 548 300 L 547 302 L 518 301 Q 510 302 507 322 Z','#fff3cc98',null);
  ellipse(c,510,331,8,2.8,'#dfba78');
  ellipse(c,511,332,5.2,1.6,'#52351c');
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

function puddle(c){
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
}

export function createDraftLayers(createCanvas){
  const body=canvasLayer(createCanvas,470,245,157,286,dispenser);
  const handle=canvasLayer(createCanvas,-7,-48,14,50,c=>{
    fill(c,'M -2 0 L -4 -43 Q 0 -46 5 -43 L 2 0 Z',metal(c,-4,5,[[0,'#80582a'],[.28,'#ffe2a1'],[.6,'#ab803e'],[1,'#49321d']]),'#30271d',1);
  });
  const spillArt=canvasLayer(createCanvas,-126,-25,250,75,puddle);

  return ({mode,lever,time,spill,atTap,segments,glass,angle,scale})=>{
    const rimY=glass.y+glassRim*scale/Math.cos(angle)+(tapOutlet.x-glass.x)*Math.tan(angle);
    return {
      beforeProps(c){
        if(spill>0){
          const spread=.72+.38*(1-Math.exp(-spill/8));
          c.save();c.translate(glass.x-28,517);c.scale(spread,spread);
          spillArt(c);
          c.restore();
        }
        body(c);
        c.save();c.translate(576,263);c.rotate(-lever*.31);
        handle(c);
        c.restore();
        if(atTap&&segments.length)paintFlight(c,segments,0,rimY);
      },
      flow:atTap&&segments.length
        ? c=>paintFlight(c,segments,rimY,glass.y+44*scale,glass.x,glass.y)
        : null,
      afterProps(c){
        if(atTap&&spill>0&&mode)stream(c,glass.x+34*scale,rimY+2,510,mode,time);
      }
    };
  };
}
