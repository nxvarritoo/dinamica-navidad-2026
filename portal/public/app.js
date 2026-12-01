const views = [...document.querySelectorAll('.view')];
const viewButtons = [...document.querySelectorAll('[data-view]')];
const tabs = [...document.querySelectorAll('.tab[data-view]')];
const serviceUrls = { bingo: './bingo/', price: './price/' };
const loadedFrames = new Set();

function showView(name, updateHash = true) {
  const target = document.getElementById(name) || document.getElementById('home');
  views.forEach(view => view.classList.toggle('is-active', view === target));
  tabs.forEach(tab => tab.classList.toggle('is-active', tab.dataset.view === target.id));
  if (target.classList.contains('game-view')) loadFrame(target.id);
  if (updateHash) history.replaceState(null, '', `#${target.id}`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function loadFrame(name) {
  if (loadedFrames.has(name)) return;
  const frame = document.querySelector(`[data-frame="${name}"]`);
  const open = document.querySelector(`[data-open="${name}"]`);
  const url = serviceUrls[name];
  frame.src = url;
  open.href = url;
  frame.addEventListener('load', () => frame.closest('.frame-wrap')?.classList.add('is-loaded'));
  loadedFrames.add(name);
}

viewButtons.forEach(button => button.addEventListener('click', event => {
  event.preventDefault();
  showView(button.dataset.view);
}));

function markGamesReady() {
  for (const name of Object.keys(serviceUrls)) {
    const badge = document.querySelector(`[data-status="${name}"]`);
    if (!badge) continue;
    badge.className = 'status is-ready';
    badge.innerHTML = '<i></i> Listo para jugar';
  }
}

showView(location.hash.slice(1) || 'home', false);
markGamesReady();
