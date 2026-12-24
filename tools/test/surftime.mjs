// How often does someone crowd surf in an hour of playing?
import {Surfer} from '../../js/surf.js';
const s=new Surfer({ch:[1],inst(){}},{add(){},remove(){}});let on=0,T=0,L=[];s.start=function(){this.on=true;on=30;L.push(T)};for(;T<3600;T+=.1){if(s.on&&(on-=.1)<0)s.on=false;s.tick(.1,1,.6,{})}
console.log('first at',Math.round(L[0])+'s, then gaps in minutes',L.slice(1).map((t,i)=>((t-L[i])/60).toFixed(1)).join(' '));
