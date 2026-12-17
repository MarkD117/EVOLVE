import {hue,TAU,mass} from './model'
type C=CanvasRenderingContext2D
export function oval(c:C,x:number,y:number,w:number,h:number,color:string|CanvasGradient,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fill()
}
export function line(c:C,x:number,y:number,X:number,Y:number,color:string,lw:number){
 c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=lw;c.stroke()
}
export function creature(c:C,g:number[],x:number,y:number,angle:number,scale:number,t:number,v=0,action='',quality=2){
 const h=hue(g),s=scale*(.48+.38*mass(g)),rest=action==='Resting'
 const tone=(l:number,a=1,d=0)=>`hsla(${h+d},87%,${l}%,${a})`
 const beat=t*(rest?2:4+v*5)+g[23]*40,wave=Math.sin(beat)
 if(s<5||quality===0&&s<12){
  oval(c,x+1,y+1,s*1.35,s*.8,'#00121ca6',angle)
  oval(c,x,y,s*1.25,s*.7,tone(65),angle)
  if(s>3)oval(c,x+Math.cos(angle)*s*.55,y+Math.sin(angle)*s*.55,s*.39,s*.32,'#f3ffff')
  return
 }
 c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
 const width=(.42+g[4]*.23+g[5]*.15)*(1+.036*Math.cos(t*3))
 const detail=s>14&&quality>0,full=s>28&&quality>1
 c.lineCap='round'
 oval(c,-.12,.15,1.27,width+.08,'#00131c70')
 if(detail||action==='Reproducing'){
  const halo=c.createRadialGradient(0,0,.2,0,0,1.65)
  halo.addColorStop(0,tone(56,.17+.18*g[22]));halo.addColorStop(1,tone(45,0))
  oval(c,0,0,1.65,1.65,halo)
 }
 if(action==='Reproducing')oval(c,0,0,1.26,.98,'#8effc15c')
 const tail=1+Math.floor(g[18]*5)
 for(let i=tail;i>=1;i--){
  const f=i/tail,tx=-.58-f*(.64+.65*g[18]),ty=Math.sin(beat-f*2.7)*f*.35
  if(i===tail){
   for(const side of [-1,1])oval(c,tx-.18,ty+side*.11,.43,.09+g[19]*.08,tone(65,.77,24),-side*.45+wave*.18)
  }
  oval(c,tx,ty,.49-f*.19,width*(1-f*.74),tone(36+f*20))
  oval(c,tx,ty-.04,.36-f*.23,width*.51*(1-f*.67),tone(76,.9))
 }
 for(const side of [-1,1]){
  const fins=g[19],legs=1+Math.round(g[20]*3)
  for(let i=0;i<legs;i++){
   const px=.38-i*.31,py=side*width*.69,dy=side*(width+.17+g[20]*.34)
   const kick=.2*Math.sin(beat+i*1.8)*side
   if(g[20]>.45){
    line(c,px,py,px-.16+kick,dy,tone(54),.082)
    line(c,px-.16+kick,dy,px-.4+kick,dy+side*.08,tone(75),.057)
    oval(c,px-.4+kick,dy+side*.08,.083,.05,tone(85))
   }
   if(i<2&&fins>.16){
    c.save();c.translate(px,py);c.rotate(side*(.33+.21*wave))
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.36,side*.26,-.1,side*(.35+fins),-.84-fins*.47,side*(.43+fins*.46));c.quadraticCurveTo(-.52,side*.36,-.38,0)
    c.fillStyle=tone(60,.62,28);c.fill();c.strokeStyle=tone(78,.82);c.lineWidth=.025;c.stroke()
    if(full)for(let k=0;k<4;k++)line(c,-.1,0,-.39-.13*k,side*(.36+fins*.37),tone(89,.42),.012)
    c.restore()
   }
  }
  if(detail){
   const len=.34+.78*g[10]
   c.beginPath();c.moveTo(.57,side*.2);c.quadraticCurveTo(.91,side*.69,1+len*.6,side*(len*.58+wave*.09));c.strokeStyle=tone(76,.84);c.lineWidth=.028;c.stroke()
   oval(c,1+len*.6,side*(len*.58+wave*.09),.052,.052,tone(86))
   if(g[21]>.44)for(let k=0;k<3;k++){
    const sx=.15-.32*k
    c.fillStyle=tone(79);c.beginPath();c.moveTo(sx+.15,side*width*.68);c.lineTo(sx-.29,side*width*(1+g[21]*.55));c.lineTo(sx-.15,side*width*.68);c.fill()
   }
  }
 }
 const shell=c.createLinearGradient(0,-width,0,width)
 shell.addColorStop(0,tone(82));shell.addColorStop(.26,tone(62));shell.addColorStop(.66,tone(42));shell.addColorStop(1,tone(22))
 oval(c,-.12,0,1.13,width,shell)
 for(let k=0;k<(detail?5:3);k++){
  const px=.36-k*.285,l=width*(1-.09*k)
  if(g[4]>.52)oval(c,px,0,.28,l,shell)
  for(const side of [-1,1])oval(c,px,side*l*.55,.054+.093*g[23],.078,tone(80,.94,55*g[23]))
  oval(c,px,0,.125,.043+.065*g[22],tone(88,.93))
 }
 const strike=action==='Attacking',mouth=action==='Feeding'?.08*Math.sin(t*18):strike?.24:0
 oval(c,.66+mouth,0,.56,width*.84,shell)
 oval(c,1.13+mouth,0,.111,.15,strike?'#ff8b67':tone(77))
 for(const side of [-1,1]){
  const ex=.89+mouth,ey=side*width*.51
  oval(c,ex,ey,.2,.16,tone(86))
  oval(c,ex,ey,.153,rest?.032:.144,'#021526')
  if(!rest)oval(c,ex+.042,ey-.047,.055,.05,'white')
  if(g[21]>.72||strike)line(c,1.01+mouth,side*.17,1.46+mouth,side*.08,'#fff1c8',.07)
 }
 c.restore()
}
