// World-space glass geometry is shared by the renderer and the flow collision.
export const glassRim=-51;
export const glassBase=43;
const baseRadius=27;
const rimRadius=34;

function heightAt(volume){
  const fill=Math.max(0,Math.min(1,volume));
  const radius=Math.cbrt(baseRadius**3+(rimRadius**3-baseRadius**3)*fill);
  return glassBase+(glassRim-glassBase)*(radius-baseRadius)/(rimRadius-baseRadius);
}

export function glassLevels(liquid,foam){
  return {level:heightAt(liquid),foamTop:heightAt(liquid+foam)};
}

function displacement(age){
  return 86*age+1800*age*age;
}

export function createPourFlight(){
  let packets=[];
  let contacts=[];
  let impact=0;
  let kind=null;
  return {
    get pending(){return packets.length>0;},
    get impact(){return impact;},
    get kind(){return kind;},
    clear(){packets=[];contacts=[];impact=0;kind=null;},
    emit(mode,source,amount,dt){
      if(amount<=0)return;
      packets.push({mode,source,amount,dt,age:0});
    },
    step(dt,target,deposit){
      impact*=Math.exp(-dt*5.5);
      const falling=[];
      contacts=[];
      for(const packet of packets){
        packet.age+=dt;
        if(packet.source.y+displacement(packet.age)>=target){
          deposit(packet.mode,packet.amount);
          contacts.push(packet);
          impact=Math.min(1,impact+packet.amount*(packet.mode==='beer'?.16:.30));
          kind=packet.mode;
        }else falling.push(packet);
      }
      packets=falling;
    },
    segments(target,center,rim){
      return [...contacts,...packets].map(packet=>{
        const y0=packet.source.y+displacement(Math.max(0,packet.age-packet.dt));
        const y1=Math.min(target,packet.source.y+displacement(packet.age));
        const xAt=y=>{
          const toRim=Math.min(1,Math.max(0,(y-packet.source.y)/Math.max(1,rim-packet.source.y)));
          const depth=Math.min(1,Math.max(0,(y-rim)/84));
          return packet.source.x+(center-packet.source.x-7)*toRim+3*depth;
        };
        return {mode:packet.mode,y0,y1,x0:xAt(y0),x1:xAt(y1),age:packet.age};
      });
    },
  };
}

function ribbon(c,mode,points){
  const foam=mode==='foam';
  const {x,y}=points[0];
  const width=(foam?8.6:6.8)*(1-Math.min(.4,points[0].age*1.5));
  const dx=points.at(-1).x-x, dy=points.at(-1).y-y;
  const length=Math.hypot(dx,dy);
  if(length<5){
    c.beginPath();c.ellipse(x+dx/2,y+dy/2,width*.32,Math.max(1.3,length*.54),0,0,2*Math.PI);
    c.fillStyle=foam?'#fff6df':'#f6bc58';
    c.fill();
    return;
  }
  const half=p=>(foam?4.3:3.4)*(1-Math.min(.4,p.age*1.5));
  c.beginPath();
  c.moveTo(x-half(points[0]),y);
  for(const point of points.slice(1))c.lineTo(point.x-half(point),point.y);
  for(let i=points.length-1;i>=0;i--){
    const point=points[i];
    c.lineTo(point.x+half(point),point.y);
  }
  c.closePath();
  const middle=(x+points.at(-1).x)/2;
  const fill=c.createLinearGradient(middle-width*.7,0,middle+width*.7,0);
  fill.addColorStop(0,foam?'#e2c48b':'#ae611f');
  fill.addColorStop(.22,foam?'#fffbeb':'#fff1ad');
  fill.addColorStop(.42,foam?'#fff4da':'#ffca56');
  fill.addColorStop(.59,foam?'#fff1ce':'#eaa83c');
  fill.addColorStop(1,foam?'#dfc28a':'#b87024');
  c.fillStyle=fill;c.fill();
  c.save();c.clip();
  c.beginPath();
  c.moveTo(x-width*.16,y);
  for(const point of points.slice(1))c.lineTo(point.x-width*.16,point.y);
  c.lineWidth=foam?1.5:1;
  c.strokeStyle=foam?'#fffefaad':'#fff2bcaa';
  c.stroke();
  for(const point of points){
    if(point.age<=.018)continue;
    const offset=Math.sin(point.age*110)*width*.22;
    c.beginPath();c.ellipse(point.x+offset,point.y,.45,1.25,0,0,2*Math.PI);
    c.fillStyle=foam?'#ffffffb0':'#fff4c48c';
    c.fill();
  }
  c.restore();
}

export function paintFlight(c,segments,from,to,offsetX=0,offsetY=0){
  const runs=[];
  for(let i=segments.length-1;i>=0;i--){
    const {mode,x0,y0,x1,y1,age}=segments[i];
    const top=Math.max(from,y0),bottom=Math.min(to,y1);
    if(bottom<=top)continue;
    const at=y=>({x:x0+(x1-x0)*(y-y0)/(y1-y0)-offsetX,y:y-offsetY,age});
    const start=at(top),end=at(bottom);
    const run=runs.at(-1), previous=run?.points.at(-1);
    if(run?.mode===mode&&Math.abs(previous.y-start.y)<1.4&&Math.abs(previous.x-start.x)<1.8){
      run.points.push(end);
    }else runs.push({mode,points:[start,end]});
  }
  for(const {mode,points} of runs)ribbon(c,mode,points);
}
