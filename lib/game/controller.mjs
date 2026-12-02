import {clips,fps,glassOnCounter,glassOnTable,prepareAssets,render,sample} from './motion/serving/motion.mjs';
import {recipe,draftRecipe,judgePour,tastingScore} from './score.mjs';
import {bottlePose,pourLayers} from './pour-scene.mjs';
import {createDraftLayers,tapStand,tapOutlet} from './draft-scene.mjs';
import {bindDraftInput} from './draft-input.mjs';
import {createPourFlight,glassLevels,glassRim} from './pour-flight.mjs';

export function mountGame(root) {
  const find=id=>root.querySelector("#"+id);
  const canvas=find('scene'), action=find('action'), extra=find('extra');
  const context=canvas.getContext('2d');
  const msg=find('msg'),hint=find('hint'),receipt=find('receipt'),badge=find('badge');
  const bestLabel=find('best'),tasteTip=find('taste-tip');
  const tapPanel=find('tap-controls'),tapHelp=find('tap-help'),isTap=Boolean(tapPanel);
  const stageResult=find('stage-result');
  const storageKey=isTap?'kuri.best.v2':'kuri.best.v1';
  const transferSeconds=.46;
  const simulationStep=1/60, paintInterval=1000/30;
  const flight=createPourFlight();
  const stages=[
    {capacity:330,scale:1,speed:1},
    {capacity:500,scale:1.18,speed:.77},
    {capacity:1000,scale:1.39,speed:.55}
  ];
  const stageKey='kuri.draft.stage';
  let stageIndex=0;
  try{
    const saved=Number(localStorage.getItem(stageKey));
    if(isTap&&Number.isInteger(saved)&&saved>=0&&saved<stages.length)stageIndex=saved;
  }catch{}
  const currentStage=()=>stages[stageIndex];
  const glassScale=()=>isTap?currentStage().scale:1;
  const pouringPosition=()=>glassOnCounter(isTap?tapStand:glassOnTable,glassScale());
  let tapMode=null,tapTilt=0,tapSpill=0;
  const tapButtons=isTap?[find('lever'),find('beer-pour'),find('foam-pour')]:[];
  function canUseTap(){
    return phase==='ready'||phase==='pour'||phase==='settle'||phase==='awaitServe';
  }

  let phase='ready', previousPhase='ready', owner=null, round=1;
  let liquid=0, foam=0, target=null, rest=0, resumes=0, tilt=0;
  let t=0, last=0, clipStart=0, readyAt=0, sounded=false;
  let disposed=false, animationFrame=0, lastPaint=-Infinity, accumulated=0;
  const resize=new ResizeObserver(([entry])=>{
    const pixels=Math.min(760,Math.max(480,Math.round(entry.contentRect.width*Math.min(window.devicePixelRatio||1,1.75))));
    if(canvas.width===pixels)return;
    canvas.width=canvas.height=pixels;
    if(assets)paint();
  });
  resize.observe(canvas);
  let disposeInput=()=>{};
  let assets, bottle, draftLayers, audio, cheerBuffer, cheerDecode, pointerPour=null, best=null, review=null;

  try{
    const value=localStorage.getItem(storageKey);
    if(value!==null&&Number.isInteger(+value)&&+value>=0&&+value<=100)best=+value;
  }catch{}

  function showBest(){bestLabel.textContent=best===null?'—':best+'점';}
  showBest();

  function tone(f,length) {
    if(!effectVolume.valueAsNumber||audio?.state!=='running')return;
    const oscillator=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime;
    oscillator.connect(gain);gain.connect(effectsGain);
    oscillator.frequency.setValueAtTime(f,now);
    oscillator.frequency.exponentialRampToValueAtTime(f*.7,now+length);
    gain.gain.setValueAtTime(.05,now);
    gain.gain.exponentialRampToValueAtTime(.001,now+length);
    oscillator.start();oscillator.stop(now+length);
  }

  const cheerBytes=fetch('/assets/audio/cheer.wav')
    .then(response=>response.ok?response.arrayBuffer():null)
    .catch(()=>null);

  const music = new Audio();
  let musicGain, musicDuck, effectsGain;
  const effectVolume=find('effect-volume'),musicVolume=find('music-volume');
  const audioStatus=find('audio-status');
  const volumeStorage='kuri.audio.volumes';
  try{
    const saved=JSON.parse(localStorage.getItem(volumeStorage)??'{}');
    for(const input of [effectVolume,musicVolume]){
      const value=saved?.[input.id];
      if(Number.isInteger(value)&&value>=0&&value<=100)input.value=String(value);
    }
  }catch{}

  function updateVolumes(){
    for(const input of [effectVolume,musicVolume]){
      find(input.id+'-value').textContent=input.value+'%';
      input.setAttribute('aria-valuetext',input.value+'%');
    }
    if(!audio)return;
    effectsGain.gain.value=effectVolume.valueAsNumber/100;
    musicGain.gain.value=.28*musicVolume.valueAsNumber/100;
  }
  updateVolumes();
  music.loop=true;
  music.preload='none';

  function playCheer(){
    if(!effectVolume.valueAsNumber||audio?.state!=='running'||!cheerBuffer)return;
    const source=audio.createBufferSource();
    source.buffer=cheerBuffer;
    source.connect(effectsGain);
    source.onended=()=>{
      source.disconnect();
    };
    if(musicDuck){
      const now=audio.currentTime;
      musicDuck.gain.setValueAtTime(.32,now);
      musicDuck.gain.setTargetAtTime(1,now+cheerBuffer.duration,.09);
    }
    source.start();
  }

  function startAudio(){
    if(!musicVolume.valueAsNumber)music.pause();
    if(!effectVolume.valueAsNumber&&!musicVolume.valueAsNumber)return;
    try{
      if(!audio){
        audio=new AudioContext();
        effectsGain=audio.createGain();
        musicGain=audio.createGain();
        musicDuck=audio.createGain();
        effectsGain.connect(audio.destination);
        audio.createMediaElementSource(music).connect(musicGain).connect(musicDuck).connect(audio.destination);
        music.src='/assets/audio/island-kurimanju.mp3';
        updateVolumes();
        cheerDecode??=cheerBytes
          .then(bytes=>bytes&&!disposed?audio.decodeAudioData(bytes):null)
          .then(buffer=>{cheerBuffer=buffer;})
          .catch(()=>{});
      }
      const resumed=audio.resume();
      const playing=musicVolume.valueAsNumber&&music.paused?music.play():undefined;
      void Promise.all([resumed,playing]).catch(error=>{
        if(!disposed&&error.name!=='AbortError'&&error.name!=='NotAllowedError'){
          audioStatus.textContent='소리를 재생하지 못했어요.';
          audioStatus.hidden=false;
        }
      });
    }catch{
      audioStatus.textContent='이 브라우저에서 소리를 재생하지 못했어요.';
      audioStatus.hidden=false;
    }
  }

  function changeVolume(){
    updateVolumes();
    try{
      localStorage.setItem(volumeStorage,JSON.stringify({
        [effectVolume.id]:effectVolume.valueAsNumber,
        [musicVolume.id]:musicVolume.valueAsNumber
      }));
    }catch{}
    startAudio();
  }

  effectVolume.oninput=musicVolume.oninput=changeVolume;
  root.addEventListener('pointerup',startAudio);
  root.addEventListener('keydown',startAudio);

  function controls(label,note,primary,other='',disabled=false) {
    tasteTip.hidden=true;
    msg.textContent=label;
    hint.textContent=note;
    action.textContent=primary;
    action.setAttribute('aria-disabled',String(disabled));
    extra.hidden=!other;
    extra.textContent=other;
    if(isTap){
      const enabled=canUseTap();
      tapPanel.hidden=!enabled;
      tapHelp.hidden=!enabled;
      for(const button of tapButtons)button.disabled=!enabled;
    }
  }

  function ready() {
    readyAt=t;
    badge.hidden=true;
    receipt.hidden=true;
    canvas.setAttribute('aria-label','쿠리만쥬가 카운터 앞에서 기다립니다.');
    if(isTap){
      find('order').textContent=(stageIndex+1)+'단계 · '+currentStage().capacity+'cc';
      controls('생맥주 한 잔 주세요','잔을 건네면 점수를 확인할 수 있어요.','잔 건네기','',true);
    }else controls('한 잔 따라주세요','거품이 올라올 자리를 남겨 주세요.','꾹 눌러 따르기','음식 건네기');
  }

  function served() {
    readyAt=t;
    canvas.setAttribute('aria-label','쿠리만쥬가 마시고 남은 잔을 카운터에 내려놓았습니다.');
    if(isTap){
      const next=stages[stageIndex+1];
      const label=next?next.capacity+'cc 도전하기':'330cc부터 다시 도전하기';
      const note=next?'다음 잔은 '+next.capacity+'cc입니다.':'330cc부터 1000cc까지 모두 통과했어요.';
      controls('캬! · '+review.score+'점',note,label);
      if(stageResult?.showModal&&!stageResult.open){
        find('stage-result-capacity').textContent=(stageIndex+1)+' / '+stages.length+'단계 · '+currentStage().capacity+'cc';
        find('stage-result-title').textContent=next?'한 잔 성공!':'모든 단계 완료!';
        find('stage-result-score').textContent=review.score+'점';
        find('stage-result-breakdown').textContent=receipt.textContent;
        find('stage-result-note').textContent=note;
        find('stage-result-next').textContent=label;
        stageResult.showModal();
      }
    }else controls('캬! · '+review.score+'점','음식을 건네거나 새 잔을 준비할 수 있어요.','다음 잔 준비하기','음식 건네기');
  }

  function advanceStage(){
    stageIndex=(stageIndex+1)%stages.length;
    try{localStorage.setItem(stageKey,String(stageIndex));}catch{}
    reset();
    find('beer-pour').focus({preventScroll:true});
  }

  if(stageResult)find('stage-result-next').onclick=()=>{
    if(phase!=='served'||!stageResult.open)return;
    stageResult.close();
    advanceStage();
  };

  function reset() {
    phase='ready';
    liquid=foam=rest=resumes=0;
    target=null;
    flight.clear();
    review=null;
    tapMode=null;
    tapTilt=0;
    tapSpill=0;
    if(!isTap)find('order').textContent=++round+'번째 잔';
    ready();
  }

  function finishPour() {
    const spilledDraft=isTap&&tapSpill>0;
    phase=spilledDraft?'spill':'awaitServe';
    owner=null;
    review=spilledDraft?null:judgePour(liquid,foam,isTap?draftRecipe:recipe);
    tapMode=null;
    receipt.hidden=true;
    badge.hidden=true;
    if(spilledDraft){
      canvas.setAttribute('aria-label','잔에서 넘친 맥주와 거품이 카운터에 흥건히 고여 있습니다.');
      controls('앗, 잔이 넘쳤어요','새 잔으로 같은 용량에 다시 도전해 보세요.','다시 따르기');
      return;
    }
    canvas.setAttribute('aria-label','쿠리만쥬 앞 카운터에 맥주잔이 놓여 있습니다.');
    if(isTap){
      controls('잔을 건네볼까요?','더 따르거나, 이대로 건네 점수를 확인해 보세요.','잔 건네기','새 잔');
    }else controls('잔을 건네볼까요?','쿠리만쥬의 반응을 보면 점수가 나와요.','잔 건네기',
      review.spilled?'다시 따르기':'꾹 눌러 더 따르기');
  }

  function revealScore() {
    const {beerPoints,foamPoints,score}=review;
    const improved=best===null||score>best;
    if(improved){
      best=score;
      try{localStorage.setItem(storageKey,String(score));}catch{}
      showBest();
    }
    badge.hidden=!(improved&&score>0);
    badge.textContent='새 최고 점수';
    receipt.hidden=false;
    receipt.textContent='맥주 '+beerPoints+' / 60점　·　거품 '+foamPoints+' / 40점';
    if(review.accepted){
      if(isTap){served();return;}
      canvas.setAttribute('aria-label','쿠리만쥬가 한 모금 마시고 잔을 들고 있습니다.');
      controls('한 모금 마셨어요 · '+score+'점','마시고 남은 맥주가 잔에 담겨 있어요.','잔 내려놓기');
      return;
    }
    revealPreviouslyDeclined();
  }

  function revealPreviouslyDeclined() {
    const note={
      short:'맥주가 조금 모자랐나 봐요.',
      heavy:'맥주가 너무 많았나 봐요.',
      thin:'거품이 조금 얇았나 봐요.',
      froth:'거품이 너무 많았나 봐요.',
      spill:'다음에는 거품이 올라올 자리를 남겨 보세요.'
    }[review.reason];
    canvas.setAttribute('aria-label','쿠리만쥬가 잔을 카운터에 내려놓고 정면을 바라봅니다.');
    controls('슬쩍 내려놨어요 · '+review.score+'점',
      review.score>=87?'아깝다! '+note:note,isTap?'같은 용량 다시 도전하기':'다음 잔 준비하기',isTap?'':'음식 건네기');
    tasteTip.textContent=tastingScore+'점 이상이면 쿠리만쥬가 마실지도…?';
    tasteTip.hidden=false;
  }

  function startClip(name) {
    phase=name;clipStart=t;sounded=false;
    if(name==='sip'||name==='refuse'){
      canvas.setAttribute('aria-label','쿠리만쥬가 건네받은 잔을 들어 올립니다.');
      controls('잔을 들어 올려요','쿠리만쥬의 반응을 기다려 보세요.','잔을 보는 중…','',true);
    }else if(name==='food'){
      canvas.setAttribute('aria-label','쿠리만쥬가 접시를 양손으로 받아 듭니다.');
      controls('음식을 건네는 중','쿠리만쥬가 접시를 받아요.','받는 중…','',true);
    }else{
      controls('카운터에 내려놓는 중',isTap?'곧 점수가 나와요.':'손을 놓을 때까지 잠깐 기다려 주세요.','내려놓는 중…','',true);
    }
  }

  function restingServing() {
    const amount=Math.min(recipe.capacity,liquid)/recipe.capacity;
    return {liquid:amount,foam:Math.min(1-amount,foam/recipe.capacity),scale:glassScale()};
  }

  function tapStatus(){
    const label=tapMode==='beer'?'맥주를 따르는 중':tapMode==='foam'?'거품을 올리는 중':'레버를 움직여 주세요';
    if(tapSpill){
      controls(tapMode?'잔이 넘치고 있어요':'잔이 넘쳤어요','손을 놓고 새 잔을 준비하세요.','잔 건네기','',true);
      return;
    }
    const tip={
      beer:'거품이 들어갈 자리를 남겨 주세요.',
      foam:'거품이 잔 입구에 닿기 전에 손을 떼세요.'
    }[tapMode]??'레버에서 손을 떼면 따르기가 멈춰요.';
    controls(label,tip,'잔 건네기','',true);
  }

  function setTapMode(mode,held) {
    if(!assets||!canUseTap())return;
    tapMode=mode;
    lastPaint=-Infinity;
    if(held){
      review=null;
      phase='pour';
      tapStatus();
    }else if(phase==='pour'){
      if(flight.pending){
        phase='settle';
        controls('마지막 방울이 떨어져요','필요하면 이어서 따를 수 있어요.','잔 건네기','',true);
      }else if(liquid+foam>0)finishPour();
      else{phase='ready';ready();}
    }
  }

  function fillDraft(mode,incoming){
    const available=Math.max(0,draftRecipe.capacity-liquid-foam);
    const filled=Math.min(incoming,available);
    const foamShare=mode==='beer' ? .012+.048*(1-Math.min(1,glassAngle/.34)) : 1;
    liquid+=filled*(1-foamShare);
    foam+=filled*foamShare;
    const excess=incoming-filled;
    if(excess>1e-6){
      const firstSpill=tapSpill===0;
      tapSpill+=excess;
      if(firstSpill&&phase==='pour')tapStatus();
    }
  }

  let pourZoom=1, glassAngle=0;
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function step(dt) {
    const inspecting=isTap&&['pour','settle','awaitServe','spill'].includes(phase);
    const targetZoom=inspecting?2.65:1;
    pourZoom=reduceMotion?targetZoom:pourZoom+(targetZoom-pourZoom)*(1-Math.exp(-dt*8));
    t+=dt;
    if(isTap){
      const fraction=(liquid+foam)/draftRecipe.capacity;
      const desiredAngle=tapMode==='beer' ? .34*Math.max(0,1-fraction/.75) : 0;
      glassAngle+=(desiredAngle-glassAngle)*(1-Math.exp(-dt*12));
      const goal=tapMode==='beer'?1:tapMode==='foam'?-1:0;
      tapTilt+=(goal-tapTilt)*(1-Math.exp(-dt*24));
      if(phase==='pour'&&tapMode){
        flight.emit(tapMode,tapOutlet,dt*(tapMode==='beer'?30:15)*currentStage().speed,dt);
      }else if(phase==='transfer'&&t-clipStart>=transferSeconds){
        startClip(review.accepted?'sip':'refuse');
      }
    }else{
      stepBottle(dt);
    }
    flight.step(dt,impactY(),(mode,amount)=>{
      if(isTap)fillDraft(mode,amount);
      else if(phase==='pour'||phase==='settle'){
        liquid+=amount;
        foam+=amount*(2.35+resumes*.8)/30;
      }
    });
    if(isTap&&phase==='settle'&&!flight.pending)finishPour();
    if(!isTap&&(phase==='pour'||phase==='settle')&&liquid+foam>recipe.capacity)finishPour();
    stepClip();
  }

  function impactY(){
    const {liquid:beer,foam:head}=restingServing();
    return pouringPosition().y+glassLevels(beer,head).foamTop*glassScale();
  }

  function stepBottle(dt) {
    tilt+=(Number(phase==='pour')-tilt)*(1-Math.exp(-dt*13));
    if(phase==='pour'&&tilt>=.59){
      flight.emit('beer',bottlePose(tilt).mouth,dt*31.2,dt);
    }else if(phase==='settle'&&!flight.pending){
      target??=foam+Math.min(11,liquid*.14)+resumes*1.4;
      rest+=dt;
      foam+=(target-foam)*(1-Math.exp(-dt*5.5));
      if(rest>=.85&&liquid+foam<=recipe.capacity){
        if(liquid>0)finishPour();
        else{phase='ready';ready();}
      }
    }
  }

  function stepClip() {
    const clip=clips[phase];
    if(!clip||phase==='idle')return;
    const elapsed=(t-clipStart)*fps+1e-6;
    if(elapsed<clip.frames)return;
    if(phase==='sip'){
      if(isTap)startClip('sipReturn');
      else{phase='sipped';revealScore();}
    }else if(phase==='refuse'){
      phase='declined';readyAt=t;
      revealScore();
    }else if(phase==='food'){
      phase='foodHeld';
      controls('음식을 받았어요','쿠리만쥬가 양손으로 접시를 들고 있어요.','접시 내려놓기');
    }else if(phase==='sipReturn'){
      const {glass}=sample('sipReturn',clips.sipReturn.frames-1,restingServing());
      liquid=glass.liquid*recipe.capacity;foam=glass.foam*recipe.capacity;
      phase='served';
      if(isTap)revealScore();
      else served();
    }else{
      phase=previousPhase;
      if(phase==='ready')ready();
      else if(phase==='served')served();
      else revealPreviouslyDeclined();
    }
  }

  function advance(now) {
    if(now<=last)return;
    if(last)accumulated+=Math.min(.12,(now-last)/1000);
    last=now;
    while(accumulated>=simulationStep){
      step(simulationStep);
      accumulated-=simulationStep;
    }
  }

  function paint() {
    const clip=phase==='sipped'?'sip':phase==='foodHeld'?'food':clips[phase]?phase:'idle';
    const frame=phase==='sipped'||phase==='foodHeld'?clips[clip].frames-1:
      Math.floor((t-(clip==='idle'?readyAt:clipStart))*fps+1e-6);
    const scale=glassScale(), pourGlass=pouringPosition();
    const atTap=isTap&&(canUseTap()||phase==='spill');
    const tableGlass=glassOnCounter(glassOnTable,scale);
    let counterPosition=atTap?{...pourGlass,angle:glassAngle}:tableGlass;
    if(phase==='transfer'){
      const p=Math.min(1,(t-clipStart)/transferSeconds);
      const progress=p*p*(3-2*p);
      counterPosition={x:pourGlass.x+(tableGlass.x-pourGlass.x)*progress,y:tableGlass.y};
    }
    const segments=flight.segments(impactY(),pourGlass.x,pourGlass.y+glassRim*scale);
    const layers=isTap?draftLayers({mode:tapMode||(flight.pending?flight.kind:null),lever:tapTilt,time:t,spill:tapSpill,atTap,segments,glass:pourGlass,angle:glassAngle,scale}):
      pourLayers(bottle,{tilt,segments,spilled:review?.spilled});
    const surface={impact:flight.impact,kind:flight.kind,time:t};
    render(context,assets,clip,frame,{bar:true,counterGlass:true,counterPlate:true,counterPosition,
      serving:restingServing(),surface,zoom:pourZoom,...layers});
  }

  function frame(now) {
    advance(now);
    if(now-lastPaint>=paintInterval-.6){
      lastPaint=now;
      paint();
    }
    if(phase==='sipReturn'&&!sounded&&(t-clipStart)*fps+1e-6>=clips.sipReturn.events.release){
      sounded=true;
      playCheer();
    }
    animationFrame=requestAnimationFrame(frame);
  }

  function canPour(node) {
    if(node===extra)return phase==='awaitServe'&&!review.spilled;
    return phase==='ready'||(phase==='settle'&&action.getAttribute('aria-disabled')==='false');
  }

  function beginPour(id,node) {
    advance(performance.now());
    if(!assets||owner!==null||!canPour(node))return false;
    if(phase==='settle'||phase==='awaitServe'){resumes++;foam+=2;}
    review=null;
    owner=id;phase='pour';
    canvas.setAttribute('aria-label','카운터 위 잔에 맥주가 차오릅니다.');
    const toppingUp=node===extra;
    controls('맥주를 따르는 중','잔이 거의 차면 손을 떼세요.',
      toppingUp?'따르는 중…':'놓으면 멈춰요',toppingUp?'놓으면 멈춰요':'',toppingUp);
    tone(270,.12);
    return true;
  }

  function release(id) {
    if(!assets||owner===null||owner!==id)return;
    advance(performance.now());
    if(owner!==id||phase!=='pour')return;
    owner=null;phase='settle';rest=0;
    target=null;
    const low=liquid<75&&liquid+foam<83;
    controls('거품이 올라와요',low?'조금 더 따를 수 있어요.':'잠깐 기다려 주세요.',
      low?'꾹 눌러 더 따르기':'거품 기다리는 중…','',!low);
  }

  if(!isTap){
    for(const node of [canvas,action,extra]){
      node.onpointerdown=event=>{
        if(event.button!==0)return;
        pointerPour=null;
        if(!beginPour(event.pointerId,node))return;
        pointerPour=node;
        event.preventDefault();
        node.setPointerCapture(event.pointerId);
      };
      node.onpointerup=node.onpointercancel=node.onlostpointercapture=event=>release(event.pointerId);
      node.oncontextmenu=event=>event.preventDefault();
    }
    for(const node of [action,extra]){
      node.onkeydown=event=>{
        if(![' ','Enter'].includes(event.key))return;
        if(owner==='key'||canPour(node)){
          event.preventDefault();
          if(!event.repeat)beginPour('key',node);
        }
      };
      node.onkeyup=event=>{
        if([' ','Enter'].includes(event.key)&&owner==='key'){
          event.preventDefault();release('key');
          if(node===extra&&extra.hidden)action.focus();
        }
      };
    }
    const releaseOnBlur=()=>release(owner);
    window.addEventListener('blur',releaseOnBlur);
    disposeInput=()=>window.removeEventListener('blur',releaseOnBlur);
  }else{
    const [lever,beer,foamButton]=tapButtons;
    disposeInput=bindDraftInput({lever,beer,foam:foamButton,change:setTapMode,advance:()=>advance(performance.now())});
  }

  function wasPourClick(event,node) {
    if(pointerPour!==node||event.detail===0)return false;
    pointerPour=null;
    return true;
  }

  action.onclick=event=>{
    if(wasPourClick(event,action)||!assets||action.getAttribute('aria-disabled')==='true')return;
    if(phase==='awaitServe'){
      if(isTap){
        phase='transfer';clipStart=t;
        controls('잔을 건네는 중','따른 잔이 쿠리만쥬 쪽으로 움직여요.','잔 건네는 중…','',true);
      }else startClip(review.accepted?'sip':'refuse');
    }
    else if(phase==='served'&&isTap)advanceStage();
    else if(phase==='spill'||phase==='declined'||phase==='served'){
      reset();
      if(isTap)find('beer-pour').focus({preventScroll:true});
    }
    else if(phase==='sipped')startClip('sipReturn');
    else if(phase==='foodHeld')startClip('foodReturn');
  };

  extra.onclick=event=>{
    if(wasPourClick(event,extra)||!assets)return;
    if(phase==='awaitServe'&&(isTap||review.spilled)){
      reset();
      if(isTap)find('beer-pour').focus({preventScroll:true});
    }
    else if(!isTap&&(phase==='ready'||phase==='served'||phase==='declined')){
      previousPhase=phase;
      startClip('food');
    }
  };

  async function load(url) {
    const asset=new Image();
    asset.src='/assets/'+url;
    await asset.decode();
    return asset;
  }

  async function initialize(){
    try{
      const [idle,food,kya,bar,image]=await Promise.all([
        ...['idle','food','kya'].map(name=>load('motion/serving/'+name+'.webp')),
        load('scenes/counter.webp'),isTap?null:load('motion/references/06-Bottle.webp')
      ]);
      if(disposed)return;
      const createCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
      if(isTap)draftLayers=createDraftLayers(createCanvas);
      assets=prepareAssets({idle,food,kya,bar},createCanvas);
      bottle=image;
      action.disabled=false;
      ready();paint();animationFrame=requestAnimationFrame(frame);
    }catch{
      if(disposed)return;
      action.disabled=false;
      controls('그림을 불러오지 못했어요','연결을 확인하고 다시 시도해 주세요.','다시 불러오기');
      action.onclick=()=>location.reload();
    }
  }
  function resetClock(){
    last=0;
    accumulated=0;
    lastPaint=-Infinity;
  }
  document.addEventListener('visibilitychange',resetClock);
  initialize();
  return ()=>{
    disposed=true;
    cancelAnimationFrame(animationFrame);
    resize.disconnect();
    document.removeEventListener('visibilitychange',resetClock);
    disposeInput();
    root.removeEventListener('pointerup',startAudio);
    root.removeEventListener('keydown',startAudio);
    effectVolume.oninput=musicVolume.oninput=null;
    music.pause();
    if(audio)void audio.close().catch(()=>{});
    stageResult?.close();
  };
}
