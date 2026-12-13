export interface NpcWorkMotion {
  cycle: number; leftArm: number; rightArm: number; leftElbow: number; rightElbow: number;
  torsoLean: number; torsoTwist: number; headPitch: number; headYaw: number; weightShift: number; impact: number;
}
type MotionStyle='field'|'decorticate'|'haul'|'mason'|'mill'|'paper'|'textile'|'bake'|'service'|'herbal'|'general';
const STYLE:Readonly<Record<string,MotionStyle>>={cultivateur:'field',teilleur:'decorticate',carrier:'haul',macon:'mason',meunier:'mill',pressier:'mill',papetier:'paper',fileuse:'textile',tisserand:'textile',cordier:'textile',tailleur:'textile',boulanger:'bake',tavernier:'service',marchand:'service',herboriste:'herbal',artisan:'mason'};
const PERIOD:Readonly<Record<MotionStyle,number>>={field:3.2,decorticate:2.35,haul:3.8,mason:1.9,mill:2.8,paper:3.4,textile:1.65,bake:2.6,service:3.1,herbal:2.45,general:2.4};
const TAU=Math.PI*2;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
function pulse(phase:number,center:number,width:number){const d=Math.abs(((phase-center+.5+1)%1)-.5);const t=clamp(1-d/width,0,1);return t*t*(3-2*t);}
export function createNpcWorkMotionBuffer():NpcWorkMotion{return {cycle:0,leftArm:0,rightArm:0,leftElbow:.1,rightElbow:.1,torsoLean:0,torsoTwist:0,headPitch:0,headYaw:0,weightShift:0,impact:0};}
/** Deterministic work pose; optional output buffer prevents one allocation per avatar/frame. */
export function getNpcWorkMotion(profession:string,elapsedSeconds:number,seedPhase=0,output?:NpcWorkMotion):NpcWorkMotion{
 const style=STYLE[profession]??'general';const period=PERIOD[style];const time=Number.isFinite(elapsedSeconds)?Math.max(0,elapsedSeconds):0;const offset=Number.isFinite(seedPhase)?seedPhase:0;
 const cycle=((time/period+offset/TAU)%1+1)%1;const a=cycle*TAU;const sin=Math.sin(a);const cos=Math.cos(a);const reach=Math.sin(a*.5);const strike=pulse(cycle,.72,.11);const recover=pulse(cycle,.94,.12);
 let la=0,ra=0,le=.12,re=.12,lean=0,twist=0,hp=-.025,hy=0,weight=0,impact=0;
 switch(style){
  case 'field':la=-.24+Math.max(0,sin)*.52;ra=-.18+Math.max(0,-sin)*.46;le=.18+Math.max(0,sin)*.44;re=.16+Math.max(0,-sin)*.38;lean=-.12-Math.max(0,-sin)*.12+recover*.08;twist=cos*.055;hp=-.12-Math.max(0,-sin)*.08;weight=cos*.035;break;
  case 'decorticate':la=-.12+reach*.23;ra=.08-reach*.31;le=.2+Math.max(0,sin)*.24;re=.22+Math.max(0,-sin)*.3;lean=-.075-Math.max(0,sin)*.04;twist=sin*.08;hp=-.09;break;
  case 'haul':la=-.28+strike*.62-recover*.12;ra=-.23+strike*.55-recover*.1;le=.22+strike*.28;re=.22+strike*.28;lean=-.11+strike*.12;weight=sin*.055;impact=strike*.35;break;
  case 'mason':la=-.18+Math.max(0,sin)*.18;ra=-.24-strike*.52+recover*.12;le=.28;re=.18+strike*.36;lean=-.035-strike*.08+recover*.035;twist=-strike*.055;hp=-.1-strike*.045;impact=strike;break;
  case 'mill':la=.02+sin*.2;ra=-.03-sin*.24;le=.18+Math.max(0,cos)*.2;re=.18+Math.max(0,-cos)*.2;twist=sin*.11;hy=cos*.08;break;
  case 'paper':la=-.08-Math.max(0,sin)*.28;ra=-.08-Math.max(0,sin)*.25;le=.16+Math.max(0,sin)*.24;re=.16+Math.max(0,sin)*.2;lean=-.04-Math.max(0,sin)*.075;hp=-.14;impact=pulse(cycle,.52,.14)*.25;break;
  case 'textile':la=.035+sin*.12;ra=-.035-sin*.12;le=.24+Math.max(0,cos)*.12;re=.24+Math.max(0,-cos)*.12;lean=-.045;hp=-.08+Math.sin(a*2)*.018;hy=Math.sin(a*.5)*.045;break;
  case 'bake':la=-.12+sin*.16;ra=-.12-sin*.16;le=.2+Math.max(0,sin)*.2;re=.2+Math.max(0,-sin)*.2;lean=-.085;twist=sin*.05;hp=-.12;break;
  case 'service':la=.02+Math.max(0,sin)*.22;ra=-.04-Math.max(0,-sin)*.16;le=.16+Math.max(0,sin)*.15;re=.16+Math.max(0,-sin)*.12;twist=sin*.07;hy=Math.sin(a*.5)*.19;weight=sin*.025;break;
  case 'herbal':la=-.05+sin*.12;ra=-.12+cos*.16;le=.22+Math.max(0,sin)*.14;re=.2+Math.max(0,cos)*.15;twist=sin*.045;hp=-.11+Math.sin(a*.5)*.025;break;
  default:la=sin*.08;ra=-sin*.08;le=.14;re=.14;hy=cos*.055;
 }
 const pose=output??createNpcWorkMotionBuffer();pose.cycle=cycle;pose.leftArm=clamp(la,-.8,.8);pose.rightArm=clamp(ra,-.8,.8);pose.leftElbow=clamp(le,0,.9);pose.rightElbow=clamp(re,0,.9);pose.torsoLean=clamp(lean,-.35,.2);pose.torsoTwist=clamp(twist,-.25,.25);pose.headPitch=clamp(hp,-.35,.15);pose.headYaw=clamp(hy,-.3,.3);pose.weightShift=clamp(weight,-.12,.12);pose.impact=clamp(impact,0,1);return pose;
}
export function getNpcWorkCycleSeconds(profession:string):number{return PERIOD[STYLE[profession]??'general'];}
