export function line(c,path,fill,stroke,width=5) {
  const p=typeof path==='string'?new Path2D(path):path;
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){
    c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(p);
  }
}

export function oval(c,x,y,w,h,color,stroke,width=3) {
  c.beginPath();
  c.ellipse(x,y,w,h,0,0,2*Math.PI);
  if(color){c.fillStyle=color;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}

export function gradient(c,x,y,w,h,colors) {
  const g=c.createLinearGradient(x,y,w,h);
  for(const [stop,color] of colors)g.addColorStop(stop,color);
  return g;
}

// Prepare layers in world coordinates, then draw them at any display size.
export function canvasLayer(createCanvas,x,y,width,height,draw,scale=2){
  const image=createCanvas(width*scale,height*scale);
  const context=image.getContext('2d');
  context.setTransform(scale,0,0,scale,-x*scale,-y*scale);
  draw(context);
  return context=>context.drawImage(image,x,y,width,height);
}
