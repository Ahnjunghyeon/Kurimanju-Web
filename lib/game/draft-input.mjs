export function bindDraftInput({lever, beer, foam, change, advance}) {
  let active=null;
  let mode=null;
  let origin=0;
  let held=false;
  function setMode(next,nextHeld){
    if(mode===next&&held===nextHeld)return;
    advance();
    mode=next;
    held=nextHeld;
    change(mode,held);
    lever.style.setProperty('--throw',next==='beer'?'9px':next==='foam'?'-9px':'0px');
    beer.setAttribute('aria-pressed',String(next==='beer'));
    foam.setAttribute('aria-pressed',String(next==='foam'));
  }
  function stop(){
    active=null;
    setMode(null,false);
  }
  for(const [element,fixed] of [[lever,null],[beer,'beer'],[foam,'foam']]){
    element.onpointerdown=event=>{
      if(event.button!==0||active!==null||element.disabled)return;
      active=event.pointerId;
      origin=event.clientY;
      element.focus({preventScroll:true});
      event.preventDefault();
      element.setPointerCapture(active);
      setMode(fixed,true);
    };
    element.onpointermove=event=>{
      if(fixed||active!==event.pointerId||element.disabled)return;
      const distance=event.clientY-origin;
      setMode(distance>8?'beer':distance<-8?'foam':null,true);
    };
    element.onpointerup=element.onpointercancel=element.onlostpointercapture=event=>{
      if(active===event.pointerId)stop();
    };
    element.oncontextmenu=event=>event.preventDefault();
    element.onkeydown=event=>{
      const next=fixed?([' ','Enter'].includes(event.key)?fixed:null):
        event.key==='ArrowDown'?'beer':event.key==='ArrowUp'?'foam':null;
      if(!next)return;
      event.preventDefault();
      if(active!==null||event.repeat||element.disabled)return;
      active=event.key;
      setMode(next,true);
    };
    element.onkeyup=event=>{
      if(active===event.key){event.preventDefault();stop();}
    };
    element.onblur=()=>{if(typeof active==='string')stop();};
  }
  window.addEventListener('blur',stop);
  return ()=>{
    window.removeEventListener('blur',stop);
    active=null;
  };
}
