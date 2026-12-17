import {type Brush,habitat,HZ,TAU,clamp,daylight,index,hue} from './model'
import {distance} from './genetics'
import type {Scene,Actor,Command} from './protocol'
import {creature,oval,line} from './organism'
import {backdrop} from './terrain'
export class View{
 scene?:Scene;map?:HTMLCanvasElement;mini?:HTMLCanvasElement
 x=0;y=0;z=25;tx=0;ty=0;tz=25;follow=false;senses=false;layer='Natural';quality=2;id=0;brush?:Brush
 fps=0;keys=new Set<string>();cursor=[0,0];drag?:number[];lastPaint=0
 private previous=new Map<number,Actor>();private received=0;private last=0;private drawn=0;private elapsed=0;private refreshed=0;private rev=0;private raf=0;private overlay?:HTMLCanvasElement
 constructor(public canvas:HTMLCanvasElement,private send:(m:Command)=>void,private choose:(id:number)=>void){
  canvas.onwheel=e=>{e.preventDefault();this.zoom(Math.exp(-e.deltaY*.00125),e.clientX,e.clientY)}
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
   this.cursor=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
   if(this.brush&&e.button===0){this.paint();return}
   this.drag=[...this.cursor,...this.cursor]
  }
  canvas.onpointermove=e=>{
   const [x,y]=this.cursor=[e.clientX,e.clientY]
   if(this.drag){this.tx+=(this.drag[0]-x)/this.z;this.ty+=(this.drag[1]-y)/this.z;this.drag[0]=x;this.drag[1]=y;this.follow=false}
   else if(e.buttons===1&&this.brush&&performance.now()-this.lastPaint>85&&['Terrain','Lake','River','Forest','Barrier','Food','Clear','Warm','Cool'].includes(this.brush.tool))this.paint()
  }
  canvas.onpointerup=e=>{
   if(this.drag&&e.button===0&&Math.hypot(e.clientX-this.drag[2],e.clientY-this.drag[3])<5){
    const [x,y]=this.world()
    let near=Math.max(1.25,15/this.z),id=0
    for(const a of this.scene?.people||[]){const d=Math.hypot(a.x-x,a.y-y);if(d<near){near=d;id=a.id}}
    this.choose(id)
   }
   this.drag=undefined
  }
  canvas.onpointercancel=()=>this.drag=undefined
  this.raf=requestAnimationFrame(this.draw)
 }
 stop(){cancelAnimationFrame(this.raf)}
 world(){return [this.x+(this.cursor[0]-innerWidth/2)/this.z,this.y+(this.cursor[1]-innerHeight/2)/this.z]}
 paint(){
  const [x,y]=this.world(),n=this.scene?.config.size||0
  if(this.brush&&x>=0&&y>=0&&x<n&&y<n)this.send({type:'brush',brush:this.brush,x,y})
  this.lastPaint=performance.now()
 }
 get fit(){return Math.min(innerWidth,innerHeight)*.92/(this.scene?.config.size||112)}
 zoom(f:number,x=innerWidth/2,y=innerHeight/2){
  const next=clamp(this.tz*f,this.fit,145)
  this.tx+=(x-innerWidth/2)*(1/this.tz-1/next);this.ty+=(y-innerHeight/2)*(1/this.tz-1/next);this.tz=next
 }
 home(){this.follow=false;this.tx=this.ty=(this.scene?.config.size||112)/2;this.tz=this.fit}
 focus(x:number,y:number){this.tx=x;this.ty=y;this.tz=Math.max(27,this.tz);this.follow=false}
 update(s:Scene,reset:boolean){
  if(reset){
   this.previous.clear();this.map=undefined;this.home();this.id=0;this.layer='Natural';this.brush=undefined
   this.x=this.tx;this.y=this.ty;this.z=this.tz=clamp(innerWidth/53,18,34)
  }else if(this.scene&&s.tick!==this.scene.tick){
   this.previous.clear();for(const a of this.scene.people)this.previous.set(a.id,a)
  }
  this.scene=s;this.received=performance.now()
  if(!this.map||this.rev!==s.revision&&(this.received-this.refreshed>8000||this.brush||!s.speed))this.refresh()
  if(s.tick%4===0||!s.speed)this.overlay=undefined
 }
 refresh(){if(this.scene){this.map=backdrop(this.scene,this.quality);this.rev=this.scene.revision;this.refreshed=performance.now()}}
 heatmap(s:Scene){
  const n=s.config.size,map=document.createElement('canvas');map.width=map.height=n
  const c=map.getContext('2d')!,buckets=new Map<number,Actor[]>()
  for(const a of s.people){const k=index(n,a.x,a.y);const b=buckets.get(k)||[];b.push(a);buckets.set(k,b)}
  for(let i=0;i<n*n;i++){
   let f=0,h=0
   if(this.layer==='Temperature'){f=clamp((habitat[s.tile[i]][0]+s.heat[i]+s.offset+15)/65);h=225-f*225;f=.9}
   if(this.layer==='Food')f=(s.stock[i]+s.carrion[i])*.7
   if(this.layer==='Deaths')f=s.deaths[i]*.32
   if(this.layer==='Movement')f=s.traffic[i]*.06
   if(this.layer==='Species'||this.layer==='Population'||this.layer==='Diversity'){
    const list=buckets.get(i)
    if(!list)continue
    h=this.layer==='Species'?hue(s.species.find(v=>v.id===list[0].sid)?.g||list[0].g):178
    f=list.length*.62
    if(this.layer==='Diversity'){
     let sum=0,count=0
     for(const d of [1,-1,0,n,-n])for(const a of buckets.get(i+d)||[]){
      if(a.id!==list[0].id){sum+=distance(a.g,list[0].g);count++}
     }
     f=sum/(count||1)*3;h=290
    }
   }else if(this.layer!=='Temperature')h=this.layer==='Deaths'?3:this.layer==='Food'?95:40
   if(f>0){c.fillStyle=`hsla(${h},100%,60%,${clamp(f)})`;c.fillRect(i%n,Math.floor(i/n),1,1)}
  }
  return map
 }
 private draw=(now:number)=>{
  this.raf=requestAnimationFrame(this.draw)
  const s=this.scene,map=this.map
  if(!s||!map||document.hidden)return
  const dt=Math.max(0,now-this.last)
  if(dt<(s.speed>=10?31:0))return
  this.last=now;this.drawn++;this.elapsed+=dt
  if(this.elapsed>1000){this.fps=Math.round(1000*this.drawn/this.elapsed);this.elapsed=this.drawn=0}
  const w=innerWidth,h=innerHeight,q=this.quality,p=q===2?Math.min(devicePixelRatio,1.6):1,t=now/1000,n=s.config.size,c=this.canvas.getContext('2d')!
  if(this.canvas.width!==Math.round(w*p)||this.canvas.height!==Math.round(h*p)){this.canvas.width=Math.round(w*p);this.canvas.height=Math.round(h*p)}
  c.setTransform(p,0,0,p,0,0);c.fillStyle='#061219';c.fillRect(0,0,w,h)
  const dx=Number(this.keys.has('d'))-Number(this.keys.has('a')),dy=Number(this.keys.has('s'))-Number(this.keys.has('w'))
  if(dx||dy){this.follow=false;this.tx+=dx*Math.min(dt,50)*.63/this.z;this.ty+=dy*Math.min(dt,50)*.63/this.z}
  const sel=s.selected
  if(this.follow&&sel){this.tx=sel.x;this.ty=sel.y}
  const alpha=1-Math.exp(-dt*.014)
  this.tz=Math.max(this.fit,this.tz)
  this.z+=(this.tz-this.z)*alpha
  const z=this.z
  const cx=Math.min(n/2,w*.4/z),cy=Math.min(n/2,h*.4/z)
  this.tx=clamp(this.tx,cx,n-cx);this.ty=clamp(this.ty,cy,n-cy)
  this.x+=(this.tx-this.x)*alpha;this.y+=(this.ty-this.y)*alpha
  const X=w/2-this.x*z,Y=h/2-this.y*z
  c.save();c.beginPath();c.rect(X,Y,n*z,n*z);c.clip();c.drawImage(map,X,Y,n*z,n*z)
  c.fillStyle=`rgba(1,12,32,${.15+.34*(1-daylight(s.tick))})`;c.fillRect(0,0,w,h)
  if(this.layer!=='Natural'){
   this.overlay??=this.heatmap(s)
   c.fillStyle='#001523a3';c.fillRect(0,0,w,h);c.drawImage(this.overlay,X,Y,n*z,n*z)
  }
  const visible=(x:number,y:number)=>x>-3*z&&x<w+3*z&&y>-3*z&&y<h+3*z
  const left=Math.max(0,Math.floor(-X/z)),right=Math.min(n,Math.ceil((w-X)/z))
  for(let b=Math.max(0,Math.floor(-Y/z));b<Math.min(n,(h-Y)/z);b++)for(let a=left;a<right;a++){
   const i=a+b*n,k=s.tile[i],x=X+(a+.5)*z,y=Y+(b+.5)*z
   if(s.flame[i])oval(c,x,y,.43*z,(.5+.2*Math.sin(i+t*13))*z,'#ff7b32df')
   if(z<10||!q)continue
   const phase=Math.sin(t*1.6+i*37)
   if((k===4||k===5)&&i%3===0)line(c,x-z*.3,y+phase*2,x+z*.3,y+phase*2,'#8fe7ff5f',1)
   if(k===1||k===0&&i%3===1)oval(c,x+.2*z,y+.14*z,.044*z,.17*z,'#8bcd7957',phase*.38)
   if(s.stock[i]>.36&&i%5===0){
    const r=clamp(s.stock[i]*.09*z,1,7)
    oval(c,x,y,r*1.65,r*1.65,'#c7ff9f20');oval(c,x,y,r*.64,r*.75,'#e1ff9dc9')
   }
   if(s.carrion[i]>.08)oval(c,x,y,z*.17,z*.13,'#ed8469')
  }
  if(sel&&this.senses){
   const o=sel.sense,x=X+o.x*z,y=Y+o.y*z
   c.fillStyle='#58fff62e';c.strokeStyle='#7efded';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.arc(x,y,o.range*z,o.a-o.angle,o.a+o.angle);c.closePath();c.fill();c.stroke()
   c.setLineDash([4,4]);c.beginPath();c.arc(x,y,o.smell*z,0,TAU);c.stroke();c.setLineDash([])
   for(const [pt,color] of [[o.food,'#d7ff70'],[o.other,'#f89d84'],[o.signal,'#d99cff'],[o.probe,'white']] as const)if(pt){
    line(c,x,y,X+pt.x*z,Y+pt.y*z,color,1.4);oval(c,X+pt.x*z,Y+pt.y*z,3,3,color)
   }
  }
  const f=s.speed?clamp((now-this.received)/Math.min(150,1000/HZ/s.speed)):1
  for(const a of s.people){
   const b=this.previous.get(a.id)||a,x=X+z*(b.x+(a.x-b.x)*f),y=Y+z*(b.y+(a.y-b.y)*f)
   if(!visible(x,y))continue
   if(this.id===a.id||a.star){
    c.strokeStyle=a.star?'#ffcd71':'#6fffea';c.lineWidth=1.6;c.beginPath();c.arc(x,y,Math.max(z*1.5,10),0,TAU);c.stroke()
   }
   const d=a.angle-b.angle
   creature(c,a.g,x,y,b.angle+Math.atan2(Math.sin(d),Math.cos(d))*f,z*.73,t,a.v,a.action,q)
  }
  for(const e of s.effects){
   const x=X+z*e.x,y=Y+z*e.y,r=z*e.r,u=(s.tick/HZ-e.start)/e.duration
   const color=e.kind==='Birth'?'#86ffb9':e.kind==='Death'?'#ff9983':e.kind==='Flood'||e.kind==='Ice age'?'#87eaff':e.kind==='Violet fever'?'#de8eff':'#ffb355'
   c.globalAlpha=clamp(1-u)
   c.strokeStyle=color;c.lineWidth=e.r>2?4:1.3;c.beginPath();c.arc(x,y,Math.max(.5,r*(.3+u)),0,TAU);c.stroke()
   if(e.r>2){
    c.globalAlpha*=.28;oval(c,x,y,r,r,color);c.globalAlpha=clamp(1-u)
    for(let i=0;i<60;i++)oval(c,x+r*u*Math.cos(i*17),y+r*u*Math.sin(i*17)-u*25,2+i%4,2+i%4,color)
    if(e.kind==='Meteor'&&u<.2)line(c,x+400*(1-u*5),y-700*(1-u*5),x,y,'#ffe6ab',14)
   }else if(e.kind==='Death')for(let j=0;j<5;j++)oval(c,x+r*u*Math.cos(j*11),y+r*u*Math.sin(j*11),2,2,color)
   c.globalAlpha=1
  }
  if(q){
   const rain=s.weather==='Rain',snow=s.weather==='Snow'
   for(let i=0;i<(rain?420:snow?300:65);i++){
    const x=(i*673+t*16)%w,y=(i*271+t*(rain?680:snow?65:9))%h
    if(rain)line(c,x,y,x-4,y+12,'#c6ebff69',1)
    else oval(c,x,y,1.6,1.6,snow?'#fff':'#fffaba70')
   }
   if(s.weather==='Mist'||s.weather==='Drought'||s.weather==='Heatwave'){c.fillStyle=s.weather==='Mist'?'#d8fbff34':'#ff9b452d';c.fillRect(0,0,w,h)}
  }
  if(this.brush){c.strokeStyle='white';c.lineWidth=1.3;c.beginPath();c.arc(this.cursor[0],this.cursor[1],this.brush.r*z,0,TAU);c.stroke()}
  c.restore()
  if(this.mini){
   const m=this.mini.getContext('2d')!,l=this.mini.width,k=l/n;m.drawImage(map,0,0,l,l);m.fillStyle='#c9fff0'
   for(const a of s.people)m.fillRect(a.x*k,a.y*k,1.5,1.5)
   m.strokeStyle='white';m.lineWidth=2;m.strokeRect(-X/z*k,-Y/z*k,w/z*k,h/z*k)
  }
 }
 setLayer(v:string){this.layer=v;this.overlay=undefined}
}
