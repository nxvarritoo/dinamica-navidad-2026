const CONTROL_KEY = 'navidad-2026-control-v2';
const CHANNEL_NAME = 'navidad-2026-live';
const challenges = ['bingo', 'price', 'kahoot'];
const challengeNames = { bingo: 'Bingo', price: 'Precio justo', kahoot: 'Kahoot' };
const serviceUrls = { bingo: './bingo/', price: './price/' };
const teamEmojis = ['🎄', '🦌', '⭐', '🎁', '⛄', '🔔', '🍪', '🧝'];
const channel = 'BroadcastChannel' in window ? new BroadcastChannel(CHANNEL_NAME) : null;

const emptyScores = () => ({ bingo: {}, price: {}, kahoot: {} });
const defaultState = () => ({ teams: [], scores: emptyScores(), presentationDone: false, unlocked: 0, canOpen: true, rankingMode: 'live', finalRevealed: false, updatedAt: Date.now() });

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
  return { teams, scores, presentationDone: Boolean(value.presentationDone), unlocked: Math.max(0, Math.min(3, Number(value.unlocked) || 0)), canOpen: value.canOpen !== false, rankingMode: value.rankingMode === 'hidden' ? 'hidden' : value.rankingMode === 'final' ? 'final' : 'live', finalRevealed: Boolean(value.finalRevealed), updatedAt: Number(value.updatedAt) || Date.now() };
}

function readState() {
  try { return normalizeState(JSON.parse(localStorage.getItem(CONTROL_KEY))); } catch { return defaultState(); }
}

let state = readState();
function saveState(next = state) {
  state = normalizeState({ ...next, updatedAt: Date.now() });
  localStorage.setItem(CONTROL_KEY, JSON.stringify(state));
  channel?.postMessage(state);
  return state;
}

const escapeHtml = value => String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
const totalFor = team => challenges.reduce((sum, challenge) => sum + (Number(state.scores[challenge][team.id]) || 0), 0);
const rankedTeams = () => [...state.teams].sort((a, b) => totalFor(b) - totalFor(a) || a.name.localeCompare(b.name));

if (new URLSearchParams(location.search).get('screen') === 'ranking') {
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
    content.innerHTML = `${heading}<div class="ranking-list">${ranking.map((team, index) => `<article class="ranking-row place-${index + 1}" style="--delay:${index * .12}s"><b class="position">${index + 1}</b><span class="rank-emoji">${escapeHtml(team.emoji)}</span><div class="rank-team"><h2>${escapeHtml(team.name)}</h2><p>${team.members.map(escapeHtml).join(' · ') || 'Equipo preparado'}</p><div class="score-track"><i style="width:${Math.max(4, totalFor(team) / max * 100)}%"></i></div></div><strong class="total-score">${totalFor(team)}<small>PTS</small></strong></article>`).join('')}</div>`;
  };
  window.addEventListener('storage', event => { if (event.key === CONTROL_KEY) { state = readState(); render(); } });
  channel && (channel.onmessage = event => { state = normalizeState(event.data); render(); });
  render();
}

function startPortal() {
  const views = [...document.querySelectorAll('.view')];
  const tabs = [...document.querySelectorAll('.tab[data-view]')];
  const loadedFrames = new Set();
  let presentationIndex = 0;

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

  function renderGifts() {
    document.querySelectorAll('[data-gift]').forEach(card => {
      const index = Number(card.dataset.gift);
      const revealed = index < state.unlocked;
      const available = index === state.unlocked && state.canOpen && state.teams.length > 0 && state.presentationDone;
      card.classList.toggle('is-revealed', revealed);
      card.classList.toggle('is-available', available);
      card.classList.toggle('is-locked', !revealed && !available);
      const status = card.querySelector('.gift-status');
      status.textContent = available ? 'Listo para abrir' : !state.teams.length && index === 0 ? 'Añade primero los equipos' : !state.presentationDone && index === 0 ? 'Presenta primero los equipos' : 'Bloqueado';
      card.querySelector('.unwrap').disabled = !available;
    });
    const message = document.querySelector('#sequence-message');
    if (!state.teams.length) message.textContent = 'Presentad primero a los equipos. Después podréis abrir el primer regalo.';
    else if (!state.presentationDone) message.textContent = 'Los equipos están creados. Realizad su presentación antes de abrir el primer regalo.';
    else if (state.unlocked === 0) message.textContent = 'Los equipos están preparados. Ya podéis descubrir la primera prueba.';
    else if (state.unlocked === 3) message.textContent = 'Todas las pruebas han sido reveladas. El desenlace está en vuestras manos.';
    else if (!state.canOpen) message.textContent = 'Prueba en curso. El presentador desbloqueará el siguiente regalo al terminar.';
    else message.textContent = 'La siguiente prueba ya está preparada. ¿Abrimos el regalo?';
  }

  function unwrapGift(index) {
    if (index !== state.unlocked || !state.canOpen || !state.teams.length || !state.presentationDone) return;
    state.unlocked += 1;
    state.canOpen = false;
    if (state.unlocked === 3) { state.rankingMode = 'hidden'; state.finalRevealed = false; }
    saveState(); renderAll();
  }

  function renderPresentation() {
    const stage = document.querySelector('#team-presentation');
    const roster = document.querySelector('#all-teams');
    const counter = document.querySelector('#presentation-counter');
    if (!state.teams.length) {
      stage.innerHTML = '<div class="presentation-empty"><span>🎄</span><h2>Aún no hay equipos</h2><p>Añádelos desde el panel de control para comenzar la presentación.</p><button class="primary-action" data-view="control">Crear equipos</button></div>';
      roster.innerHTML = ''; counter.textContent = '0 / 0'; document.querySelector('#finish-presentation').disabled = true; return;
    }
    presentationIndex = Math.max(0, Math.min(presentationIndex, state.teams.length - 1));
    const team = state.teams[presentationIndex];
    stage.innerHTML = `<article class="featured-team" style="--team-index:${presentationIndex}"><p>EQUIPO ${String(presentationIndex + 1).padStart(2, '0')}</p><span>${escapeHtml(team.emoji)}</span><h2>${escapeHtml(team.name)}</h2><div>${team.members.length ? team.members.map(member => `<b>${escapeHtml(member)}</b>`).join('') : '<b>Integrantes por confirmar</b>'}</div></article>`;
    counter.textContent = `${presentationIndex + 1} / ${state.teams.length}`;
    document.querySelector('#finish-presentation').disabled = false;
    document.querySelector('#finish-presentation').textContent = state.presentationDone ? 'Presentación completada ✓' : 'Equipos presentados · Activar primera prueba →';
    document.querySelector('#previous-team').disabled = presentationIndex === 0;
    document.querySelector('#next-team').disabled = presentationIndex === state.teams.length - 1;
    roster.innerHTML = state.teams.map((item, index) => `<button class="roster-team ${index === presentationIndex ? 'is-active' : ''}" data-present-team="${index}"><span>${escapeHtml(item.emoji)}</span><div><small>EQUIPO ${index + 1}</small><strong>${escapeHtml(item.name)}</strong></div></button>`).join('');
  }

  function renderControl() {
    const admin = document.querySelector('#team-admin-list');
    admin.innerHTML = state.teams.length ? state.teams.map(team => `<article class="admin-team"><div class="admin-team-head"><span>${escapeHtml(team.emoji)}</span><div><strong>${escapeHtml(team.name)}</strong><small>${team.members.length} integrantes</small></div><button data-delete-team="${team.id}" title="Eliminar equipo">×</button></div><div class="member-chips">${team.members.map((member, index) => `<span>${escapeHtml(member)}<button data-remove-member="${team.id}" data-member-index="${index}">×</button></span>`).join('')}</div><form data-member-form="${team.id}"><input name="member" maxlength="50" placeholder="Añadir integrante"><button>＋</button></form></article>`).join('') : '<div class="admin-empty">Añade el primer equipo para comenzar.</div>';
    const sequence = document.querySelector('#sequence-control');
    const active = state.unlocked ? state.unlocked - 1 : 0;
    sequence.innerHTML = `<ol>${challenges.map((challenge, index) => `<li class="${index < state.unlocked ? 'done' : index === state.unlocked && state.canOpen ? 'ready' : ''}"><b>${index < state.unlocked ? '✓' : index + 1}</b><span>${index < state.unlocked ? challengeNames[challenge] : 'Prueba secreta'}<small>${index < state.unlocked ? 'Regalo abierto' : index === state.unlocked && state.canOpen ? 'Lista para abrir' : 'Bloqueada'}</small></span></li>`).join('')}</ol>${state.unlocked > 0 && state.unlocked < 3 && !state.canOpen ? `<button id="complete-challenge" class="complete-action">Finalizar ${challengeNames[challenges[active]]} y preparar siguiente →</button>` : state.unlocked === 0 ? '<p class="sequence-hint">Abre el primer regalo desde la pantalla de pruebas.</p>' : state.unlocked === 3 ? '<p class="sequence-hint">Todas las pruebas están abiertas.</p>' : '<p class="sequence-hint">El siguiente regalo está listo en la pantalla principal.</p>'}`;
    renderScores();
    document.querySelector('#hide-ranking').disabled = state.rankingMode === 'hidden' && !state.finalRevealed;
    document.querySelector('#reveal-final').disabled = !state.teams.length;
  }

  function renderScores() {
    const table = document.querySelector('#score-table');
    if (!state.teams.length) { table.innerHTML = '<div class="admin-empty">Crea los equipos para activar el marcador.</div>'; return; }
    table.innerHTML = `<div class="score-grid score-head"><span>Equipo</span>${challenges.map(challenge => `<span>${challengeNames[challenge]}${challenge === 'price' ? '<small>AUTO</small>' : ''}</span>`).join('')}<span>Total</span></div>${state.teams.map(team => `<div class="score-grid score-row"><div class="score-team"><span>${escapeHtml(team.emoji)}</span><strong>${escapeHtml(team.name)}</strong></div>${challenges.map(challenge => `<label><button data-score-step="-1" data-score-team="${team.id}" data-score-challenge="${challenge}">−</button><input type="number" min="0" step="1" value="${state.scores[challenge][team.id] || 0}" data-score-team="${team.id}" data-score-challenge="${challenge}" aria-label="Puntos ${challengeNames[challenge]} de ${escapeHtml(team.name)}"><button data-score-step="1" data-score-team="${team.id}" data-score-challenge="${challenge}">＋</button></label>`).join('')}<strong class="row-total">${totalFor(team)}<small> pts</small></strong></div>`).join('')}`;
  }

  function renderAll() { renderGifts(); renderPresentation(); renderControl(); }

  document.addEventListener('click', event => {
    const viewButton = event.target.closest('[data-view]');
    if (viewButton) { event.preventDefault(); showView(viewButton.dataset.view); return; }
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

  document.querySelector('#sequence-control').addEventListener('click', event => { if (!event.target.closest('#complete-challenge')) return; state.canOpen = true; saveState(); renderAll(); showView('home'); });
  document.querySelector('#previous-team').addEventListener('click', () => { presentationIndex -= 1; renderPresentation(); });
  document.querySelector('#next-team').addEventListener('click', () => { presentationIndex += 1; renderPresentation(); });
  document.querySelector('#finish-presentation').addEventListener('click', () => { if (!state.teams.length) return; state.presentationDone = true; saveState(); renderAll(); showView('home'); });
  document.querySelector('#hide-ranking').addEventListener('click', () => { state.rankingMode = 'hidden'; state.finalRevealed = false; saveState(); renderControl(); });
  document.querySelector('#reveal-final').addEventListener('click', () => { state.rankingMode = 'final'; state.finalRevealed = true; saveState(); renderControl(); openRanking(); });
  document.querySelector('#reset-event').addEventListener('click', () => { if (!confirm('¿Reiniciar pruebas y puntuaciones? Los equipos se conservarán.')) return; state.scores = emptyScores(); for (const challenge of challenges) for (const team of state.teams) state.scores[challenge][team.id] = 0; state.presentationDone = false; state.unlocked = 0; state.canOpen = true; state.rankingMode = 'live'; state.finalRevealed = false; saveState(); renderAll(); showView('teams'); });

  window.addEventListener('storage', event => { if (event.key === CONTROL_KEY) { state = readState(); renderAll(); } });
  channel && (channel.onmessage = event => { state = normalizeState(event.data); renderAll(); });
  showView(location.hash.slice(1) || 'home', false); renderAll();
}
