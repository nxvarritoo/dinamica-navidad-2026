import test from 'node:test';
import assert from 'node:assert/strict';
import {createStaticServer} from '../server.js';
import {DEMO_PRODUCTS,loadProducts,saveProducts,upsertProduct,removeProduct,moveProduct,roundResults,calculateRanking} from '../model.js';

function memoryStorage(){const data=new Map();return{getItem:key=>data.has(key)?data.get(key):null,setItem:(key,value)=>data.set(key,value)}}

test('incluye tres productos demo y persiste cambios',()=>{
  const storage=memoryStorage();const demo=loadProducts(storage);assert.equal(demo.length,3);assert.deepEqual(demo,DEMO_PRODUCTS);
  const added=upsertProduct(demo,{id:'x',name:'Regalo',description:'Prueba',priceCents:1234,image:'data:image/jpeg;base64,x'});saveProducts(added,storage);assert.equal(loadProducts(storage).length,4);
  const edited=upsertProduct(added,{...added[3],priceCents:999});assert.equal(edited[3].priceCents,999);
  assert.equal(removeProduct(edited,'x').length,3);
  assert.equal(moveProduct(demo,0,1)[1].id,demo[0].id);
});

test('sirve /game y /admin desde el mismo servidor',async()=>{
  const server=createStaticServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const {port}=server.address();
  for(const route of ['/game','/admin']){const res=await fetch(`http://127.0.0.1:${port}${route}`);assert.equal(res.status,200);assert.match(await res.text(),/id="app"/)}
  await new Promise(resolve=>server.close(resolve));
});

test('calcula ganador, empates y clasificación acumulada sin duplicar puntos',()=>{
  const teams=[{id:'a',name:'Reno',emoji:'🦌'},{id:'b',name:'Elfos',emoji:'🎄'},{id:'c',name:'Turrón',emoji:'🎁'}];
  const products=[{id:'p1',priceCents:10000},{id:'p2',priceCents:5000}];
  const first=roundResults(products[0],teams,{a:9500,b:10500,c:8000});assert.equal(first[0].position,1);assert.equal(first[1].position,1);assert.equal(first[0].points,5);assert.equal(first[2].position,3);assert.equal(first[2].points,1);
  const game={rounds:{p1:{revealed:true,guesses:{a:9500,b:10500,c:8000}},p2:{revealed:true,guesses:{a:4800,b:4000,c:5100}}}};
  const ranking=calculateRanking(products,teams,game);assert.equal(ranking[0].id,'a');assert.equal(ranking[0].score,8);assert.equal(ranking[1].id,'b');assert.equal(ranking[1].score,6);assert.equal(ranking[2].score,6);
});

test('la interfaz contiene precio oculto, cuenta atrás y controles requeridos',async()=>{
  const source=await (await import('node:fs/promises')).readFile(new URL('../app.js',import.meta.url),'utf8');
  assert.match(source,/countdown=3/);assert.match(source,/INICIAR JUEGO/);assert.match(source,/REVELAR PRECIO/);assert.match(source,/requestFullscreen/);assert.match(source,/ArrowLeft/);assert.match(source,/ArrowRight/);assert.match(source,/TENEMOS GANADORES/);assert.match(source,/CLASIFICACIÓN FINAL/);assert.match(source,/Introduce los precios/);
});
