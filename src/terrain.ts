import {random,hash,clamp,index} from './model'
import type {Scene} from './protocol'
import {oval,line} from './organism'
const colours=['#357457','#164b40','#be9053','#536465','#0b5164','#187f8a','#376457','#aacad1','#c4b376','#673f43','#192330']
export function backdrop(scene:Scene,quality:number){
 const n=scene.config.size,k=quality===0?8:quality===1?13:19
 const canvas=document.createElement('canvas'),s=canvas.width=canvas.height=n*k
 const c=canvas.getContext('2d')!,rng={rng:hash(scene.config.seed)},r=()=>random(rng)
 const tex=document.createElement('canvas');tex.width=tex.height=n
 const tc=tex.getContext('2d')!
 for(let i=0;i<n*n;i++){
  tc.fillStyle=colours[scene.tile[i]];tc.fillRect(i%n,Math.floor(i/n),1,1)
 }
 c.drawImage(tex,0,0,s,s)
 // Warp interpolated biome borders and apply multiscale relief and grain.
 const pic=c.getImageData(0,0,s,s),data=pic.data,copy=data.slice(),a=new Float32Array(s),b=a.slice()
 for(let x=0;x<s;x++){a[x]=Math.sin(x*.31/k)+.48*Math.sin(x*2.3/k);b[x]=Math.sin(x*4.8/k)}
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){
  const i=(y*s+x)*4,u=clamp(x+Math.round(k*(a[y]*.23+b[x]*.08)),0,s-1),v=clamp(y+Math.round(k*(a[x]*.22+b[y]*.07)),0,s-1),j=(v*s+u)*4
  const shade=.96+(r()-.5)*.13+.065*(a[y]+a[x])+.04*b[x]*b[y]
  for(let chan=0;chan<3;chan++)data[i+chan]=copy[j+chan]*shade
 }
 c.putImageData(pic,0,0)
 c.scale(k,k)
 for(let i=0;i<n*n;i++){
  const x=i%n+r(),y=Math.floor(i/n)+r(),t=scene.tile[i],water=t===4||t===5
  if(water){
   const edge=[1,-1,n,-n].some(d=>scene.tile[i+d]!==4&&scene.tile[i+d]!==5)
   if(edge)oval(c,x,y,.75,.49,'#48ead436')
   if(r()<.4)oval(c,x,y,.14+r()*.49,.025,'#82fff53a')
   continue
  }
  if(t===3||t===7||t===9||t===10||r()<.032){
   const z=t===3||t===10?.4+r()*.57:.12+r()*.43
   oval(c,x+.11,y+.16,z*1.2,z*.78,'#061b2059')
   c.fillStyle=t===7?'#d7e9ed':t===9?'#422e39':'#33464c'
   c.beginPath();c.moveTo(x-z,y);c.lineTo(x-z*.25,y-z);c.lineTo(x+z,y+.1);c.lineTo(x,y+z*.44);c.fill()
   c.fillStyle=t===7?'#abd0da':t===9?'#ce5742':'#819899'
   c.beginPath();c.moveTo(x-z,y);c.lineTo(x-z*.25,y-z);c.lineTo(x+.05,y-z*.52);c.lineTo(x-.36*z,y-.1);c.fill()
   if(t===9)line(c,x,y,x-.19,y+.22,'#ffa24f',.053)
  }else if(t===1||((t===0||t===6)&&r()<.14)){
   const z=(t===1?.36:.18)+r()*.46
   oval(c,x+.12,y+.23,z*1.14,z,'#041d23a3')
   for(let j=0;j<6;j++){
    const u=x+(r()-.5)*z,v=y+(r()-.5)*z
    oval(c,u,v,z*.62,z*.54,t===1?'#103c32':'#20583f')
    oval(c,u-.04,v-.1,z*.51,z*.42,j%2?'#256443':'#347850')
    oval(c,u-.13,v-.22,z*.29,z*.18,'#70a853a6')
   }
  }else{
   for(let j=0;j<4;j++)oval(c,x+r()-.5,y+r()-.5,.015+r()*.049,.023+r()*.12,j%2?'#041f323d':'#ebf39845',.5)
  }
 }
 if(scene.config.scenario==='Alien World'){
  c.filter='hue-rotate(134deg)';c.setTransform(1,0,0,1,0,0);c.drawImage(canvas,0,0)
 }
 return canvas
}
