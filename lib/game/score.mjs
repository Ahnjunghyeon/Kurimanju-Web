export const recipe = {liquid: 81, top: 98, capacity: 100};
export const draftRecipe = {liquid: 80, top: 98, capacity: 100};
export const tastingScore = 90;

export function judgePour(amount, foam, target=recipe, spilled=amount+foam>target.capacity) {
  const retainedFoam=Math.min(foam,Math.max(0,target.capacity-amount));
  const idealFoam=target.top-target.liquid;
  const beerFit=Math.max(0,1-Math.abs(amount-target.liquid)/55);
  const foamFit=Math.max(0,1-Math.abs(retainedFoam-idealFoam)/idealFoam);
  const penalty=spilled?.8:1;
  const beerPoints=Math.max(amount>0?1:0,Math.round(60*beerFit*penalty));
  const foamPoints=Math.round(40*foamFit*penalty);
  const score=beerPoints+foamPoints;
  const accepted=score>=tastingScore;
  let reason;
  if(spilled)reason='spill';
  else if(!accepted){
    if(60-beerPoints>=40-foamPoints)reason=amount<target.liquid?'short':'heavy';
    else reason=retainedFoam<idealFoam?'thin':'froth';
  }
  return {beerPoints,foamPoints,score,accepted,reason,spilled};
}
