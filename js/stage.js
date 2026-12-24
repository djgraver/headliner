// Dresses the stage: amps, cords, Afghan carpets and the clutter of a working band.
// Stage space: +X is the player's side, -Z is the crowd. Amps face the crowd.
import * as G from './gear.js';
const PI=Math.PI,R=(a,b)=>a+Math.random()*(b-a);
export function dress(v,add){
 const{id,w,front:fz,back:bz,px,riser,dz}=v,big=id=='arena'||id=='dome',at=(o,x,z,ry=PI,y=0)=>{o.position.set(x,y,z);o.rotation.y=ry;add(o);return o};
 // where each amp stands, so the cords know where to go
 let gA,bA;
 if(id=='pub'){
  gA=[1.5,bz-.34];at(G.weld(G.combo({style:'tweed',cl:'gold',cols:1,w:.56,h:.46})),gA[0],gA[1],PI+.12);at(G.weld(G.combo({})),2.22,bz-.36,PI+.22);
  bA=[-1.72,bz-.34];at(G.bassRig(1),bA[0],bA[1],PI-.14);at(G.guitarStand(0xd8b36a),-2.36,bz-.4,PI-.4);
  add(G.rug(2.35,1.85,0,.04,0,1.2),G.rug(2.3,1.5,1,-.06,-.15,-.42,.012),G.rug(1.7,1.15,2,.2,1.75,.25,.018),G.rug(1.6,1.1,3,-.16,-1.8,.2,.018));
 }else if(id=='bar'){
  gA=[2.05,bz-.4];at(G.stack({style:'black',cl:'salt'}),gA[0],gA[1],PI+.1);at(G.weld(G.combo({style:'oxblood',cl:'gold'})),2.95,bz-.45,PI+.28);
  bA=[-2.1,bz-.42];at(G.bassRig(),bA[0],bA[1],PI-.1);at(G.guitarStand(0x1f4a43),-2.9,bz-.55,PI-.35);at(G.guitarStand(0xd8b36a),-3.4,bz-.75,PI-.5);
  add(G.rug(2.9,2.2,0,-.03,0,1.75),G.rug(2.6,1.7,1,.07,.05,-.35,.012),G.rug(2.1,1.4,2,-.16,2.05,.35,.018),G.rug(2.1,1.4,3,.13,-2.05,.3,.018),G.rug(1.5,1,1,.5,2.95,1.6,.012));
 }else{
  const z=v.back*.5+(big?1.15:1.35),n=big?(id=='dome'?5:4):3,x0=2.25;gA=[x0+.1,z];bA=[-x0-.1,z];
  for(let i=0;i<n;i++){const x=x0+i*.84;at(G.stack({style:i%3==1&&id=='hall'?'oxblood':'black',cl:i%3==1&&id=='hall'?'gold':'salt'}),x,z+i*.09,PI+.05*i);if(i<n-1||n<4)at(G.bassRig(),-x,z+i*.09,PI-.05*i);else at(G.stack({}),-x,z+i*.09,PI-.05*i)}
  at(G.weld(G.combo({style:'tweed',cl:'gold',cols:1,w:.56,h:.46})),x0+.6,z-.95,PI+.2);at(G.guitarStand(0xd8b36a),x0+n*.84+.1,z-.3,PI+.4);at(G.guitarStand(0x14233f),x0+n*.84+.6,z-.6,PI+.5);at(G.guitarStand(0x7a2f16,true),-x0-n*.84-.1,z-.3,PI-.4);
  add(G.rug(2.9,2.3,0,0,0,v.dz-.35,riser+.007),G.rug(3.2,2.1,1,.05,-.1,-.45),G.rug(2.6,1.7,2,-.12,px+.2,.35,.013),G.rug(2.6,1.7,3,.1,-px-.25,.3,.013),G.rug(2.2,1.4,3,.38,1.75,1.65,.019),G.rug(2.2,1.4,2,-.3,-1.85,1.6,.019));
  if(big){add(G.rug(2.6,1.7,1,.2,px+2.6,-.3,.007),G.rug(2.6,1.7,0,-.24,-px-2.7,-.2,.007),G.rug(2.4,1.6,0,.12,px+1.9,1.5,.007),G.rug(2.4,1.6,1,-.1,-px-1.9,1.5,.007))}
  for(let i=0;i<(big?4:2);i++)at(G.flightCase(R(.7,1),R(.4,.75),.55,['NIGHT SHIFT','FRAGILE','DRUMS','CABLES'][i]),(i%2?-1:1)*(w/2-.9-Math.floor(i/2)*1.05),v.back-(big?2.4:.9)-R(0,.3),PI+R(-.2,.2));
 }
 // microphones on the amps
 for(const[a,s]of[[gA,1],[bA,-1]]){const m=G.mic57(.36,.16);at(m,a[0]+s*.12,a[1]-.62,0)}
 // vocal mics, monitors, pedals
 for(const x of[-px,0,px]){const m=G.weld(G.wedge());at(m,x,fz+.42,0)}
 const pz=id=='pub'?-.45:fz+.85,pX=px+(id=='pub'?.62:.42);at(G.weld(G.pedals()),pX,pz);const bp=[-px-.55,pz+.1];{const t=G.weld(G.pedals());t.scale.set(.5,.9,.9);at(t,...bp)}
 for(const x of[-px,px]){const s=G.micStand(1.42,0);s.position.set(x+(x>0?-.62:.55),0,fz+.95);const m=G.mic();m.position.set(0,1.44,.03);m.rotation.x=.9;s.add(m);add(G.weld(s))}
 // cords: every one goes from something to something
 const C=[],d=(a,b,o)=>C.push(G.drop(a,b,o)),red=0x7a1512,tw=0x9a7a3a,blue=0x1b3566,yy=id=='pub'?.026:.021;
 d([px+.18,.42],[pX+.28,pz+.05],{loops:2,c:red,size:.17,y:yy});d([pX-.28,pz+.02],[gA[0]-.1,gA[1]-.25],{loops:2,c:tw,size:.24,y:yy});
 d([-px-.25,.42],[bp[0]-.14,bp[1]+.03],{loops:1,size:.2,y:yy});d([bp[0]+.14,bp[1]],[bA[0]+.1,bA[1]-.28],{loops:2,c:blue,size:.22,y:yy});
 const box=[-.55,fz+.3];at(G.clutter('snake'),box[0],box[1],.2);d([.13,fz+.8],[box[0]+.1,box[1]+.1],{loops:1,size:.14,y:yy});d([-px+.55,fz+.95],[box[0]-.1,box[1]+.1],{loops:1,size:.2,y:yy});d([px-.62,fz+.95],[box[0]+.15,box[1]+.05],{loops:1,size:.22,y:yy});
 d([.17,dz-1.36],[box[0],box[1]+.14],{loops:1,size:.2,y:yy+.004});d([gA[0]+.12,gA[1]-.66],[.7,dz-1.5],{loops:1,size:.17,y:yy});d([bA[0]-.12,bA[1]-.66],[-.75,dz-1.55],{loops:1,size:.17,y:yy});
 for(const[a,s]of[[gA,1],[bA,-1]]){const p=[a[0]+s*.75,a[1]-.45];at(G.clutter('power'),p[0],p[1],s*.5);d([p[0],p[1]],[a[0]+s*.25,a[1]-.1],{loops:1,size:.12});d([p[0]+s*.15,p[1]],[s*(w/2-.1),bz-.2],{loops:2,size:.2})}
 for(const x of[-px,0,px])d([x+.3,fz+.5],[x+(x<0?-1.1:1.1),fz+.18],{loops:0});
 if(id!='pub')for(let i=0;i<(big?9:4);i++)d([R(-w/2+.6,w/2-.6),R(0,bz-1)],[R(-w/2+.6,w/2-.6),R(0,bz-1)],{loops:1+i%2,size:.22,c:i%4==1?tw:0x0b0b0c,y:yy+.003});
 C.push(G.coilUp(px+1.05>w/2-.2?w/2-.4:px+1.05,pz+.55,.15),G.coilUp(-px-.95,pz+.7,.13,red),G.coilUp(gA[0]+.55,gA[1]-.75,.16,tw));if(big)C.push(G.coilUp(px+2.2,1.2,.18),G.coilUp(-px-2.4,1.1,.17,blue));
 const cords=G.group();cords.add(...C);add(G.weld(cords));
 at(G.clutter('list'),px-.35,fz+.62,.1);at(G.clutter('list'),.32,fz+.7,-.15);at(G.clutter('water'),px+.35,fz+.32,0);at(G.clutter('water'),-.62,dz-1.15<.6?.75:dz-1.2,0,riser);at(G.clutter('towel'),gA[0]-.05,gA[1],.2,id=='pub'?.51:id=='bar'?1.84:1.84);
}
