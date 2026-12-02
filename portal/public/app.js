import {
  firebaseProjectId,
  isFirebaseConfigured,
  loginFirebaseAdmin,
  logoutFirebaseAdmin,
  observeFirebaseAuth,
  saveRemoteBingoSettings,
  subscribeBingoConfig,
} from '../../shared/firebase-client.js';

const CONTROL_KEY = 'navidad-2026-control-v2';
const BINGO_SETTINGS_KEY = 'bingo_navideno_settings_v3';
const CHANNEL_NAME = 'navidad-2026-live';
const challenges = ['bingo', 'price', 'kahoot'];
const challengeNames = { bingo: 'Bingo', price: 'Precio justo', kahoot: 'Kahoot' };
const serviceUrls = { bingo: './bingo/', price: './price/' };
const teamEmojis = ['🎄', '🦌', '⭐', '🎁', '⛄', '🔔', '🍪', '🧝'];
const channel = 'BroadcastChannel' in window ? new BroadcastChannel(CHANNEL_NAME) : null;

const emptyScores = () => ({ bingo: {}, price: {}, kahoot: {} });
const defaultBingoSettings = () => ({ gridSize: 4, showArtist: true, soundEnabled: true, clipDurationSeconds: 15, volume: 80 });
const defaultState = () => ({ teams: [], scores: emptyScores(), bingoSettings: defaultBingoSettings(), presentationDone: false, revealedGifts: [], unlocked: 0, canOpen: true, rankingMode: 'live', finalRevealed: false, updatedAt: Date.now() });

function normalizeState(value) {
  const base = defaultState();
  if (!value || typeof value !== 'object') return base;
  const teams = Array.isArray(value.teams) ? value.teams.map((team, index) => ({
    id: String(team.id || `team-${Date.now()}-${index}`),
    name: String(team.name || `Equipo ${index + 1}`).trim(),
    emoji: String(team.emoji || teamEmojis[index % teamEmojis.length]),
    members: Array.isArray(team.members) ? team.members.map(String).map(name => name.trim()).filter(Boolean) : []
  })) : [];
  const scores = emptyScores();
  for (const challenge of challenges) for (const team of teams) scores[challenge][team.id] = Number(value.scores?.[challenge]?.[team.id]) || 0;
  const rawBingo = value.bingoSettings || {};
  const bingoSettings = {
    gridSize: [3, 4, 5].includes(Number(rawBingo.gridSize)) ? Number(rawBingo.gridSize) : 4,
    showArtist: rawBingo.showArtist !== false,
    soundEnabled: rawBingo.soundEnabled !== false,
    clipDurationSeconds: [0, 5, 10, 15, 20, 30].includes(Number(rawBingo.clipDurationSeconds)) ? Number(rawBingo.clipDurationSeconds) : 15,
    volume: Number.isFinite(Number(rawBingo.volume)) && rawBingo.volume !== ''
      ? Math.max(0, Math.min(100, Math.round(Number(rawBingo.volume))))
      : 80,
  };
  const legacyUnlocked = Math.max(0, Math.min(3, Number(value.unlocked) || 0));
  const revealedGifts = Array.isArray(value.revealedGifts)
    ? [...new Set(value.revealedGifts.map(Number).filter(index => Number.isInteger(index) && index >= 0 && index < 3))]
    : Array.from({ length: legacyUnlocked }, (_, index) => index);
  return { teams, scores, bingoSettings, presentationDone: Boolean(value.presentationDone), revealedGifts, unlocked: revealedGifts.length, canOpen: true, rankingMode: value.rankingMode === 'hidden' ? 'hidden' : value.rankingMode === 'final' ? 'final' : 'live', finalRevealed: Boolean(value.finalRevealed), updatedAt: Number(value.updatedAt) || Date.now() };
}

function readState() {
  try { return normalizeState(JSON.parse(localStorage.getItem(CONTROL_KEY))); } catch { return defaultState(); }
}

let state = readState();
function saveState(next = state) {
  state = normalizeState({ ...next, updatedAt: Date.now() });
  localStorage.setItem(CONTROL_KEY, JSON.stringify(state));
  localStorage.setItem(BINGO_SETTINGS_KEY, JSON.stringify({ ...state.bingoSettings, teamCount: Math.max(1, state.teams.length || 4) }));
  channel?.postMessage(state);
  return state;
}

const escapeHtml = value => String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
const totalFor = team => challenges.reduce((sum, challenge) => sum + (Number(state.scores[challenge][team.id]) || 0), 0);
const rankedTeams = () => [...state.teams].sort((a, b) => totalFor(b) - totalFor(a) || a.name.localeCompare(b.name));

const screenMode = new URLSearchParams(location.search).get('screen');
if (screenMode === 'ranking') {
  startRankingScreen();
} else {
  startPortal();
}

function startRankingScreen() {
  document.documentElement.classList.add('ranking-mode');
  document.body.innerHTML = '<main class="ranking-screen"><div class="ranking-snow" aria-hidden="true"></div><header class="ranking-header"><div class="ranking-brand"><span>✦</span><div><strong>CLASIFICACIÓN</strong><small>OLIMPIADAS DE NAVIDAD 2026</small></div></div><div class="live-pill"><i></i><span>EN DIRECTO</span></div></header><section id="ranking-content"></section><footer>Los puntos se actualizan automáticamente · <span>✦</span> Que gane el mejor equipo</footer></main>';
  const content = document.querySelector('#ranking-content');
  const render = () => {
    document.body.classList.toggle('final-ranking', state.finalRevealed);
    if (!state.teams.length) {
      content.innerHTML = '<div class="ranking-empty"><span>🏆</span><h1>Preparando los equipos…</h1><p>La clasificación aparecerá cuando el presentador añada los participantes.</p></div>';
      return;
    }
    if (state.rankingMode === 'hidden' && !state.finalRevealed) {
      content.innerHTML = '<div class="ranking-hidden"><div class="curtain-stars">✦ &nbsp; ✦ &nbsp; ✦</div><span class="mystery-gift">🎁</span><p>ÚLTIMA PRUEBA EN JUEGO</p><h1>Clasificación oculta</h1><h2>El resultado final será una sorpresa</h2><div class="waiting-dots"><i></i><i></i><i></i></div></div>';
      return;
    }
    const ranking = rankedTeams();
    const max = Math.max(1, ...ranking.map(totalFor));
    const heading = state.finalRevealed ? '<div class="final-title"><p>RESULTADO FINAL</p><h1>¡Tenemos ganadores!</h1></div><div class="confetti" aria-hidden="true">' + Array.from({ length: 60 }, (_, i) => `<i style="--x:${(i * 43) % 100}%;--delay:-${i % 7}s;--color:${['#d33e42', '#e7bd5a', '#fff', '#62b68b'][i % 4]}"></i>`).join('') + '</div>' : '<div class="ranking-title"><p>MARCADOR GENERAL</p><h1>Ranking en directo</h1></div>';
    let previousTotal = null;
    let displayedPosition = 0;
    const rows = ranking.map((team, index) => {
      const total = totalFor(team);
      if (total !== previousTotal) displayedPosition = index + 1;
      previousTotal = total;
      return `<article class="ranking-row place-${displayedPosition}" style="--delay:${index * .12}s"><b class="position">${displayedPosition}</b><span class="rank-emoji">${escapeHtml(team.emoji)}</span><div class="rank-team"><h2>${escapeHtml(team.name)}</h2><p>${team.members.map(escapeHtml).join(' · ') || 'Equipo preparado'}</p><div class="score-track"><i style="width:${Math.max(4, total / max * 100)}%"></i></div></div><strong class="total-score">${total}<small>PTS</small></strong></article>`;
    }).join('');
    content.innerHTML = `${heading}<div class="ranking-list">${rows}</div>`;
  };
  window.addEventListener('storage', event => { if (event.key === CONTROL_KEY) { state = readState(); render(); } });
  channel && (channel.onmessage = event => { state = normalizeState(event.data); render(); });
  render();
}

function startPortal() {
  if (screenMode === 'control') {
    document.body.classList.add('private-control-window');
    const controlTab = document.querySelector('.tabs [data-view="control"]');
    if (controlTab) controlTab.classList.add('is-active');
    document.querySelectorAll('.view').forEach(view => view.classList.toggle('is-active', view.id === 'control'));
  }
  const views = [...document.querySelectorAll('.view')];
  const tabs = [...document.querySelectorAll('.tab[data-view]')];
  const loadedFrames = new Set();
  let presentationIndex = 0;
  let firebaseUser = null;
  let firebaseMessage = '';

  function showView(name, updateHash = true) {
    const target = document.getElementById(name) || document.getElementById('home');
    views.forEach(view => view.classList.toggle('is-active', view === target));
    tabs.forEach(tab => tab.classList.toggle('is-active', tab.dataset.view === target.id));
    if (target.classList.contains('game-view')) loadFrame(target.id);
    if (target.id === 'teams') renderPresentation();
    if (target.id === 'control') renderControl();
    if (updateHash) history.replaceState(null, '', `#${target.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function loadFrame(name) {
    const frame = document.querySelector(`[data-frame="${name}"]`);
    const open = document.querySelector(`[data-open="${name}"]`);
    frame.src ||= serviceUrls[name];
    open.href = serviceUrls[name];
    if (!loadedFrames.has(name)) frame.addEventListener('load', () => frame.closest('.frame-wrap')?.classList.add('is-loaded'));
    loadedFrames.add(name);
  }

  function reloadGames() {
    for (const name of loadedFrames) {
      const frame = document.querySelector(`[data-frame="${name}"]`);
      if (frame) frame.src = frame.src;
    }
  }

  function openRanking() {
    const url = new URL(location.href); url.search = '?screen=ranking'; url.hash = '';
    window.open(url, 'navidad-ranking', 'popup=yes,width=1500,height=950');
  }
  function openControl() {
    const url = new URL(location.href); url.search = '?screen=control'; url.hash = '';
    window.open(url, 'navidad-control', 'popup=yes,width=1350,height=950');
  }

  function renderGifts() {
    document.querySelectorAll('[data-gift]').forEach(card => {
      const index = Number(card.dataset.gift);
      const revealed = state.revealedGifts.includes(index);
      const available = !revealed && state.teams.length > 0 && state.presentationDone;
      card.classList.toggle('is-revealed', revealed);
      card.classList.toggle('is-available', available);
      card.classList.toggle('is-locked', !revealed && !available);
      const status = card.querySelector('.gift-status');
      status.textContent = available ? 'Listo para abrir' : !state.teams.length ? 'Añade primero los equipos' : !state.presentationDone ? 'Presenta primero los equipos' : '';
      card.querySelector('.unwrap').disabled = !available;
    });
    const message = document.querySelector('#sequence-message');
    if (!state.teams.length) message.textContent = 'Presentad primero a los equipos. Después podréis abrir el primer regalo.';
    else if (!state.presentationDone) message.textContent = 'Los equipos están creados. Realizad su presentación antes de abrir el primer regalo.';
    else if (state.revealedGifts.length === 0) message.textContent = 'Los tres regalos están desbloqueados. Haced clic para descubrir qué prueba esconden.';
    else if (state.revealedGifts.length === 3) message.textContent = 'Todas las pruebas han sido reveladas. El desenlace está en vuestras manos.';
    else message.textContent = 'Los regalos restantes siguen preparados. Su contenido continúa oculto hasta abrirlos.';
  }

  function unwrapGift(index) {
    if (state.revealedGifts.includes(index) || !state.teams.length || !state.presentationDone) return;
    state.revealedGifts.push(index);
    state.unlocked = state.revealedGifts.length;
    if (index === 2) { state.rankingMode = 'hidden'; state.finalRevealed = false; }
    saveState(); renderAll();
  }

  function renderPresentation() {
    const stage = document.querySelector('#team-presentation');
    const roster = document.querySelector('#all-teams');
    const counter = document.querySelector('#presentation-counter');
    const finishButton = document.querySelector('#finish-presentation');
    if (!state.teams.length) {
      stage.innerHTML = '<div class="presentation-empty"><span>🎄</span><h2>Aún no hay equipos</h2><p>Añádelos desde el panel de control para comenzar la presentación.</p><button class="primary-action" data-view="control">Crear equipos</button></div>';
      roster.innerHTML = ''; counter.textContent = '0 / 0'; finishButton.disabled = true; return;
    }
    const totalSlides = state.teams.length + 1;
    presentationIndex = Math.max(0, Math.min(presentationIndex, totalSlides - 1));
    const isPresenterSlide = presentationIndex === state.teams.length;
    if (isPresenterSlide) {
      stage.innerHTML = '<article class="featured-team presenters-slide"><p>Y PARA GUIAR ESTA DINÁMICA…</p><div class="presenters-sparkles">✦ 🎄 ✦</div><h2>Vuestros presentadores</h2><div class="presenter-duo"><section><span>🎤</span><strong>Lydia</strong></section><i>+</i><section><span>🎙️</span><strong>Navarrito</strong></section></div><small>¡Que comiencen las Olimpiadas Navideñas!</small></article>';
    } else {
      const team = state.teams[presentationIndex];
      stage.innerHTML = `<article class="featured-team" style="--team-index:${presentationIndex}"><p>EQUIPO ${String(presentationIndex + 1).padStart(2, '0')}</p><span>${escapeHtml(team.emoji)}</span><h2>${escapeHtml(team.name)}</h2><div>${team.members.length ? team.members.map(member => `<b>${escapeHtml(member)}</b>`).join('') : '<b>Integrantes por confirmar</b>'}</div></article>`;
    }
    counter.textContent = `${presentationIndex + 1} / ${totalSlides}`;
    finishButton.disabled = !isPresenterSlide;
    finishButton.textContent = state.presentationDone ? 'Presentación completada ✓' : 'Finalizar presentación · Activar primera prueba →';
    document.querySelector('#previous-team').disabled = presentationIndex === 0;
    document.querySelector('#next-team').disabled = isPresenterSlide;
    roster.innerHTML = '';
  }

  function renderControl() {
    const admin = document.querySelector('#team-admin-list');
    admin.innerHTML = state.teams.length ? state.teams.map(team => `<article class="admin-team"><div class="admin-team-head"><span>${escapeHtml(team.emoji)}</span><div><strong>${escapeHtml(team.name)}</strong><small>${team.members.length} integrantes</small></div><button data-delete-team="${team.id}" title="Eliminar equipo">×</button></div><div class="member-chips">${team.members.map((member, index) => `<span>${escapeHtml(member)}<button data-remove-member="${team.id}" data-member-index="${index}">×</button></span>`).join('')}</div><form data-member-form="${team.id}"><input name="member" maxlength="50" placeholder="Añadir integrante"><button>＋</button></form></article>`).join('') : '<div class="admin-empty">Añade el primer equipo para comenzar.</div>';
    const sequence = document.querySelector('#sequence-control');
    sequence.innerHTML = `<ol>${challenges.map((challenge, index) => { const revealed = state.revealedGifts.includes(index); return `<li class="${revealed ? 'done' : 'ready'}"><b>${revealed ? '✓' : index + 1}</b><span>${revealed ? challengeNames[challenge] : 'Prueba secreta'}<small>${revealed ? 'Regalo abierto' : 'Desbloqueado · nombre oculto'}</small></span></li>`; }).join('')}</ol><p class="sequence-hint">Los tres regalos pueden abrirse. Cada nombre se descubre al hacer clic.</p>`;
    renderScores();
    renderBingoSettings();
    document.querySelector('#hide-ranking').disabled = state.rankingMode === 'hidden' && !state.finalRevealed;
    document.querySelector('#reveal-final').disabled = !state.teams.length;
  }

  function renderScores() {
    const table = document.querySelector('#score-table');
    if (!state.teams.length) { table.innerHTML = '<div class="admin-empty">Crea los equipos para activar el marcador.</div>'; return; }
    table.innerHTML = `<div class="score-grid score-head"><span>Equipo</span>${challenges.map(challenge => `<span>${challengeNames[challenge]}${challenge === 'price' ? '<small>AUTO</small>' : ''}</span>`).join('')}<span>Total</span></div>${state.teams.map(team => `<div class="score-grid score-row"><div class="score-team"><span>${escapeHtml(team.emoji)}</span><strong>${escapeHtml(team.name)}</strong></div>${challenges.map(challenge => `<label><button data-score-step="-1" data-score-team="${team.id}" data-score-challenge="${challenge}">−</button><input type="number" min="0" step="1" value="${state.scores[challenge][team.id] || 0}" data-score-team="${team.id}" data-score-challenge="${challenge}" aria-label="Puntos ${challengeNames[challenge]} de ${escapeHtml(team.name)}"><button data-score-step="1" data-score-team="${team.id}" data-score-challenge="${challenge}">＋</button></label>`).join('')}<strong class="row-total">${totalFor(team)}<small> pts</small></strong></div>`).join('')}`;
  }

  function renderBingoSettings() {
    const settings = state.bingoSettings;
    document.querySelector('#bingo-settings').innerHTML = `<div class="bingo-settings-grid">
      <div class="setting-control"><div><strong>Tamaño del cartón</strong><small>Cuadrícula por equipo</small></div><div class="option-buttons">${[3, 4, 5].map(size => `<button data-bingo-setting="gridSize" data-setting-value="${size}" class="${settings.gridSize === size ? 'active' : ''}">${size}×${size}</button>`).join('')}</div></div>
      <div class="setting-control"><div><strong>Duración de cada canción</strong><small>Tiempo antes de pausar</small></div><div class="option-buttons">${[5, 10, 15, 20, 30, 0].map(seconds => `<button data-bingo-setting="clipDurationSeconds" data-setting-value="${seconds}" class="${settings.clipDurationSeconds === seconds ? 'active' : ''}">${seconds === 0 ? 'Manual' : `${seconds}s`}</button>`).join('')}</div></div>
      <label class="setting-control volume-control"><div><strong>Volumen</strong><small>Nivel del reproductor</small></div><div><input id="bingo-volume" type="range" min="0" max="100" value="${settings.volume}"><b>${settings.volume}%</b></div></label>
      <div class="setting-control"><div><strong>Mostrar artista</strong><small>En escenario y cartones</small></div><div class="option-buttons"><button data-bingo-setting="showArtist" data-setting-value="true" class="${settings.showArtist ? 'active' : ''}">Sí</button><button data-bingo-setting="showArtist" data-setting-value="false" class="${!settings.showArtist ? 'active' : ''}">No</button></div></div>
      <div class="setting-control"><div><strong>Efectos del juego</strong><small>Sonidos de línea y bingo</small></div><div class="option-buttons"><button data-bingo-setting="soundEnabled" data-setting-value="true" class="${settings.soundEnabled ? 'active' : ''}">Activados</button><button data-bingo-setting="soundEnabled" data-setting-value="false" class="${!settings.soundEnabled ? 'active' : ''}">Desactivados</button></div></div>
    </div><p class="settings-saved">Los cambios se aplican automáticamente al bingo abierto.</p>`;
  }

  function renderFirebaseControl() {
    const target = document.querySelector('#firebase-control');
    if (!isFirebaseConfigured) {
      target.innerHTML = '<div class="firebase-state not-configured"><b>Firebase aún no está conectado</b><p>Añade las seis variables de Firebase al repositorio de GitHub y vuelve a publicar. Las instrucciones están en el README.</p></div>';
      return;
    }
    if (firebaseUser) {
      target.innerHTML = `<div class="firebase-state connected"><div><i></i><b>Conectado a ${escapeHtml(firebaseProjectId)}</b><p>Sesión iniciada como ${escapeHtml(firebaseUser.email || 'administrador')}. Las canciones y ajustes se guardan en Firestore.</p>${firebaseMessage ? `<small>${escapeHtml(firebaseMessage)}</small>` : ''}</div><button id="firebase-logout" class="secondary-action">Cerrar sesión</button></div>`;
      return;
    }
    target.innerHTML = `<div class="firebase-state"><div><b>Base de datos disponible</b><p>Inicia sesión con el usuario administrador creado en Firebase Authentication.</p></div><form id="firebase-login"><input name="email" type="email" autocomplete="username" placeholder="Correo administrador" required><input name="password" type="password" autocomplete="current-password" placeholder="Contraseña" required><button>Conectar</button></form>${firebaseMessage ? `<small class="firebase-error">${escapeHtml(firebaseMessage)}</small>` : ''}</div>`;
  }

  async function syncRemoteSettings() {
    if (!firebaseUser) return;
    try {
      await saveRemoteBingoSettings({ ...state.bingoSettings, teamCount: Math.max(1, state.teams.length || 4) });
      firebaseMessage = 'Configuración guardada en la nube.';
    } catch (error) {
      firebaseMessage = error instanceof Error ? error.message : 'No se pudo guardar en Firebase.';
    }
    renderFirebaseControl();
  }

  function setupFirebase() {
    renderFirebaseControl();
    if (!isFirebaseConfigured) return;
    observeFirebaseAuth(user => { firebaseUser = user; firebaseMessage = ''; renderFirebaseControl(); });
    subscribeBingoConfig(data => {
      if (!data?.settings) return;
      state.bingoSettings = { ...state.bingoSettings, ...data.settings };
      saveState(); renderBingoSettings();
    }, error => { firebaseMessage = error?.message || 'No se pudo leer Firestore.'; renderFirebaseControl(); });
  }

  function renderAll() { renderGifts(); renderPresentation(); renderControl(); }

  document.addEventListener('click', event => {
    const viewButton = event.target.closest('[data-view]');
    if (viewButton) { event.preventDefault(); if (viewButton.dataset.view === 'control') { openControl(); return; } showView(viewButton.dataset.view); return; }
    if (event.target.closest('[data-open-ranking]')) { openRanking(); return; }
    const gift = event.target.closest('[data-gift] .unwrap');
    if (gift) { unwrapGift(Number(gift.closest('[data-gift]').dataset.gift)); return; }
    const present = event.target.closest('[data-present-team]');
    if (present) { presentationIndex = Number(present.dataset.presentTeam); renderPresentation(); return; }
    const deleteTeam = event.target.closest('[data-delete-team]');
    if (deleteTeam && confirm('¿Eliminar este equipo y todos sus puntos?')) {
      const id = deleteTeam.dataset.deleteTeam; state.teams = state.teams.filter(team => team.id !== id); state.presentationDone = false; for (const challenge of challenges) delete state.scores[challenge][id]; saveState(); reloadGames(); renderAll(); return;
    }
    const removeMember = event.target.closest('[data-remove-member]');
    if (removeMember) { const team = state.teams.find(item => item.id === removeMember.dataset.removeMember); team?.members.splice(Number(removeMember.dataset.memberIndex), 1); saveState(); renderAll(); return; }
    const scoreStep = event.target.closest('[data-score-step]');
    if (scoreStep) { const { scoreTeam, scoreChallenge } = scoreStep.dataset; state.scores[scoreChallenge][scoreTeam] = Math.max(0, (Number(state.scores[scoreChallenge][scoreTeam]) || 0) + Number(scoreStep.dataset.scoreStep)); saveState(); renderScores(); return; }
    const bingoSetting = event.target.closest('[data-bingo-setting]');
    if (bingoSetting) {
      const key = bingoSetting.dataset.bingoSetting;
      const raw = bingoSetting.dataset.settingValue;
      state.bingoSettings[key] = raw === 'true' ? true : raw === 'false' ? false : Number(raw);
      saveState(); renderBingoSettings(); void syncRemoteSettings(); return;
    }
    const bingoTool = event.target.closest('[data-open-bingo-section]');
    if (bingoTool) {
      const section = bingoTool.dataset.openBingoSection;
      window.open(`${serviceUrls.bingo}?section=${encodeURIComponent(section)}`, '_blank', 'noopener');
      return;
    }
  });

  document.querySelector('#team-form').addEventListener('submit', event => {
    event.preventDefault(); const data = new FormData(event.currentTarget); const name = String(data.get('name')).trim(); if (!name) return;
    const id = `team-${Date.now()}-${Math.random().toString(16).slice(2)}`; const members = String(data.get('members') || '').split(',').map(item => item.trim()).filter(Boolean);
    state.teams.push({ id, name, emoji: String(data.get('emoji') || teamEmojis[state.teams.length % teamEmojis.length]), members }); state.presentationDone = false; for (const challenge of challenges) state.scores[challenge][id] = 0;
    saveState(); event.currentTarget.reset(); event.currentTarget.elements.emoji.value = teamEmojis[state.teams.length % teamEmojis.length]; reloadGames(); renderAll();
  });

  document.querySelector('#team-admin-list').addEventListener('submit', event => {
    const form = event.target.closest('[data-member-form]'); if (!form) return; event.preventDefault(); const input = form.elements.member; const member = input.value.trim(); if (!member) return; state.teams.find(team => team.id === form.dataset.memberForm)?.members.push(member); saveState(); renderAll();
  });

  document.querySelector('#score-table').addEventListener('input', event => {
    if (!event.target.matches('input[data-score-team]')) return; const { scoreTeam, scoreChallenge } = event.target.dataset; state.scores[scoreChallenge][scoreTeam] = Math.max(0, Number(event.target.value) || 0); saveState(); document.querySelectorAll('.score-row').forEach((row, index) => row.querySelector('.row-total').innerHTML = `${totalFor(state.teams[index])}<small> pts</small>`);
  });

  document.querySelector('#bingo-settings').addEventListener('input', event => {
    if (event.target.id !== 'bingo-volume') return;
    state.bingoSettings.volume = Number(event.target.value);
    saveState();
    event.target.nextElementSibling.textContent = `${state.bingoSettings.volume}%`;
    void syncRemoteSettings();
  });

  document.querySelector('#firebase-control').addEventListener('submit', async event => {
    const form = event.target.closest('#firebase-login');
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    firebaseMessage = 'Conectando…'; renderFirebaseControl();
    try {
      await loginFirebaseAdmin(String(data.get('email')), String(data.get('password')));
      await saveRemoteBingoSettings({ ...state.bingoSettings, teamCount: Math.max(1, state.teams.length || 4) });
      firebaseMessage = 'Conexión completada.';
    } catch (error) {
      firebaseMessage = error instanceof Error ? error.message : 'No se pudo iniciar sesión.';
    }
    renderFirebaseControl();
  });

  document.querySelector('#firebase-control').addEventListener('click', async event => {
    if (!event.target.closest('#firebase-logout')) return;
    await logoutFirebaseAdmin();
  });

  document.querySelector('#sequence-control').addEventListener('click', event => { if (!event.target.closest('#complete-challenge')) return; state.canOpen = true; saveState(); renderAll(); showView('home'); });
  document.querySelector('#previous-team').addEventListener('click', () => { presentationIndex -= 1; renderPresentation(); });
  document.querySelector('#next-team').addEventListener('click', () => { presentationIndex += 1; renderPresentation(); });
  document.querySelector('#finish-presentation').addEventListener('click', () => { if (!state.teams.length) return; state.presentationDone = true; saveState(); renderAll(); showView('home'); });
  document.querySelector('#hide-ranking').addEventListener('click', () => { state.rankingMode = 'hidden'; state.finalRevealed = false; saveState(); renderControl(); });
  document.querySelector('#reveal-final').addEventListener('click', () => { state.rankingMode = 'final'; state.finalRevealed = true; saveState(); renderControl(); openRanking(); });
  document.querySelector('#reset-event').addEventListener('click', () => { if (!confirm('¿Reiniciar pruebas y puntuaciones? Los equipos se conservarán.')) return; state.scores = emptyScores(); for (const challenge of challenges) for (const team of state.teams) state.scores[challenge][team.id] = 0; state.presentationDone = false; state.revealedGifts = []; state.unlocked = 0; state.canOpen = true; state.rankingMode = 'live'; state.finalRevealed = false; saveState(); renderAll(); showView('teams'); });

  window.addEventListener('storage', event => { if (event.key === CONTROL_KEY) { state = readState(); renderAll(); } });
  channel && (channel.onmessage = event => { state = normalizeState(event.data); renderAll(); });
  const initialView = screenMode === 'control' ? 'control' : (location.hash.slice(1) === 'control' ? 'home' : (location.hash.slice(1) || 'home'));
  showView(initialView, false); renderAll(); setupFirebase();
}
