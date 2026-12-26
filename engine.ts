import * as ort from 'onnxruntime-web/wasm'
ort.env.wasm.wasmPaths=new URL("/",location.href).href
ort.env.wasm.numThreads=1
let session:Promise<ort.InferenceSession>|undefined
export function canvas(w:number,h:number){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
export async function isolate(img:HTMLCanvasElement){
 const size=320,n=size*size,c=canvas(size,size),g=c.getContext('2d')!
 g.drawImage(img,0,0,size,size)
 const d=g.getImageData(0,0,size,size),a=new Float32Array(n*3)
 let max=1
 for(let i=0;i<n;i++)max=Math.max(max,d.data[i*4],d.data[i*4+1],d.data[i*4+2])
 for(let j=0;j<3;j++)for(let i=0;i<n;i++)a[n*j+i]=(d.data[4*i+j]/max-[.485,.456,.406][j])/[.229,.224,.225][j]
 const s=await(session??=ort.InferenceSession.create('/u2netp.onnx',{executionProviders:['wasm']}).catch(e=>{session=undefined;throw e}))
 const res=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',a,[1,3,size,size])})
 const m=res[s.outputNames[0]].data as Float32Array
 let lo=1,hi=0
 for(const v of m){lo=Math.min(lo,v);hi=Math.max(hi,v)}
 if(hi-lo<.01)throw Error('No subject')
 for(let i=0;i<n;i++)d.data[4*i+3]=((m[i]-lo)/(hi-lo)*1.1-.05)*255
 g.putImageData(d,0,0)
 const out=canvas(img.width,img.height),t=out.getContext('2d')!
 t.drawImage(img,0,0);t.globalCompositeOperation='destination-in';t.imageSmoothingQuality='high';t.drawImage(c,0,0,out.width,out.height)
 return crop(out)
}
export function crop(c:HTMLCanvasElement){
 const {width:w,height:h}=c,d=c.getContext('2d')!.getImageData(0,0,w,h).data
 let l=w,r=-1,u=h,b=-1,sum=0,n=0
 for(let i=0;i<w*h;i++)if(d[4*i+3]>24){
 const x=i%w,y=Math.floor(i/w);l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);b=Math.max(b,y)
 sum+=d[4*i]*.3+d[4*i+1]*.59+d[4*i+2]*.11;n++
 }
 if(!n)throw Error('Empty')
 const out=canvas(r-l+1,b-u+1);out.getContext('2d')!.drawImage(c,-l,-u)
 return {full:c,out,light:Math.round(Math.max(96,Math.min(114,100+(130-sum/n)*.16)))}
}

export async function cloud(img:HTMLCanvasElement){
 const jpeg=(quality:number)=>new Promise<Blob>((res,rej)=>img.toBlob(b=>b?res(b):rej(Error('Encoding failed')),'image/jpeg',quality))
 let blob=await jpeg(.94)
 if(blob.size>3900000)blob=await jpeg(.79)
 const r=await fetch('/api/mask',{method:'POST',headers:{'X-Studio':'1','Content-Type':'application/octet-stream'},body:blob,signal:AbortSignal.timeout(60000)})
 if(!r.ok)throw Error('Server returned '+r.status)
 const mask=await createImageBitmap(await r.blob())
 const c=canvas(img.width,img.height),g=c.getContext('2d')!
 g.drawImage(mask,0,0,c.width,c.height);mask.close()
 const frame=g.getImageData(0,0,c.width,c.height)
 for(let i=0;i<frame.data.length;i+=4)frame.data[i+3]=frame.data[i]
 g.putImageData(frame,0,0);g.globalCompositeOperation='source-in';g.drawImage(img,0,0)
 return crop(c)
}
