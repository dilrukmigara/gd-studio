import {useState} from 'react'
import {canvas,crop} from './engine'
type P=[number,number]
const dist=(a:P,b:P)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Estimate four straight borders from the central dark rectangle, rejecting outliers.
export function findBook(raw:HTMLCanvasElement):P[] {
 const w=320,h=Math.round(320*raw.height/raw.width)
 const fallback:P[]=[[.17,.2],[.83,.2],[.83,.86],[.17,.86]]
 if(h>1500||h<90)return fallback
 const c=canvas(w,h),t=c.getContext('2d')!
 t.drawImage(raw,0,0,w,h)
 const d=t.getImageData(0,0,w,h).data
 function dark(x:number,y:number){
 const i=4*(Math.round(y)*w+Math.round(x)),r=d[i],g=d[i+1],b=d[i+2]
 return r<90&&g<95&&b<108&&Math.abs(r-b)<38&&d[i+3]>128
 }
 function border(horizontal:boolean,sign:number){
 const a=horizontal?w:h,b=horizontal?h:w,pts:P[]=[]
 for(let x=Math.round(.31*a);x<.69*a;x+=2){
 let miss=0
 for(let y=Math.floor(b/2);y>0&&y<b-1;y+=sign){
 miss=(horizontal?dark(x,y):dark(y,x))?0:miss+1
 if(miss>=12){if(Math.abs(y-b/2)>.08*b)pts.push([x,y-12*sign]);break}
 }
 }
 let best:P[]=[]
 for(let i=0;i<pts.length;i+=2)for(let j=i+1;j<pts.length;j+=2){
 const m=(pts[j][1]-pts[i][1])/(pts[j][0]-pts[i][0])
 if(Math.abs(m)>.8)continue
 const ok=pts.filter(([x,y])=>Math.abs(y-pts[i][1]-m*(x-pts[i][0]))<3)
 if(ok.length>best.length)best=ok
 }
 if(best.length<a*.045)throw Error()
 const mean=(k:number)=>best.reduce((s,v)=>s+v[k],0)/best.length
 const x=mean(0),y=mean(1),m=best.reduce((s,p)=>s+(p[0]-x)*(p[1]-y),0)/best.reduce((s,p)=>s+(p[0]-x)**2,0)
 return [m,y-m*x-sign*1.4]
 }
 try{
 const l=border(false,-1),r=border(false,1),u=border(true,-1),b=border(true,1)
 function cross([m,k]:number[],[n,q]:number[]):P{const x=(m*q+k)/(1-m*n);return [x/w,(n*x+q)/h]}
 const p=[cross(l,u),cross(r,u),cross(r,b),cross(l,b)]
 return p.flat().every(v=>v>0&&v<1)?p:fallback
 }catch{return fallback}
}
function warp(raw:HTMLCanvasElement,points:P[],repair:boolean){
 const p=points.map(([x,y]):P=>[x*(raw.width-1),y*(raw.height-1)])
 const [a,b,c,d]=p
 for(let i=0;i<4;i++){
 const [x,y]=p[i],u=p[(i+1)%4],v=p[(i+2)%4]
 if((u[0]-x)*(v[1]-y)-(v[0]-x)*(u[1]-y)<100)throw Error()
 }
 const w=Math.round((dist(a,b)+dist(c,d))/2),h=Math.round((dist(a,d)+dist(b,c))/2)
 if(w<10||h<10)throw Error()
 const src=raw.getContext('2d')!.getImageData(0,0,raw.width,raw.height).data
 const out=canvas(w,h),ctx=out.getContext('2d')!,im=ctx.createImageData(w,h),data=im.data
 const dx=b[0]-c[0],dy=b[1]-c[1],ex=d[0]-c[0],ey=d[1]-c[1],f=a[0]-b[0]+c[0]-d[0],k=a[1]-b[1]+c[1]-d[1],det=dx*ey-dy*ex
 const g=(f*ey-k*ex)/det,j=(dx*k-dy*f)/det
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const u=(x+.5)/w,v=(y+.5)/h,z=1+g*u+j*v
 const pos=(i:number)=>(a[i]*(1-u-v)+b[i]*(1+g)*u+d[i]*(1+j)*v)/z
 const X=pos(0),Y=pos(1),ix=Math.floor(X),iy=Math.floor(Y),rx=X-ix,ry=Y-iy
 for(let i=0;i<4;i++){
 const q=4*(iy*raw.width+ix)+i,r=q+4*raw.width
 data[4*(y*w+x)+i]=(1-ry)*((1-rx)*src[q]+rx*src[q+4])+ry*((1-rx)*src[r]+rx*src[r+4])
 }
 }
 // Optional local texture copy on the lower right only. Never alter the source.
 if(repair){
 const mask=new Uint8Array(w*h)
 for(let y=Math.floor(h*.58);y<h;y++)for(let x=Math.floor(w*.83);x<w;x++){
 const i=4*(y*w+x)
 if(data[i]>70&&data[i]>data[i+2]+15){
 const radius=Math.max(3,Math.round(w*.025))
 for(let dy=-radius;dy<=radius;dy++){
 if(y+dy>=h)break
 mask.fill(1,(y+dy)*w+x-radius,(y+dy)*w+Math.min(w,x+radius+1))
 }
 }
 }
 for(let j=0;j<mask.length;j++)if(mask[j]){
 const i=j*4,q=i-4*w*Math.floor(h*.28)
 for(let ch=0;ch<3;ch++)data[i+ch]=data[q+ch]*.66
 }
 }
 ctx.putImageData(im,0,0);return crop(out)
}
export default function Book({raw,apply,close}:{raw:HTMLCanvasElement,apply:(cut:ReturnType<typeof crop>)=>void,close:()=>void}){
 const [p,set]=useState(()=>findBook(raw)),[repair,fix]=useState(false),[error,msg]=useState('')
 return <div className="book"><b>Book scan · Drag each dot to a cover corner</b>
 <div className="guide" style={{width:'min(100%, '+raw.width/raw.height*52+'vh)',aspectRatio:raw.width/raw.height}}>
 <canvas ref={el=>{if(el){el.width=raw.width;el.height=raw.height;el.getContext('2d')!.drawImage(raw,0,0)}}}/>
 <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points={p.map(([x,y])=>x*100+','+y*100).join(' ')} fill="#ffda2814" stroke="#ffda28" strokeWidth=".6"/></svg>
 {p.map(([x,y],i)=><button key={i} aria-label={'Corner '+(i+1)} style={{left:x*100+'%',top:y*100+'%'}} onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e=>{
 if(!e.currentTarget.hasPointerCapture(e.pointerId))return
 const r=e.currentTarget.parentElement!.getBoundingClientRect(),clamp=(x:number)=>Math.max(0,Math.min(1,x))
 set(p.map((v,k)=>k===i?[clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]:v))
 }}/>)}</div>
 <label><input type="checkbox" checked={repair} onChange={e=>fix(e.target.checked)}/> Repair thumb on dark lower-right edge</label>
 {repair&&<p>Copies nearby texture. Leave off if that edge has print.</p>}
 <p>{error}</p><nav><button onClick={close}>Cancel</button><button className="yellow" onClick={()=>{try{apply(warp(raw,p,repair))}catch{msg('Keep the corners in clockwise order, starting at top left.')}}}>Use cover</button></nav></div>
}
