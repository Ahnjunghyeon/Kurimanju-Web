import {canvasLayer,gradient,line,oval} from '../../canvas.mjs';
import {glassBase,glassLevels} from '../../pour-flight.mjs';

// Dimensions are in local drawing units. All three mugs share the liquid
// simulation's rim and floor so contact and overflow track the visible glass.
function mugShape(foot,reach,top,bottom){
  const outline=new Path2D(`M -38 -51 C -38 -59 38 -59 38 -51
    L ${foot} 43 C ${foot} 53 ${-foot} 53 ${-foot} 43 Z`);
  const inside=new Path2D(`M -35 -51 C -35 -59 35 -59 35 -51 L ${foot-4} 38 Q 0 47 ${4-foot} 38 Z`);
  const handle=new Path2D(`M -35 ${top} C ${-reach+5} ${top-3} ${-reach} ${top+5} ${-reach} ${top+18}
    L ${-reach} ${bottom-15} Q ${-reach} ${bottom+1} -34 ${bottom}`);
  return {outline,inside,handle,foot,reach,top,bottom};
}
const mugs=[
  mugShape(29,52,-28,30),
  mugShape(36,59,-33,34),
  mugShape(38,64,-36,35)
];
export function mugFor(scale){
  return mugs[scale>=1.35?2:scale>=1.1?1:0];
}

function makeMugLayers(createCanvas,{outline,handle,foot,reach,top,bottom}){
  const back=canvasLayer(createCanvas,-72,-59,113,114,c=>{
    const handleGlass=gradient(c,-reach-4,0,-32,0,[
      [0,'#fffbebaa'],[.12,'#91a5a5cc'],[.30,'#f4f9f280'],[.65,'#ecf0dd48'],[1,'#fff8e0e0']
    ]);
    line(c,handle,null,'#564235a8',10);
    line(c,handle,null,handleGlass,8);
    line(c,`M -36 ${top-2} Q ${-reach-2} ${top-5} ${-reach-2} ${top+20}
      L ${-reach-2} ${bottom-17} Q ${-reach-1} ${bottom+3} -36 ${bottom+2}`,null,'#fff9e2c0',1.4);
    line(c,outline,gradient(c,-38,0,38,0,[
      [0,'#728681b5'],[.09,'#eff4df60'],[.24,'#eff4dd21'],[.66,'#f9f6dc10'],[.91,'#fff2c451'],[1,'#8e907ba8']
    ]),'#584636',1.55);
    // Draw the far lip behind the liquid, and the near lip over it.
    line(c,'M -38 -51 C -38 -59 38 -59 38 -51',null,'#fff9dfcb',1.4);
    line(c,'M -34 -51 C -34 -56 34 -56 34 -51',null,'#473d30b8',1);
  },3);
  const front=canvasLayer(createCanvas,-40,-59,80,114,c=>{
    const heel=gradient(c,0,37,0,51,[
      [0,'#594c3c5e'],[.44,'#f4e8c569'],[.68,'#fff6dbad'],[1,'#806a57bc']
    ]);
    line(c,`M ${3-foot} 38 Q 0 47 ${foot-3} 38 L ${foot} 43
      C ${foot} 53 ${-foot} 53 ${-foot} 43 Z`,heel);
    line(c,`M ${4-foot} 43 C ${4-foot} 49 ${foot-4} 49 ${foot-4} 43`,null,'#fff8e4e0',1.6);
    line(c,`M ${2-foot} 45 Q 0 56 ${foot-2} 45`,null,'#42362997',.75);
    line(c,'M -38 -51 C -38 -43 38 -43 38 -51',null,'#5746359c',2.1);
    line(c,'M -37 -51 C -37 -44 36 -44 37 -51',null,'#fff6dcee',1.35);
    line(c,'M -32 -48 Q 0 -42 32 -48',null,'#fffdf2a0',.8);

    // Keep specular highlights near the walls so the fill line stays legible.
    const left=gradient(c,-37,0,-25,0,[[0,'#fffef45c'],[.3,'#fff6dfb8'],[1,'#fff5dd00']]);
    const right=gradient(c,25,0,37,0,[[0,'#fffdf000'],[.7,'#fff3d280'],[1,'#fffef396']]);
    line(c,`M -36 -43 Q -31 -43 -29 -41 L ${8-foot} 34 Q ${4-foot} 40 ${3-foot} 35 Z`,left);
    line(c,`M 32 -44 L 36 -45 L ${foot-2} 37 Q ${foot-4} 42 ${foot-7} 38 Z`,right);
    line(c,`M -34 -36 L ${3-foot} 28 M 34 -40 L ${foot-3} 31`,null,'#fff9e586',.8);

    // Small droplets are part of the baked front layer.
    for(const [x,y,r] of [[-29,-34,1.15],[-25,-22,.62],[-27,-15,.91],[-25,7,.68],[26,-31,.78],[22,-24,.74],[28,-10,1.05],[25,2,.68]]){
      oval(c,x,y,r,r*1.23,'#f9f1d925','#59463148',.45);
      oval(c,x-r*.22,y-r*.34,r*.44,r*.32,'#fffef2ba');
    }
  },3);
  return {back,front};
}

export function createGlassRenderer(createCanvas){
  const layers=new Map(mugs.map(mug=>[mug,makeMugLayers(createCanvas,mug)]));
  const foamTile=createCanvas(140,104);
  const texture=foamTile.getContext('2d');
  for(let i=0;i<180;i++){
    const x=70+68*Math.sin(i*92.67);
    const y=104*((i*.618034)%1);
    const radius=.38+(i%8)*.15;
    oval(texture,x,y,radius,radius,'#c99e643a','#fff9dd99',.44);
  }

  return (c,g,flow,surface)=>{
    const scale=g.scale??1;
    const mug=mugFor(scale);
    const {back,front}=layers.get(mug);
    c.save();c.translate(g.x,g.y);c.rotate(g.angle);c.scale(scale,scale);
    back(c);
    if(g.liquid>.001||g.foam>.001||flow){
      c.save();c.clip(mug.inside);c.rotate(-g.angle);
      drawContents(c,g,surface,foamTile);
      if(flow){c.scale(1/scale,1/scale);flow(c);}
      c.restore();
    }
    front(c);
    c.restore();
  };
}


function drawContents(c,g,surface,foamTile) {
  const {level,foamTop}=glassLevels(g.liquid,g.foam);
  const impact=surface?.impact??0, time=surface?.time??0;
  const wave=impact*1.7*Math.sin(time*24);
  const hit=foamTop;
  if(g.liquid>.001){
    const amber=gradient(c,-36,0,36,0,[[0,'#96500bdb'],[.10,'#cf750be8'],[.31,'#f1a514ed'],[.53,'#fabc32ed'],[.74,'#df900de8'],[.93,'#bd6808ed'],[1,'#ffcf50db']]);
    line(c,`M -65 ${level} L 65 ${level} L 65 80 L -65 80 Z`,amber);
    oval(c,0,level,35,4.6,'#f8bf45dc');
    const depth=Math.max(1,glassBase-level);
    c.beginPath();
    for(let i=0;i<38;i++){
      const x=-31+(i*19+i*i*7)%62;
      const y=glassBase-(i*17/79*depth+time*(5+i%5*2))%depth;
      const radius=.22+i%7*.12, drift=x+Math.sin(time*3+i)*.6;
      c.moveTo(drift+radius,y);
      c.ellipse(drift,y,radius,radius,0,0,Math.PI*2);
    }
    c.strokeStyle='#fff2c47e';
    c.lineWidth=.38;
    c.stroke();
  }
  if(g.foam>.001){
    const cream=gradient(c,0,foamTop,0,level+2,[[0,'#fff6dd'],[.6,'#ffedc4'],[1,'#e1c28c']]);
    // Both boundaries wrap around the visible front half of the cylinder.
    const front=y=>`L -35 ${y} C -33 ${y+6.8} 33 ${y+6.8} 35 ${y} L 65 ${y}`;
    const band=new Path2D(`M -65 ${level} ${front(level)} L 65 ${foamTop} L 35 ${foamTop}
      C 33 ${foamTop+6.8+wave} -33 ${foamTop+6.8} -35 ${foamTop} L -65 ${foamTop} Z`);
    c.save();c.fillStyle=cream;c.fill(band);
    const cap=Math.min(5.3,1.2+(level-foamTop)*.8);
    oval(c,0,foamTop,35,cap,gradient(c,0,foamTop-cap,0,foamTop+cap,[[0,'#eed8af'],[.38,'#fff8e5'],[1,'#fff0cc']]));
    c.clip(band);
    const textureHeight=Math.min(52,level-foamTop+6);
    c.drawImage(foamTile,0,0,140,textureHeight*2,-35,foamTop,70,textureHeight);
    if(level-foamTop+6>52)c.drawImage(foamTile,-35,foamTop+52,70,52);
    c.restore();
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
