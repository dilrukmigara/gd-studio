import {useRef,useState,useEffect} from 'react'
import {canvas,crop,isolate,cloud} from './engine'
type Point=[number,number]
type Props={raw:HTMLCanvasElement,initial:HTMLCanvasElement,server:boolean,apply:(cut:ReturnType<typeof crop>)=>void,close:()=>void}
export default function Refine({raw,initial,server,apply,close}:Props){
 const {width:w,height:h}=raw
 const ref=useRef<HTMLCanvasElement>(null),start=useRef<Point|null>(null),last=useRef<Point|null>(null)
 const [tool,mode]=useState('Select'),[size,resize]=useState(5),[rect,box]=useState<number[]>(),[busy,wait]=useState(false),[note,say]=useState('')
 const [layer]=useState(()=>canvas(w,h)),undo=useRef<ImageData[]>([])
 const g=layer.getContext('2d',{willReadFrequently:true})!
 function show(){
 const t=ref.current!.getContext('2d')!
 t.fillStyle='#2e2841';t.fillRect(0,0,w,h);t.globalAlpha=.32;t.drawImage(raw,0,0);t.globalAlpha=1;t.drawImage(layer,0,0)
 }
 useEffect(()=>{g.clearRect(0,0,w,h);g.drawImage(initial.width===w&&initial.height===h?initial:raw,0,0);show()},[])
 function remember(){if(undo.current.length>=4)undo.current.shift();undo.current.push(g.getImageData(0,0,w,h))}
 function point(e:React.PointerEvent):Point{
 const r=e.currentTarget.getBoundingClientRect()
 return [Math.round(Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*w),Math.round(Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))*h)]
 }
 function move(p:Point){
 const a=start.current
 if(!a)return
 if(tool==='Select'){box([Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.abs(a[0]-p[0]),Math.abs(a[1]-p[1])]);return}
 const prev=last.current||p
 g.save();g.lineWidth=Math.min(w,h)*size/100;g.lineCap='round'
 if(tool==='Erase')g.globalCompositeOperation='destination-out'
 else g.strokeStyle=g.createPattern(raw,'no-repeat')!
 g.beginPath();g.moveTo(...prev);g.lineTo(p[0]+.01,p[1]);g.stroke();g.restore();last.current=p;show()
 }
 async function focus(){
 if(!rect)return
 const [x,y,a,b]=rect
 if(Math.min(a,b)<20)return say('Draw a larger box.')
 wait(true);say('')
 try{
 const area=canvas(a,b);area.getContext('2d')!.drawImage(raw,-x,-y)
 const result=await (server?cloud:isolate)(area)
 remember();g.clearRect(0,0,w,h);g.drawImage(result.full,x,y);show();box(undefined);mode('Erase')
 }catch{say('Selection failed. Try a wider box or use the brushes.')}finally{wait(false)}
 }
 return <div className="refine"><nav>{['Select','Erase','Restore'].map(name=><button key={name} disabled={busy} className={tool===name?'active':''} onClick={()=>{mode(name);box(undefined)}}>{name}</button>)}</nav>
 <p>{tool==='Select'?'Drag a box around one product, leaving a small margin.':'Paint on the photo. Dimmed areas will be removed.'}</p>
 <div className="guide" style={{width:'min(100%, '+w/h*50+'vh)',aspectRatio:w/h}}>
 <canvas ref={ref} width={w} height={h} style={{touchAction:'none',cursor:'crosshair'}} onPointerDown={e=>{if(busy||!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);start.current=point(e);last.current=null;if(tool!=='Select')remember();move(start.current)}} onPointerMove={e=>{if(e.isPrimary&&start.current)move(point(e))}} onLostPointerCapture={()=>start.current=null}/>
 {rect&&<div style={{pointerEvents:'none',position:'absolute',border:'2px solid #ffda28',left:rect[0]/w*100+'%',top:rect[1]/h*100+'%',width:rect[2]/w*100+'%',height:rect[3]/h*100+'%'}}/>}</div>
 {tool==='Select'?<button className="bookbtn" disabled={!rect||busy} onClick={focus}>{busy?'Isolating…':'Isolate selection · '+(server?'Server AI':'Browser AI')}</button>:<label>Brush size · {size}%<input type="range" min="1" max="25" value={size} onChange={e=>resize(+e.target.value)}/></label>}
 <p>{note}</p><nav><button disabled={busy} onClick={close}>Cancel</button><button disabled={busy} onClick={()=>{const data=undo.current.pop();if(data){g.putImageData(data,0,0);show()}box(undefined)}}>Undo</button><button className="yellow" disabled={busy||!!rect} onClick={()=>{try{apply(crop(layer))}catch{say('Restore part of your product first.')}}}>Apply</button></nav></div>
}
