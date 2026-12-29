// Only load the local renderer on a riverside visit.
const host = document.getElementById('landscape');
const toggle = document.getElementById('toggle');
const hint = document.getElementById('drag');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// ?mode=2d forces the illustration view (checklists, recording, weak machines); the toggle is then hidden.
const forced2d = new URLSearchParams(location.search).get('mode') === '2d';
let enabled = !reduced.matches && !forced2d;
let scene, visitors = 0, genders = [], failed = false;

function fallback() {
  failed = true;
  toggle.hidden = hint.hidden = true;
  scene?.stop();
}

async function display() {
  scene?.stop();
  toggle.hidden = !visitors || failed || forced2d;
  hint.hidden = true;
  if (toggle.hidden) return;
  toggle.textContent = enabled ? '切换 2D' : '查看 3D';
  if (!enabled) return;
  try {
    const {buildRiver} = await import('./river.js');
    if (!visitors || !enabled || failed) return;
    scene ??= buildRiver(host, fallback);
    scene.start(genders, reduced.matches);
    hint.hidden = false;
  } catch (error) {
    console.warn('3D 场景不可用，显示校园插画', error);
    fallback();
  }
}

toggle.onclick = () => {
  enabled = !enabled;
  display();
};

window.campusStage = {
  react(node) { scene?.react(node); },
  show(snapshot) {
    const river = snapshot.stage === 'EVENT' && snapshot.place === '丽娃河畔';
    genders = river ? [snapshot.players[snapshot.me].gender || 'M', ...(snapshot.peerGenders || [])]
                    : [];
    visitors = genders.length;
    display();
  }
};
if (typeof model !== 'undefined' && model) window.campusStage.show(model);
