import {glassOnTable} from './motion/serving/motion.mjs';

import {glassRim,paintFlight} from './pour-flight.mjs';

const rim = {x:glassOnTable.x,y:glassOnTable.y+glassRim};
const mix = (a,b,t) => a+(b-a)*t;
const ease = (from,to,value) => {
  const p=Math.max(0,Math.min(1,(value-from)/(to-from)));
  return p*p*(3-2*p);
};

export function bottlePose(tilt) {
  const move=ease(0,.59,tilt);
  const angle=mix(-.06,-1.68,ease(.17,1,tilt));
  const mouth={x:mix(509,rim.x-5,move),y:mix(362,rim.y-54,move)};
  return {mouth,angle,x:mouth.x-93*Math.sin(angle),y:mouth.y+93*Math.cos(angle)};
}

export function pourLayers(bottle,{tilt,segments,spilled}) {
  const pose=bottlePose(tilt);
  return {
    beforeProps(c){
      if(spilled){
        c.beginPath();c.ellipse(rim.x,503,49,8,0,0,2*Math.PI);
        c.fillStyle='#d98425b9';c.fill();
      }
      paintFlight(c,segments,0,rim.y);
    },
    flow(c){
      paintFlight(c,segments,rim.y,glassOnTable.y+44,glassOnTable.x,glassOnTable.y);
    },
    afterProps(c){
      c.save();c.translate(pose.x,pose.y);c.rotate(pose.angle);
      c.drawImage(bottle,-39,-101,78,190);
      c.restore();
    }
  };
}
