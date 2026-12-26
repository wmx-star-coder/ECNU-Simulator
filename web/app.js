'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const sessionKey = 'ecnu.session.v1';
let session = JSON.parse(sessionStorage.getItem(sessionKey) || 'null');
let model, busy = false, previous = '', lastError = '';
function error(msg) {
  $('error').textContent = msg;
  lastError = msg;
}
function home() {
  sessionStorage.removeItem(sessionKey);
  location.reload();
}
async function call(op,extra={}) {
  if (busy) return;
  busy = true;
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
    clearTimeout(timer); busy = false;
  }
}
function render(s) {
  $('home').hidden = true; $('game').hidden = false;
  const key = JSON.stringify({...s,seconds:0});
  if (previous === key) {
    if ($('clock')) $('clock').textContent = s.seconds+' 秒';
    return;
  }
  previous = key;
  const lobby = s.stage==='LOBBY', end = s.stage==='END', report = s.stage==='REPORT';
  const me = s.players[s.me];
  const title = {LOBBY:'等大家到齐',PLAN:'今天去哪儿？',EVENT:s.place+' · '+(s.peers?.length?'校园偶遇':'个人事件'),
    REPORT:'今天的小结',END:'一周结束了'}[s.stage];
  const team = s.players.map((p,i)=>`<li><strong>${esc(p.name)}${i===s.me?'（我）':''}</strong>
    <span>${end?p.ending:lobby?(i===0?'房主':'已加入'):p.ready?'已提交':'思考中'}</span></li>`).join('');
  const stats = s.stats.map((n,i)=>`<div><small>${['学业','精力','心情','零钱'][i]}</small>
    <b>${n}${i===3?' 元':''}</b></div>`).join('');
  let body = '';
  if (lobby) {
    body = `<p>同学打开主机提供的同一网址，输入房间码加入。</p><div class="code">${s.room}</div>
      <p>开局后不能再加入。每人每阶段选一次，倒计时结束将自动选第一项。</p>
      ${s.me===0?'<button data-op="start" '+(s.players.length<2?'disabled':'')+'>开始这一周 →</button>':'<p>等房主开始游戏…</p>'}`;
  } else if (end) {
    body = `<h3>${me.ending}</h3><p>学业达到 70、精力至少 25、心情至少 60，可达成全能结局。</p>
      ${[...s.diary].reverse().map(x=>'<p class="note">'+esc(x)+'</p>').join('')}
      <button data-op="home">回到首页，再玩一局 →</button>`;
  } else {
    if (s.peers?.length) body += '<h3>遇见了 '+s.peers.map(esc).join('、')+'</h3>';
    body += report ? '<p class="note">'+esc(s.diary.at(-1))+'</p>' : '<p>'+esc(s.prompt)+'</p>';
    body += s.submitted ? '<div class="note">已提交，等其他同学选择…</div>' :
      '<div class="choices">'+s.options.map((x,i)=>`<button class="light" data-op="choose" data-index="${i}">${esc(x.name)}<small>${esc(x.hint)}</small></button>`).join('')+'</div>';
    if (s.stage==='PLAN') body += '<p class="tip">同一天去同一个地点就会偶遇。先计算地点影响，再结算事件。</p>';
    if (!s.solo) body += '<p class="tip">时间到后未提交的同学将自动选第一项。</p>';
  }
  $('game').innerHTML = `
    <div class="play card"><div class="row overline">
    <span>${lobby?'联机大厅':end?'校园周记':'DAY 0'+s.day+' / 0'+s.days+'　 周'+'一二三四五'[s.day-1]}</span>
    ${s.seconds<0?'':'<span id="clock">'+s.seconds+' 秒</span>'}</div>
    <h2>${title}</h2>${body}</div>
    <aside class="card"><div class="mini"></div><div class="details">
    <div class="overline">${s.solo?'单人游戏':'房间　'+s.room}</div>
    <ul>${team}</ul>${lobby?'':'<div class="stats">'+stats+'</div>'}
    <p class="tip">本周目标 · 学业 ≥ 70，精力 ≥ 25，心情 ≥ 60</p>
    ${end?'':'<button class="link" data-op="exit">返回首页</button>'}</div></aside>`;
}
document.addEventListener('click',e=>{
  const b = e.target.closest('button[data-op]');
  if (!b || b.disabled) return;
  const op = b.dataset.op;
  if (op==='home' || op==='exit') {
    if (op==='home'||confirm('返回后本页将丢失身份，房间不释放座位。暂时离开可直接刷新。确定返回吗？')) home();
    return;
  }
  if (busy) {
    if (!b.dataset.pending) {
      b.dataset.pending='1';
      const retry = setInterval(()=>{ if (!busy) {clearInterval(retry); delete b.dataset.pending; if(b.isConnected)b.click();} },100);
    }
    return;
  }
  if (op==='choose') call(op,{turn:model.turn,choice:b.dataset.index});
  else if (op==='start') call(op);
  else call(op,{name:$('name').value.trim(),room:$('code').value.trim()});
});
if (session) call('state');
setInterval(()=>{ if (session && model?.stage!=='END' && (!model?.solo || lastError)) call('state'); },1000);
