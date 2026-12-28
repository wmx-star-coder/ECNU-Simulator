'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const sessionKey = 'ecnu.session.v1';
let session = JSON.parse(sessionStorage.getItem(sessionKey) || 'null');
let model, busy = false, previous = '', lastError = '';
let polling = false, queued = null;
function error(msg) {
  $('error').textContent = $('start').open ? '' : msg;
  $('modeError').textContent = $('start').open ? msg : '';
  lastError = msg;
}
function home() {
  sessionStorage.removeItem(sessionKey);
  sessionStorage.removeItem(dayKey);
  location.reload();
}
async function call(op,extra={}) {
  if (busy) return;
  busy = true;
  polling = op === 'state';
  const control = new AbortController();
  const timer = setTimeout(()=>control.abort(),5000);
  try {
    const r = await fetch('/api',{method:'POST',headers:{'X-ECNU':'1'},
      body:new URLSearchParams({op,...session,...extra}),signal:control.signal});
    const data = await r.json();
    if (!r.ok) {
      if (op === 'state') {
        sessionStorage.removeItem(sessionKey); session = null;
        $('game').hidden = true; $('home').hidden = false;
      }
      error(data.error || '操作失败'); return;
    }
    if (data.token) {
      $('start').close();
      previous = '';
      delete $('actions').dataset.key;
      $('journal').open = false;
      $('entries').replaceChildren();
      sessionStorage.removeItem(dayKey);
      sessionStorage.removeItem(routeKey);
      session = {room:data.room,token:data.token};
      sessionStorage.setItem(sessionKey,JSON.stringify(session));
      delete data.token;
    }
    if (op !== 'state' || lastError.startsWith('连接') || model?.turn !== data.turn) error('');
    model = data; render(data);
  } catch(e) {
    error('连接暂时中断，请检查主机。' + (session ? '正在自动重试…' : '请稍后重试。'));
    console.warn(e);
  } finally {
    clearTimeout(timer);
    busy = polling = false;
    const pending = queued;
    queued = null;
    if (pending?.isConnected && session) pending.click();
  }
}
const routeKey = 'ecnu.route.v1';
const dayKey = 'ecnu.day.v1';
const labels = ['学业','精力','心情','零钱'];

function renderStats(s) {
  if (s.stage === 'LOBBY') {
    $('stats').replaceChildren();
    return;
  }
  // Use only observed snapshots. A reconnect may have skipped a whole day.
  if (s.stage === 'PLAN' || s.stage === 'EVENT') {
    sessionStorage.setItem(dayKey, JSON.stringify({room:s.room, day:s.day, stats:s.stats}));
  }
  const before = JSON.parse(sessionStorage.getItem(dayKey) || 'null');
  const known = before?.room === s.room && before.day === s.day;
  $('stats').innerHTML = s.stats.map((value,i) => {
    const delta = known ? value - before.stats[i] : 0;
    const change = delta ? `<em class="${delta<0?'loss':''}">${delta>0?'+':''}${delta}</em>` : '';
    const meter = i < 3 ? `<span class="meter" aria-hidden="true"><i style="width:${value}%;--initial:${value-delta}%"></i></span>` : '';
    return `<div><small>${labels[i]}</small><b>${value}${i===3?' 元':''}</b>${change}${meter}</div>`;
  }).join('');
}

function renderStory(s) {
  const peers = s.peers || [];
  const titles = {
    LOBBY:'等大家到齐', PLAN:'今天去哪儿？',
    EVENT:s.place + (peers.length ? ' · 校园偶遇' : ' · 独自探索'),
    REPORT:'今天的小结', END:'这一周的结局'
  };
  $('phase').textContent = s.stage === 'LOBBY' ? '联机大厅' :
    `周${'一二三四五'[s.day-1]}　 /　 第 ${s.day} 天，共 ${s.days} 天`;
  // 每个事件场景两道题先后出现，标题上标出当前是第几题。
  const ask = s.stage === 'EVENT' && s.questions ? ` · 第 ${s.question} / ${s.questions} 题` : '';
  $('title').textContent = titles[s.stage] + ask;
  $('week').innerHTML = s.day ? Array.from({length:s.days},(_,i)=>
    `<i class="${i<s.day?'filled':''}"></i>`).join('') : '';
  const story = $('story');
  switch (s.stage) {
    case 'LOBBY':
      story.innerHTML = `<p>请同学打开同一游戏网址，输入下方房间码。</p>
        <div class="code">${esc(s.room)}</div><p>开局后将锁定名单，最多 3 人。</p>`;
      break;
    case 'END':
      story.innerHTML = `<h3>${esc(s.players[s.me].ending)}</h3>
        <p class="note">${esc(s.diary.at(-1))}</p>`;
      break;
    case 'REPORT':
      story.innerHTML = `<p class="note">${esc(s.diary.at(-1))}</p>`;
      break;
    default:
      story.innerHTML = (peers.length ? `<h3>遇见了 ${peers.map(esc).join('、')}</h3>` : '') +
        `<p>${esc(s.prompt)}</p>`;
      if (s.stage === 'PLAN' && !s.solo) {
        story.innerHTML += '<p class="tip">同一天选到同一个地点，就会遇见同学。</p>';
      }
  }
  $('journal').hidden = !s.diary.length;
  const place = ['图书馆','河西食堂','快递站','丽娃河畔'].indexOf(s.place);
  const route = JSON.parse(sessionStorage.getItem(routeKey) || '{}');
  if (s.stage === 'EVENT' && place >= 0) {
    route[s.day] = place;
    sessionStorage.setItem(routeKey,JSON.stringify(route));
  }
  if ($('entries').childElementCount !== s.diary.length) {
    $('entries').innerHTML = s.diary.map((text,i) => {
      const image = route[i+1] === undefined ? '' :
        `<span class="photo" data-place="${route[i+1]}"><span class="painting"></span></span>`;
      return `<p class="entry">${image}<span>${esc(text)}</span></p>`;
    }).reverse().join('');
  }
  if (s.stage === 'END') $('journal').open = true;
  $('keepsake').dataset.place = route[s.day] ?? 3;
  renderStats(s);
  $('game').dataset.stage = s.stage;
  $('landscape').hidden = s.stage !== 'EVENT';
  $('landscape').dataset.place = place;
  $('actors').replaceChildren();
  if (place >= 0 && place < 3) {
    const genders = [s.players[s.me].gender,...(s.peerGenders || [])];
    const names = [s.players[s.me].name,...peers];
    names.forEach((name,i) => {
      const actor = document.createElement('span');
      actor.title = name;
      actor.dataset.gender = genders[i] || 'M';
      $('actors').append(actor);
    });
  }
  window.campusStage?.show(s);
}

// Leave wording and values to the server. Keep signed changes on one line.
function formatEffects(hint) {
  return esc(hint).replace(/(学业|精力|心情|零钱|现金)([+−-]\d+)/g,
    (_,label,amount)=>`<span class="effect">${label}<em class="${amount.startsWith('+')?'':'loss'}">${amount}</em></span>`);
}

function hintText(hint) {
  // Preserve server wording, including unfamiliar future conditions.
  return hint.split(' · ').map(part =>
    `<span class="hint-line">${formatEffects(part)}</span>`
  ).join('');
}

function renderActions(s) {
  if (s.stage === 'LOBBY') {
    return s.me === 0 ? `<button data-op="start" ${s.players.length<2?'disabled':''}>开始这一周 →</button>` : '';
  }
  if (s.stage === 'END') {
    return '<button data-op="save">保存我的五日周记 ↓</button><button class="light" data-op="home">再玩一局 →</button>';
  }
  if (s.submitted) return '';
  const plan = s.stage === 'PLAN';
  const event = s.stage === 'EVENT';
  // 事件恒为两项；钱不够时第二项置灰，不再从界面上消失。
  const locked = s.options.some(x => x.locked === 'true');
  const availability = event && locked
    ? `<p class="availability">零钱 ${s.stats[3]} 元，第二项暂不可选</p>` : '';
  const buttons = s.options.map((x,i) => `<button class="light" ${x.locked === 'true' ? 'disabled' : ''} data-place="${i}" data-op="choose" data-index="${i}">
    ${plan ? '<span class="photo"><span class="painting"></span></span>' : ''}
    <span class="caption">${esc(x.name)}<small>${hintText(x.hint)}</small></span></button>`).join('');
  const timeout = event && s.peers?.length
    ? '超时将代选第一项。代选不计入主动合作。'
    : '倒计时结束时，系统将为未提交的同学选择第一项。';
  return `${availability}<div class="choices">${buttons}</div>` +
    (s.solo ? '' : `<p class="tip">${timeout}</p>`);
}

function render(s) {
  $('home').hidden = true;
  $('game').hidden = false;
  $('clock').classList.toggle('urgent',s.seconds>=0 && s.seconds<=10);
  $('clock').textContent = s.seconds < 0 ? '' : s.seconds + ' 秒';
  const lobby = s.stage === 'LOBBY';
  const end = s.stage === 'END';
  const key = [s.room,s.turn,s.stage].join('/');
  if (previous !== key) {
    renderStory(s);
    previous = key;
    window.scrollTo(0,0);
  }
  $('room').textContent = s.solo ? '个人档案' : '房间　' + s.room;
  $('team').innerHTML = s.players.map((p,i) => {
    const status = end ? p.ending : s.solo ? '' : lobby ? (i===0?'房主':'已加入') : p.ready?'已提交':'思考中';
    return `<li><strong>${esc(p.name)}${i===s.me?'（我）':''}</strong><span>${esc(status)}</span></li>`;
  }).join('');
  const pending = s.players.filter(p=>!p.ready).map(p=>p.name);
  $('waiting').textContent = lobby ? (s.me ? '等待房主开局…' : s.players.length<2?'还需一位同学加入':'') :
    !end && s.submitted ? '已提交，正在等 ' + pending.join('、') : '';
  const actions = $('actions');
  const actionKey = [key,s.submitted,lobby && s.players.length].join('/');
  if (actions.dataset.key !== actionKey) {
    actions.innerHTML = renderActions(s);
    actions.dataset.key = actionKey;
  }
}

function saveDiary() {
  const me = model.players[model.me];
  const lines = ['丽娃河畔的五天',me.name + ' · ' + me.ending,...model.diary,
    labels.map((label,i)=>label + ' ' + model.stats[i]).join('　')];
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));
  link.download = '我的校园周记.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

const start = $('start');
for (const button of document.querySelectorAll('[data-mode]')) {
  button.onclick = () => {
    const join = button.dataset.mode === 'join';
    start.dataset.mode = button.dataset.mode;
    $('modeTitle').textContent = button.textContent;
    $('joinFields').hidden = !join;
    $('code').disabled = !join;
    $('code').required = join;
    error('');
    start.showModal();
    $('name').focus();
  };
}
$('cancel').onclick = () => start.close();
start.oncancel = event => { if (busy) event.preventDefault(); };
start.querySelector('form').onsubmit = async event => {
  event.preventDefault();
  if (busy) return;
  $('enter').disabled = $('cancel').disabled = true;
  const gender = start.querySelector('input[name="gender"]:checked')?.value || 'M';
  await call(start.dataset.mode,{name:$('name').value.trim(),room:$('code').value.trim(),gender});
  $('enter').disabled = $('cancel').disabled = false;
};

document.addEventListener('click',e=>{
  const button = e.target.closest('button[data-op]');
  if (!button || button.disabled) return;
  const op = button.dataset.op;
  if (op === 'save') return saveDiary();
  if (op === 'home' || op === 'exit') {
    if (op==='home' || confirm('返回后本页将丢失身份，房间不释放座位。确定返回吗？')) home();
    return;
  }
  if (busy) {
    if (polling && !queued) queued = button;
    return;
  }
  if (op==='choose') {
    const choices = button.closest('.choices');
    choices.setAttribute('aria-busy','true');
    button.classList.add('picked');
    call(op,{turn:model.turn,choice:button.dataset.index}).finally(()=>{
      choices.removeAttribute('aria-busy');
      button.classList.remove('picked');
    });
  }
  else if (op==='start') call(op);

});
if (session) call('state');
setInterval(()=>{
  if (session && model?.stage!=='END' && (!model?.solo || lastError)) call('state');
},1000);
