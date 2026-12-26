import Refine from './Refine'
import Book from './Book'
import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Upload,Download,ShieldCheck,RotateCcw,ScanLine,Layers,SlidersHorizontal,Tag,Plus,Check,ImagePlus} from 'lucide-react'
import {canvas,isolate,crop,cloud} from './engine'
import {zipSync} from 'fflate'
import './style.css'
type Item={name:string,raw:HTMLCanvasElement,cut:ReturnType<typeof crop>,error:boolean}
const styles=[['Cloud','#fafaf9','#d9d9d5'],['White','#fff','#fff'],['Sand','#fff6e4','#dfc3a1'],['Ice','#effaff','#abc6df'],['Sage','#eef4db','#abb997'],['Noir','#44454b','#131315'],['Gold','#fff09b','#ffc107'],['Clear','',''],['Custom','','']]
const formats=[['Store square',1600,1600],['Instagram portrait',1080,1350],['Facebook landscape',1200,630],['Story',1080,1920],['Marketplace',1200,1200]] as const
const defaults={bg:0,color:'#f4d2cd',scale:73,bright:100,auto:true,shadow:32,format:0,brand:'',price:'',remove:true}
async function read(f?:File){
 if(f&&(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>20000000))throw Error('Unsupported image')
 const im=new Image();im.src=f?URL.createObjectURL(f):'/demo.svg'
 try{await im.decode();const s=Math.min(1,1800/Math.max(im.width,im.height)),c=canvas(Math.max(1,im.width*s),Math.max(1,im.height*s))
 c.getContext('2d')!.drawImage(im,0,0,c.width,c.height);return c}finally{if(f)URL.revokeObjectURL(im.src)}
}
function download(blob:Blob,name:string){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
function App(){
 const [server,remote]=useState(false),[available,ready]=useState(false),[edit,editing]=useState(false)
 useEffect(()=>{fetch('/api/mask').then(r=>r.json()).then(v=>{if(v.available===true){ready(true);remote(true)}}).catch(()=>{})},[])
 const [scan,scanning]=useState(false)
 const [items,set]=useState<Item[]>([]),[idx,select]=useState(0),[o,options]=useState(defaults),[busy,work]=useState(''),[msg,say]=useState(''),[before,compare]=useState(false),[logo,mark]=useState<HTMLCanvasElement>(),[tab,switchTab]=useState(0)
 const view=useRef<HTMLCanvasElement>(null),pick=useRef<HTMLInputElement>(null),current=items[idx],demo=current?.name==='Demo speaker'
 const update=(v:Partial<typeof o>)=>{options({...o,...v});compare(false)}
 async function load(files:File[]){
 if(busy||edit)return
 let result:Item[]=[];say('');compare(false)
 for(const f of files.length?files.slice(0,6):[undefined]){
 work('Processing '+(result.length+1)+' / '+Math.min(6,files.length||1))
 try{const raw=await read(f);let cut,error=false
 try{cut=f?await (server?cloud:isolate)(raw):crop(raw)}catch(e){console.error(e);cut=crop(raw);error=true}
 result.push({name:f?.name||'Demo speaker',raw,cut,error})
 }catch{say('Skipped unreadable image. Use JPG, PNG or WebP under 20 MB.')}
 }
 if(result.length){scanning(false);set(result);select(0);update({remove:true,price:''})}
 if(files.length>6)say('Loaded the first six images.');work('')
 }
 useEffect(()=>{load([])},[])
 function render(c:HTMLCanvasElement,item:Item,orig=false){
 const [,w,h]=formats[o.format],unit=Math.min(w,h);c.width=w;c.height=h
 const t=c.getContext('2d')!,src=orig||!o.remove?item.raw:item.cut.out
 const s=Math.min(w/src.width,h/src.height)*(orig?1:o.scale/100),a=src.width*s,b=src.height*s
 if(!orig&&o.bg!==7){
 const g=t.createLinearGradient(0,0,0,h);g.addColorStop(0,styles[o.bg][1]||o.color);g.addColorStop(1,styles[o.bg][2]||o.color);t.fillStyle=g;t.fillRect(0,0,w,h)
 if(o.shadow){t.save();t.translate(w/2,(h+b)/2);t.scale(a*.54,unit*.049);const z=t.createRadialGradient(0,0,0,0,0,1);z.addColorStop(0,'rgba(0,0,0,'+o.shadow/100+')');z.addColorStop(1,'transparent');t.fillStyle=z;t.fillRect(-1,-1,2,2);t.restore()}
 }
 t.save();const bright=o.bright+(o.auto?item.cut.light-100:0)
 if(!orig)t.filter='brightness('+bright+'%)'
 t.drawImage(src,(w-a)/2,(h-b)/2,a,b);t.restore()
 if(orig)return
 if(logo){const k=Math.min(unit*.2/logo.width,unit*.11/logo.height);t.drawImage(logo,unit*.04,unit*.04,logo.width*k,logo.height*k)}
 function label(text:string,right:boolean){
 if(!text)return
 t.font='bold '+unit*.039+'px Arial';const width=Math.min(w*.45,t.measureText(text).width+unit*.06),x=right?w-width-unit*.035:unit*.035,y=h-unit*.12
 t.fillStyle=right?'#ffda21':'#181818';t.beginPath();t.roundRect(x,y,width,unit*.085,unit*.02);t.fill();t.fillStyle=right?'black':'white';t.textBaseline='middle';t.fillText(text,x+unit*.03,y+unit*.044,width-unit*.06)
 }
 label(o.brand,false);label(o.price,true)
 }
 useEffect(()=>{if(current&&view.current)render(view.current,current,before)},[current,o,before,logo,scan,edit])
 async function save(all=false){
 work('Exporting…')
 try{const data:Record<string,Uint8Array>={}
 for(const [i,item] of (all?items:[current]).entries()){
 const c=canvas(1,1);render(c,item)
 const blob=await new Promise<Blob>((res,rej)=>c.toBlob(b=>b?res(b):rej()))
 const name='GoalDigital-'+(all?i+1:idx+1)+'.png'
 if(all)data[name]=new Uint8Array(await blob.arrayBuffer());else download(blob,name)
 }
 if(all)download(new Blob([new Uint8Array(zipSync(data,{level:0}))]),'GoalDigital-photos.zip')
 }catch{say('Export failed. Try one image at a time.')}finally{work('')}
 }
 const upload=()=>pick.current?.click()
 const range=(key:'scale'|'shadow'|'bright',title:string,min:number,max:number)=><label>{title}<output>{o[key]}%</output><input type="range" min={min} max={max} value={o[key]} onChange={e=>update({[key]:+e.target.value})}/></label>
 return <><header><strong><i>G<span>D</span></i> GoalDigital <em>AI Studio</em></strong><small><ShieldCheck/> {server?'Server AI':'Browser AI'}</small><button className="yellow" disabled={!!busy||edit} onClick={upload}><Upload/> Add photos</button></header>
 <main><section onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(e.dataTransfer.files.length)load(Array.from(e.dataTransfer.files))}}>
 <div className="bar"><b>{demo?'Sample product':current?.name}</b><button disabled={scan||edit} onClick={()=>compare(!before)}><ScanLine/>{before?'Show result':'Original'}</button></div>
 {edit&&current?<Refine key={idx} raw={current.raw} initial={current.cut.full} server={server} close={()=>editing(false)} apply={cut=>{set(items.map((v,i)=>i===idx?{...v,cut,error:false}:v));update({remove:true});editing(false)}}/>:scan&&current?<Book key={idx} raw={current.raw} close={()=>scanning(false)} apply={cut=>{set(items.map((v,i)=>i===idx?{...v,cut,error:false}:v));update({remove:true,auto:false,bright:100,scale:86,bg:1});scanning(false)}}/>:<> 
 <div className="stage"><canvas ref={view}/>{busy&&<strong role="status">{busy}</strong>}</div>
 <div className="tools"><button className="yellow" disabled={!!busy||!current} onClick={()=>editing(true)}>Select product / refine</button><button className="bookbtn" disabled={!!busy||!current} onClick={()=>scanning(true)}>Book scan · Straighten cover</button></div></>}
 <div className="bar bottom"><button onClick={upload} disabled={!!busy}><ImagePlus/> {demo?'Try your photo':'Replace photos'}</button><small>{formats[o.format][1]} × {formats[o.format][2]} px</small></div>
 <input hidden ref={pick} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{if(e.target.files?.length)load(Array.from(e.target.files));e.target.value=''}}/>
 {!edit&&items.length>1&&<nav>{items.map((it,i)=><button key={i} className={idx===i?'active':''} onClick={()=>{select(i);compare(false)}}>{i+1}{it.error?' !':''}</button>)}</nav>}
 <p role="alert">{msg} {items.some(it=>it.error)?'Automatic cutout unavailable on photos marked !. Choose Select product / refine, try Book scan, or switch engines and upload again.':''}</p>
 <p>Drop up to 6 photos here · JPG, PNG or WebP · 20 MB each</p>
 </section>
 <aside><div className="bar"><h2>Studio</h2><button onClick={()=>{options(defaults);mark(undefined);compare(false)}}><RotateCcw/> Reset</button></div>
 <div className="engines"><b>Processing engine</b><nav><button disabled={!!busy||edit} className={!server?'active':''} onClick={()=>remote(false)}>Browser AI</button><button disabled={!available||!!busy||edit} className={server?'active':''} onClick={()=>remote(true)}>Server AI</button></nav><p>{server?'New uploads and selections go to your AI server.':available?'New photos stay on this device.':'Local processing · Server not configured'}</p></div>
 <nav>{['Scene' ,'Adjust','Brand'].map((v,i)=><button key={v} className={tab===i?'active':''} onClick={()=>switchTab(i)}>{[<Layers/>,<SlidersHorizontal/>,<Tag/>][i]}{v}</button>)}</nav>
 {tab===0?<><label>Background removal<input type="checkbox" checked={o.remove} onChange={()=>update({remove:!o.remove})}/></label>
 <div className="swatches">{styles.map(([name,a,b],i)=><button key={name} aria-pressed={o.bg===i} onClick={()=>update({bg:i})}><div style={{background:a?'linear-gradient('+a+','+b+')':i===8?o.color:undefined}}>{o.bg===i?<Check/>:i===8?<Plus/>:null}</div>{name}</button>)}</div>
 {o.bg===8&&<input type="color" value={o.color} onChange={e=>update({color:e.target.value})}/>}
 {range('scale','Product size',35,97)}</>:tab===1?<><label>Auto brightness<input type="checkbox" checked={o.auto} onChange={()=>update({auto:!o.auto})}/></label>{range('bright','Brightness',65,135)}{range('shadow','Contact shadow',0,90)}<p>Transparent PNGs omit shadows. Check fine edges and product colours against the original.</p></>:<>
 <label>Store name<input type="text" placeholder="NLH Store" maxLength={32} value={o.brand} onChange={e=>update({brand:e.target.value})}/></label>
 <label>Price label<input type="text" placeholder="Rs. 1,250" maxLength={24} value={o.price} onChange={e=>update({price:e.target.value})}/></label>
 <label>Logo<input type="file" accept="image/png,image/webp,image/jpeg" onChange={async e=>{const f=e.target.files?.[0];if(f)try{mark(await read(f));compare(false)}catch{say('Could not read logo.')}}}/></label>{logo&&<button onClick={()=>mark(undefined)}>Remove logo</button>}
 <p>Brand and price apply to every photo in this batch.</p></>}
 <label className="format">Export size<select value={o.format} onChange={e=>update({format:+e.target.value})}>{formats.map(([n,w,h],i)=><option value={i} key={n}>{n} · {w} × {h}</option>)}</select></label>
 <button className="yellow" disabled={!current||!!busy||scan||edit||(o.remove&&current.error)} onClick={()=>save()}><Download/> Download PNG</button>
 {items.length>1&&<button disabled={!!busy||scan||edit||(o.remove&&items.some(v=>v.error))} onClick={()=>save(true)}>Download all ({items.length}) · ZIP</button>}
 </aside></main></>
}
createRoot(document.getElementById('root')!).render(<App/>)
