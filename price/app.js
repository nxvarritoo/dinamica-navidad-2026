import {loadProducts,saveProducts,upsertProduct,removeProduct,moveProduct,loadTeams,saveTeams,loadGame,saveGame,roundResults,calculateRanking} from './model.js';

const app=document.querySelector('#app');
const euro=cents=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(cents/100);
const escapeHtml=value=>String(value).replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(16).slice(2)}`;
const PORTAL_KEY='navidad-2026-control-v2';

function syncTeamsFromPortal(){
  try{
    const portal=JSON.parse(localStorage.getItem(PORTAL_KEY));
    if(!Array.isArray(portal?.teams)||!portal.teams.length)return;
    saveTeams(portal.teams.map(team=>({id:String(team.id),name:String(team.name),emoji:String(team.emoji||'🎁')})));
  }catch{}
}

function syncPortalPriceScores(products,teams,game){
  try{
    const portal=JSON.parse(localStorage.getItem(PORTAL_KEY));
    if(!portal?.scores?.price||!Array.isArray(portal.teams))return;
    const ranking=calculateRanking(products,teams,game);
    for(const team of portal.teams){portal.scores.price[team.id]=ranking.find(row=>row.id===team.id)?.score||0}
    portal.updatedAt=Date.now();
    localStorage.setItem(PORTAL_KEY,JSON.stringify(portal));
  }catch{}
}

function persistGame(game,products,teams){saveGame(game);syncPortalPriceScores(products,teams,game)}

function decorations(){return `<div class="garland" aria-hidden="true">${Array.from({length:16},(_,i)=>`<i class="bulb b${i%4}"></i>`).join('')}</div><div class="snow" aria-hidden="true">${Array.from({length:32},(_,i)=>`<i style="--x:${(i*37)%100}%;--delay:-${i%8}s;--speed:${7+i%6}s"></i>`).join('')}</div>`}
function viewUrl(view){return `./?view=${view}`}
function header(active){return `<header class="topbar"><a class="brand" href="${viewUrl('game')}"><span>🎄</span><div><b>El Precio Justo</b><small>Navideño</small></div></a><nav><a class="${active==='game'?'active':''}" href="${viewUrl('game')}">Pantalla del juego</a><a class="${active==='admin'?'active':''}" href="${viewUrl('admin')}">Administrar productos</a></nav></header>`}

async function imageToDataUrl(file){
  if(!file)return '';
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Selecciona una imagen JPG, PNG o WebP.');
  if(file.size>8*1024*1024)throw new Error('La imagen no puede superar 8 MB.');
  const bitmap=await createImageBitmap(file);const max=1400;const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
  return canvas.toDataURL('image/jpeg',.82);
}

function renderAdmin(){
  syncTeamsFromPortal();
  let products=loadProducts(),teams=loadTeams(),editing=null,imageDraft='';
  app.innerHTML=`<div class="admin-page">${header('admin')}<main class="admin-wrap"><section class="admin-intro"><div><span class="eyebrow">PREPARA TU CONCURSO</span><h1>Equipos y productos</h1><p>Configura los participantes y los regalos. Todo queda guardado en este navegador.</p></div><a href="/game" class="btn primary">Abrir el juego →</a></section><div id="storage-warning" class="notice hidden"></div><section class="team-admin"><div><span class="eyebrow">PARTICIPANTES</span><h2>Equipos</h2><p>Durante el juego introducirás la apuesta de cada uno.</p></div><form id="team-form"><input name="team" maxlength="40" placeholder="Nombre del equipo" required><button class="btn primary">＋ Añadir</button></form><div id="team-list" class="team-list"></div></section><section class="products-head"><div><span class="eyebrow">CATÁLOGO</span><h2>Productos del juego</h2></div><button id="new-product" class="btn primary">＋ Añadir producto</button></section><section id="product-list" class="product-list"></section><section class="new-game-box"><div><h3>¿Quieres empezar desde cero?</h3><p>Borra las apuestas y los puntos, pero conserva equipos y productos.</p></div><button id="reset-game" class="btn secondary">Reiniciar puntuaciones</button></section></main><div id="editor"></div></div>`;
  const list=app.querySelector('#product-list'),teamList=app.querySelector('#team-list'),editor=app.querySelector('#editor');
  function persist(){try{saveProducts(products)}catch(error){const n=app.querySelector('#storage-warning');n.textContent='No queda espacio en el navegador. Prueba con una imagen más pequeña.';n.classList.remove('hidden');throw error}}
  function draw(){
    list.innerHTML=products.length?products.map((p,i)=>`<article class="product-row"><img src="${escapeHtml(p.image)}" alt=""><div class="row-copy"><small>PRODUCTO ${i+1}</small><h2>${escapeHtml(p.name)}</h2><p>${escapeHtml(p.description)}</p></div><strong>${euro(p.priceCents)}</strong><div class="row-actions"><button data-action="up" data-index="${i}" title="Subir" ${i===0?'disabled':''}>↑</button><button data-action="down" data-index="${i}" title="Bajar" ${i===products.length-1?'disabled':''}>↓</button><button data-action="edit" data-id="${p.id}">Editar</button><button class="delete" data-action="delete" data-id="${p.id}">Eliminar</button></div></article>`).join(''):`<div class="empty"><span>🎁</span><h2>No hay productos todavía</h2><p>Añade el primero para empezar el juego.</p></div>`;
  }
  function drawTeams(){teamList.innerHTML=teams.length?teams.map(team=>`<span class="team-chip"><b>${team.emoji}</b>${escapeHtml(team.name)}<button data-team-id="${team.id}" aria-label="Eliminar ${escapeHtml(team.name)}">×</button></span>`).join(''):'<p class="muted">Añade al menos dos equipos para jugar.</p>'}
  function openEditor(product){
    editing=product||null;imageDraft=product?.image||'';
    editor.innerHTML=`<div class="modal"><form class="editor-card"><div class="editor-head"><div><span class="eyebrow">${editing?'EDITAR':'NUEVO'} PRODUCTO</span><h2>${editing?'Actualiza los datos':'Añade un regalo al juego'}</h2></div><button type="button" class="close" aria-label="Cerrar">×</button></div><div class="editor-grid"><label class="image-picker"><input id="product-image" type="file" accept="image/jpeg,image/png,image/webp"><span id="image-preview">${imageDraft?`<img src="${escapeHtml(imageDraft)}" alt="Vista previa">`:'<b>📷</b><em>Seleccionar imagen</em><small>JPG, PNG o WebP</small>'}</span></label><div class="fields"><label>Nombre del producto<input name="name" maxlength="80" required value="${escapeHtml(editing?.name||'')}" placeholder="Ej. Freidora de aire"></label><label>Descripción breve<textarea name="description" maxlength="300" required placeholder="Características principales del producto">${escapeHtml(editing?.description||'')}</textarea></label><label>Precio real (€)<div class="price-field"><input name="price" inputmode="decimal" required value="${editing?(editing.priceCents/100).toFixed(2):''}" placeholder="69,99"><span>€</span></div></label><p id="form-error" class="form-error"></p><div class="form-actions"><button type="button" class="btn secondary close">Cancelar</button><button class="btn primary">Guardar producto</button></div></div></div></form></div>`;
    const fileInput=editor.querySelector('#product-image'),preview=editor.querySelector('#image-preview');
    editor.querySelectorAll('.close').forEach(button=>button.addEventListener('click',()=>editor.innerHTML=''));
    fileInput.addEventListener('change',async()=>{try{preview.innerHTML='<span class="loader"></span>';imageDraft=await imageToDataUrl(fileInput.files[0]);preview.innerHTML=`<img src="${imageDraft}" alt="Vista previa">`}catch(e){editor.querySelector('#form-error').textContent=e.message}});
    editor.querySelector('form').addEventListener('submit',event=>{event.preventDefault();const data=new FormData(event.currentTarget),raw=String(data.get('price')).replace(',','.');if(!/^\d{1,7}(\.\d{1,2})?$/.test(raw)){editor.querySelector('#form-error').textContent='Introduce un precio válido con hasta dos decimales.';return}if(!imageDraft){editor.querySelector('#form-error').textContent='Selecciona una imagen del producto.';return}const product={id:editing?.id||uid(),name:data.get('name'),description:data.get('description'),priceCents:Math.round(Number(raw)*100),image:imageDraft};try{products=upsertProduct(products,product);persist();draw();editor.innerHTML=''}catch{}});
  }
  app.querySelector('#new-product').addEventListener('click',()=>openEditor());
  app.querySelector('#team-form').addEventListener('submit',event=>{event.preventDefault();const input=event.currentTarget.elements.team,name=input.value.trim();if(!name)return;teams.push({id:uid(),name,emoji:['🦌','🎄','🎁','⭐','⛄','🔔'][teams.length%6]});saveTeams(teams);input.value='';drawTeams()});
  teamList.addEventListener('click',event=>{const button=event.target.closest('button[data-team-id]');if(!button)return;if(confirm('¿Eliminar este equipo?')){teams=teams.filter(team=>team.id!==button.dataset.teamId);saveTeams(teams);drawTeams()}});
  app.querySelector('#reset-game').addEventListener('click',()=>{if(confirm('¿Borrar todas las apuestas y puntuaciones?')){persistGame({rounds:{}},products,teams);alert('Puntuaciones reiniciadas.')}});
  list.addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;const {action,id,index}=button.dataset;if(action==='edit')openEditor(products.find(p=>p.id===id));if(action==='delete'&&confirm('¿Eliminar este producto?')){products=removeProduct(products,id);persist();draw()}if(action==='up'||action==='down'){products=moveProduct(products,Number(index),action==='up'?-1:1);persist();draw()}});
  drawTeams();draw();
}

function renderGame(){
  syncTeamsFromPortal();
  const products=loadProducts(),teams=loadTeams();let game=loadGame(),index=0,revealed=false,countdown=null,finished=false,started=false,timer=null;
  syncPortalPriceScores(products,teams,game);
  app.innerHTML=`<div class="game-page">${decorations()}${header('game')}<main id="stage" class="stage"></main></div>`;
  const stage=app.querySelector('#stage');
  const currentRound=product=>game.rounds[product.id]||{guesses:{},revealed:false};
  const rankingMarkup=()=>calculateRanking(products,teams,game).map((team,i)=>`<div class="rank-line ${i===0?'leader':''}"><b>${i+1}</b><span>${team.emoji}</span><div><strong>${escapeHtml(team.name)}</strong><small>${team.wins} ${team.wins===1?'victoria':'victorias'}</small></div><em>${team.score} pts</em></div>`).join('');
  const startGame=()=>{started=true;index=0;revealed=Boolean(currentRound(products[0]).revealed);countdown=null;draw()};
  function finalMarkup(){
    const ranking=calculateRanking(products,teams,game),podium=[ranking[1],ranking[0],ranking[2]].filter(Boolean),rest=ranking.slice(3);
    return `<section class="final-screen"><div class="confetti">${Array.from({length:50},(_,i)=>`<i style="--x:${(i*43)%100}%;--c:${['#d51f34','#f4c755','#fff','#169564'][i%4]};--delay:-${i%7}s"></i>`).join('')}</div><span class="eyebrow light">EL PRECIO JUSTO NAVIDEÑO</span><h1>¡TENEMOS GANADORES!</h1><div class="podium">${podium.map(team=>{const place=ranking.indexOf(team)+1;return`<article class="podium-${place}"><span>${team.emoji}</span><b>${place===1?'🥇':place===2?'🥈':'🥉'}</b><h2>${escapeHtml(team.name)}</h2><strong>${team.score} puntos</strong><div>${place}º</div></article>`}).join('')}</div>${rest.length?`<section class="final-ranking"><header><span>CLASIFICACIÓN FINAL</span><small>Todos los equipos</small></header><div>${rest.map((team,i)=>`<article><b>${i+4}º</b><span>${team.emoji}</span><strong>${escapeHtml(team.name)}</strong><em>${team.score} puntos</em><small>${team.wins} ${team.wins===1?'victoria':'victorias'}</small></article>`).join('')}</div></section>`:''}<p>¡Gracias por participar!</p><button id="restart" class="btn gold">Nueva partida</button></section>`;
  }
  function draw(){
    if(finished){stage.innerHTML=finalMarkup();stage.querySelector('#restart').onclick=()=>{if(confirm('¿Empezar una partida nueva y borrar todas las puntuaciones?')){game={rounds:{}};persistGame(game,products,teams);index=0;finished=false;started=false;revealed=false;draw()}};return}
    if(!products.length){stage.innerHTML=`<section class="no-products"><span>🎁</span><h1>Prepara primero los productos</h1><p>Entra en administración para añadir los regalos del concurso.</p><a class="btn gold" href="/admin">Ir a administración</a></section>`;return}
    if(!started){stage.innerHTML=`<section class="price-intro"><div class="price-intro-stars">✦ &nbsp; 🎄 &nbsp; ✦</div><span class="eyebrow light">SEGUNDA PRUEBA DE LAS OLIMPIADAS</span><h1>EL PRECIO JUSTO <em>NAVIDEÑO</em></h1><p>Afinad vuestra intuición, preparad las apuestas y acercaos al precio real sin pasaros.</p><button id="start-game" class="price-start-btn">INICIAR JUEGO <b>→</b></button><small>${products.length} productos preparados · ${teams.length} equipos</small></section>`;stage.querySelector('#start-game').onclick=startGame;return}
    const product=products[index];
    const round=currentRound(product);revealed=Boolean(round.revealed);const results=revealed?roundResults(product,teams,round.guesses):[];const winners=results.filter(result=>result.position===1);
    const bets=teams.length?teams.map(team=>{const result=results.find(row=>row.teamId===team.id);return revealed?`<div class="result-line ${result?.position===1?'round-winner':''}"><span>${team.emoji}</span><div><b>${escapeHtml(team.name)}</b><small>${result?`Diferencia ${euro(result.differenceCents)}`:'Sin apuesta'}</small></div><strong>${result?euro(result.amountCents):'—'}</strong><em>${result?.points?`+${result.points}`:''}</em></div>`:`<label class="bet-line"><span>${team.emoji}</span><b>${escapeHtml(team.name)}</b><div><input data-team="${team.id}" inputmode="decimal" value="${round.guesses?.[team.id]!=null?(round.guesses[team.id]/100).toFixed(2):''}" placeholder="0,00"><em>€</em></div></label>`}).join(''):'<p class="muted-light">Añade equipos desde Administración.</p>';
    stage.innerHTML=`<section class="game-heading"><div><span class="eyebrow light">EL CONCURSO MÁS MÁGICO DEL AÑO</span><h1>EL PRECIO JUSTO <em>NAVIDEÑO</em></h1></div><div class="round">RONDA <b>${index+1}</b><span>DE ${products.length}</span></div></section><section class="product-stage competition"><div class="hero-image"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}"></div><div class="game-copy">${countdown!==null?`<div class="countdown"><small>PREPÁRATE...</small><b>${countdown}</b></div>`:revealed?`<div class="revealed"><small>🎄 EL PRECIO JUSTO ES... 🎄</small><strong>${euro(product.priceCents)}</strong><div class="round-winner-callout"><span>🏆</span><div><small>${winners.length>1?'EMPATE DE LA RONDA':'GANA LA RONDA'}</small><b>${winners.map(w=>escapeHtml(w.name)).join(' · ')||'Sin ganador'}</b></div></div></div>`:`<div class="question"><span class="round-mobile">RONDA ${index+1}</span><h2>${escapeHtml(product.name)}</h2><p>${escapeHtml(product.description)}</p><div class="question-box"><small>¿CUÁL CREES QUE ES SU</small><b>PRECIO JUSTO?</b></div><button id="reveal" class="reveal-btn">🎁 REVELAR PRECIO 🎁</button><p id="round-error" class="round-error"></p></div>`}</div><aside class="scoreboard"><div class="score-tabs"><span>${revealed?'RESULTADOS':'APUESTAS'}</span><b>MARCADOR</b></div><section class="bets"><h3>${revealed?'Resultado de la ronda':'Introduce los precios'}</h3>${bets}</section><section class="ranking-mini"><h3>Clasificación general</h3>${rankingMarkup()}</section></aside></section><footer class="game-controls"><button id="previous" ${index===0?'disabled':''}>← Producto anterior</button><button id="fullscreen">⛶ Pantalla completa</button><button id="next">${index===products.length-1&&revealed?'Ver podio final':'Siguiente producto →'}</button></footer>`;
    stage.querySelector('#previous').onclick=()=>go(-1);stage.querySelector('#next').onclick=()=>go(1);stage.querySelector('#fullscreen').onclick=()=>document.documentElement.requestFullscreen?.();stage.querySelector('#reveal')?.addEventListener('click',reveal);
    stage.querySelectorAll('.bet-line input').forEach(input=>input.addEventListener('change',commitGuesses));
  }
  function commitGuesses(){if(!products[index])return;const product=products[index],round=currentRound(product);round.guesses={...(round.guesses||{})};stage.querySelectorAll('input[data-team]').forEach(input=>{const raw=input.value.trim().replace(',','.');if(/^\d{1,7}(\.\d{1,2})?$/.test(raw))round.guesses[input.dataset.team]=Math.round(Number(raw)*100);else delete round.guesses[input.dataset.team]});game.rounds[product.id]=round;persistGame(game,products,teams)}
  function go(delta){clearInterval(timer);commitGuesses();if(delta>0&&index===products.length-1){if(revealed){finished=true;draw()}return}index=Math.max(0,Math.min(products.length-1,index+delta));revealed=Boolean(currentRound(products[index]).revealed);countdown=null;draw()}
  function reveal(){if(revealed||countdown!==null)return;commitGuesses();const round=currentRound(products[index]),missing=teams.filter(team=>round.guesses?.[team.id]==null);if(teams.length<2||missing.length){const error=stage.querySelector('#round-error');if(error)error.textContent=teams.length<2?'Añade al menos dos equipos desde Administración.':`Faltan ${missing.length} ${missing.length===1?'apuesta':'apuestas'}.`;return}countdown=3;draw();timer=setInterval(()=>{countdown-=1;if(countdown<=0){clearInterval(timer);countdown=null;revealed=true;const finalRound=currentRound(products[index]);finalRound.revealed=true;game.rounds[products[index].id]=finalRound;persistGame(game,products,teams)}draw()},900)}
  window.addEventListener('keydown',event=>{if(event.target.matches('input,textarea'))return;if(!started){if((event.key==='Enter'||event.key===' ')&&products.length){event.preventDefault();startGame()}if(event.key==='f'||event.key==='F')document.documentElement.requestFullscreen?.();return}if(event.key==='ArrowLeft')go(-1);if(event.key==='ArrowRight')go(1);if((event.key==='Enter'||event.key===' ')&&!revealed)reveal();if(event.key==='f'||event.key==='F')document.documentElement.requestFullscreen?.()});
  draw();
}

document.addEventListener('click',event=>{
  const link=event.target.closest('a[href="/game"],a[href="/admin"]');
  if(!link)return;
  event.preventDefault();
  location.href=viewUrl(link.getAttribute('href').slice(1));
});

new URLSearchParams(location.search).get('view')==='admin'?renderAdmin():renderGame();
