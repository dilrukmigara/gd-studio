import { next } from '@vercel/functions'
export default function middleware(req){
 const pw=process.env.STUDIO_PASSWORD
 if(!pw)return new Response('Owner setup required. Set STUDIO_PASSWORD and redeploy.',{status:503})
 if(req.headers.get('authorization')!== 'Basic '+btoa('studio:'+pw))
 return new Response('Private studio',{status:401,headers:{'WWW-Authenticate':'Basic realm="GoalDigital"','Cache-Control':'no-store'}})
 return next()
}
