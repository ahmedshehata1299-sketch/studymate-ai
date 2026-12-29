import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
if(existsSync(path.join(root,'.env'))){const env=(await readFile(path.join(root,'.env'),'utf8')).split(/\r?\n/);for(const line of env){const m=line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,'')}}
const PORT=Number(process.env.PORT||3000), KEY=process.env.OPENAI_API_KEY, MODEL=process.env.OPENAI_MODEL||'gpt-4.1-mini';
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webmanifest':'application/manifest+json'};
const server=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');
if(u.pathname==='/api/health'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,configured:!!KEY}));return}
if(u.pathname==='/api/chat'&&req.method==='POST'){if(!KEY){res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'الخادم غير مجهز بمفتاح API.'}));return}
try{let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw);const message=String(body.message||'').slice(0,5000);if(!message.trim())throw new Error('اكتب سؤالاً أولاً');
const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':`Bearer ${KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,instructions:'أنت مدرس مساعد لطالب في المرحلة الثانوية. اشرح بالعربية المصرية الواضحة، خطوة بخطوة، وشجع الفهم لا الحفظ. لا تطلب بيانات شخصية. إذا كان السؤال غير واضح فاطلب توضيحاً.',input:message,max_output_tokens:700})});
const data=await response.json();if(!response.ok)throw new Error(data.error?.message||'فشل طلب الذكاء الاصطناعي');const answer=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n')||'لم يصل نص في الرد.';
res.writeHead(200,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'});res.end(JSON.stringify({answer}));
}catch(e){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message}))}return}
let name;try{name=decodeURIComponent(u.pathname)}catch{res.writeHead(400);res.end('Bad request');return}
let file=path.join(root,u.pathname==='/'?'index.html':name.replace(/^\/+/,''));if(!file.startsWith(root)){res.writeHead(403);res.end();return}try{const data=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404);res.end('Not found')}
});
server.listen(PORT,'0.0.0.0',()=>console.log(`StudyMate listening on ${PORT}`));