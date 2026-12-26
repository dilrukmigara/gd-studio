export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  const {STUDIO_PASSWORD:pw,AI_URL:url,AI_TOKEN:key}=process.env
  if(!pw || req.headers.authorization!=='Basic '+Buffer.from('studio:'+pw).toString('base64'))return res.status(401).end()
  const available=!!(url?.startsWith('https://') && key?.length>=32)
  if(req.method==='GET')return res.json({available})
  if(req.method!=='POST'||req.headers['x-studio']!=='1')return res.status(403).end()
  if(!available)return res.status(503).end()
  if(req.headers['content-type']!=='application/octet-stream')return res.status(415).end()
  const bytes=req.body
  if(!Buffer.isBuffer(bytes)||bytes.length>4000000)return res.status(413).end()
  try{
    const reply=await fetch(new URL('/api/mask',url),{method:'POST',redirect:'error',signal:AbortSignal.timeout(50000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'image/jpeg'},body:bytes})
    if(!reply.ok)return res.status(reply.status).end()
    if(reply.headers.get('content-type')!=='image/png')return res.status(502).end()
    res.setHeader('Content-Type','image/png')
    return res.status(200).end(Buffer.from(await reply.arrayBuffer()))
  }catch{return res.status(502).end()}
}
