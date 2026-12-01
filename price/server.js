import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon'};

export function createStaticServer(){
  return http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    const requested=decodeURIComponent(url.pathname);
    const candidate=path.resolve(root,`.${requested}`);
    const safe=candidate.startsWith(root+path.sep)&&fs.existsSync(candidate)&&fs.statSync(candidate).isFile();
    const file=safe?candidate:path.join(root,'index.html');
    res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});
    fs.createReadStream(file).pipe(res);
  });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=Number(process.env.PORT||4173);
  createStaticServer().listen(port,'127.0.0.1',()=>{
    console.log(`\n🎄 El Precio Justo Navideño está listo`);
    console.log(`   Juego: http://localhost:${port}/game`);
    console.log(`   Admin: http://localhost:${port}/admin\n`);
  });
}
