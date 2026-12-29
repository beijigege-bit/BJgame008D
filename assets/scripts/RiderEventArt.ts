// All atlases use the same 3 x 3 layout. Keep these decisions independent of
// the event RNG: rendering a second time must not reroll the outcome.
type Cell={atlas:string,tile:number};
function cell(atlas:string,tile:number):Cell{return {atlas,tile}}
const traffic=(tile:number)=>cell('PlotTraffic',tile);
const end=(tile:number)=>cell('PlotTrafficEnd',tile);
const gate=(tile:number)=>cell('PlotGate',tile);
const flash=(tile:number)=>cell('PlotRoadFlash',tile);
const gates=['guard','reader','mic','pass','shift','directory'];
const roads=['signal','zebra','turn','door','driver','police'];
type Result={cash?:number;visual?:string;safeChoice?:boolean;violation?:boolean;loss?:number};
export function eventArt(id:string,result?:Result,choice=0):Cell{
 if(id.startsWith('TRAFFIC_')){
  const kind=id.slice(8),slot=roads.indexOf(kind);
  if(slot<0)throw Error('Unknown traffic art: '+kind);
  if(!result||kind==='police')return traffic(slot);
  const bad=result.safeChoice===false||!!result.violation;
  const paid=(result.cash??0)>0;
  switch(kind){
   case 'signal':return end(bad?1:0);
   case 'zebra':return end(bad?3:2);
   case 'turn':return traffic(paid?8:bad?7:6);
   case 'door':return end(bad?5:4);
   case 'driver':return end(paid?7:choice===1?8:6);
  }
 }
 const v=result?.visual;
 if(id.startsWith('GATE_')){
  const slot=gates.indexOf(id.slice(5));
  if(slot<0)throw Error('Unknown gate art: '+id);
  if(!result)return gate(slot);
  if(v==='claim'||(result.cash??0)<0)return flash(5);
  if(v==='spill'||(result.loss??0)>0)return flash(6);
  if(v==='delay')return gate(7);
  return gate(v==='tip'||v==='twist'?8:6);
 }
 if(result){
  if(v==='claim'&&id==='COLLISION_BOX')return flash(7);
  if(v==='claim'&&id==='COLLISION_DUCK')return flash(8);
  return cell('PlotReveal',v==='elderClaim'?4:v==='elderRun'?5:v==='claim'?3:v==='spill'?2:v==='delay'?(id==='COLLISION_DUCK'?7:1):v==='tip'?8:id==='COLLISION_BOX'?6:id==='COLLISION_DUCK'?7:v==='twist'?8:0);
 }
 const slot=id==='ELDER'?15:id==='COLLISION_BOX'?16:id==='COLLISION_DUCK'?17:Number(id.slice(1))-1;
 if(!Number.isInteger(slot)||slot<0||slot>17)throw Error('Unknown event art: '+id);
 return cell(slot<9?'PlotSetupA':'PlotSetupB',slot%9);
}
export function roadFlashArt(kind:string,blocked:boolean){
 if(kind==='football')return flash(blocked?1:0);
 if(kind==='tipsy')return flash(blocked?3:2);
 if(kind==='motor')return flash(4);
 return undefined;
}
