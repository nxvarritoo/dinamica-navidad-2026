export const STORAGE_KEY='precio-justo-navideno-simple-v1';
export const TEAMS_KEY='precio-justo-navideno-equipos-v1';
export const GAME_KEY='precio-justo-navideno-partida-v1';
export const DEMO_TEAMS=[
  {id:'team-reno',name:'Equipo Reno',emoji:'🦌'},
  {id:'team-elfos',name:'Equipo Elfos',emoji:'🎄'},
  {id:'team-turron',name:'Equipo Turrón',emoji:'🎁'},
  {id:'team-grinch',name:'Equipo Grinch',emoji:'😈'}
];

export const DEMO_PRODUCTS=[
  {id:'demo-cafetera',name:'Cafetera Espresso Estrella',description:'Cafetera compacta con depósito extraíble y acabado premium.',priceCents:12995,image:'assets/cafetera.png'},
  {id:'demo-auriculares',name:'Auriculares Holly',description:'Auriculares inalámbricos con cancelación de ruido y gran autonomía.',priceCents:17999,image:'assets/auriculares.png'},
  {id:'demo-maleta',name:'Maleta Rudolph',description:'Maleta rígida de cabina con cuatro ruedas y cierre de seguridad.',priceCents:8990,image:'assets/maleta.png'}
];

export function loadProducts(storage=localStorage){
  const raw=storage.getItem(STORAGE_KEY);
  if(raw===null)return DEMO_PRODUCTS.map(product=>({...product}));
  try{return normalizeProducts(JSON.parse(raw))}catch{return DEMO_PRODUCTS.map(product=>({...product}))}
}
export function saveProducts(products,storage=localStorage){storage.setItem(STORAGE_KEY,JSON.stringify(normalizeProducts(products)))}
export function normalizeProducts(products){
  if(!Array.isArray(products))return [];
  return products.filter(Boolean).map(p=>({id:String(p.id),name:String(p.name||'').trim(),description:String(p.description||'').trim(),priceCents:Math.max(0,Math.round(Number(p.priceCents)||0)),image:String(p.image||'')}));
}
export function upsertProduct(products,product){
  const clean=normalizeProducts([product])[0];
  const index=products.findIndex(p=>p.id===clean.id);
  if(index<0)return [...products,clean];
  return products.map((p,i)=>i===index?clean:p);
}
export function removeProduct(products,id){return products.filter(p=>p.id!==id)}
export function moveProduct(products,index,direction){
  const target=index+direction;if(index<0||index>=products.length||target<0||target>=products.length)return [...products];
  const result=[...products];[result[index],result[target]]=[result[target],result[index]];return result;
}

export function loadTeams(storage=localStorage){
  const raw=storage.getItem(TEAMS_KEY);if(raw===null)return DEMO_TEAMS.map(team=>({...team}));
  try{return JSON.parse(raw).filter(Boolean).map(team=>({id:String(team.id),name:String(team.name).trim(),emoji:String(team.emoji||'🎁')}))}catch{return DEMO_TEAMS.map(team=>({...team}))}
}
export function saveTeams(teams,storage=localStorage){storage.setItem(TEAMS_KEY,JSON.stringify(teams))}
export function loadGame(storage=localStorage){
  try{return JSON.parse(storage.getItem(GAME_KEY))||{rounds:{}}}catch{return{rounds:{}}}
}
export function saveGame(game,storage=localStorage){storage.setItem(GAME_KEY,JSON.stringify(game))}
export function roundResults(product,teams,guesses){
  const sorted=teams.map(team=>({teamId:team.id,name:team.name,emoji:team.emoji,amountCents:Number(guesses?.[team.id])}))
    .filter(row=>Number.isFinite(row.amountCents)&&row.amountCents>=0)
    .map(row=>({...row,differenceCents:Math.abs(row.amountCents-product.priceCents)}))
    .sort((a,b)=>a.differenceCents-b.differenceCents||a.name.localeCompare(b.name));
  let previous=null,position=0;
  return sorted.map((row,index)=>{if(row.differenceCents!==previous)position=index+1;previous=row.differenceCents;return{...row,position,points:[5,3,1][position-1]||0}});
}
export function calculateRanking(products,teams,game){
  const scores=new Map(teams.map(team=>[team.id,{...team,score:0,wins:0}]));
  for(const product of products){const round=game?.rounds?.[product.id];if(!round?.revealed)continue;const results=roundResults(product,teams,round.guesses);for(const result of results){const team=scores.get(result.teamId);if(!team)continue;team.score+=result.points;if(result.position===1)team.wins+=1}}
  return [...scores.values()].sort((a,b)=>b.score-a.score||b.wins-a.wins||a.name.localeCompare(b.name));
}
