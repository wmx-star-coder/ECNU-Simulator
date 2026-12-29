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
    const from=model;
    model = data; render(data);
    if(op==='choose' || from?.turn!==data.turn || from?.room!==data.room) {
      window.campusReaction?.(data,from,op==='choose'?extra.choice:undefined,places.indexOf(from?.place));
    }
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
  // Compare adjacent turns only. Both answers settle together, and
  // reviewing notes can also change the following morning's numbers.
  const before = JSON.parse(sessionStorage.getItem(dayKey) || 'null');
  const adjacent = before?.room===s.room && before.turn+1===s.turn;
  sessionStorage.setItem(dayKey,JSON.stringify({room:s.room,turn:s.turn,stats:s.stats}));
  $('stats').innerHTML = s.stats.map((value,i) => {
    const delta = adjacent ? value-before.stats[i] : 0;
    const amount = (delta>0?'+':'')+delta;
    const change = delta ? `<em class="${delta<0?'loss':''}">${amount}</em>` : '';
    const meter = i < 3 ? `<span class="meter" aria-hidden="true"><i style="width:${value}%;--initial:${value-delta}%"></i></span>` : '';
    return `<div class="${i===1 && value<=15?'tired':''}"><small style="--pic:var(--icon${i})">${i===1 && value<=15?'精力低':labels[i]}</small>
      <b>${value}${i===3?' 元':''}</b>${change}${meter}</div>`;
  }).join('');
}

const places=['图书馆','河西食堂','快递站','丽娃河畔'];
function visitsOf(s) {
  const route=JSON.parse(sessionStorage.getItem(routeKey) || '{}');
  // If a tab slept through an event, recover the location from its day heading.
  return s.diary.map((entry,i)=>places[route[i+1]] ||
    places.find(place=>entry.startsWith('周'+'一二三四五'[i]+' · '+place)));
}

function hasBonus(line) {
  return / 合作加成 [^。]+。 今日合计 [^。]+$/.test(line);
}

// Rebuild from settled days so polling, reconnects and timeouts don't count twice.
function memories(s,visits) {
  const daysAt=place=>visits.filter(p=>p===place).length;
  const count=s.diary.filter(hasBonus).length;
  const [study,energy,,cash]=s.stats;
  const badges=[
    ['逸夫楼常驻居民','五天都去图书馆',daysAt('图书馆')===5],
    ['河西美食家','去河西食堂至少三次',daysAt('河西食堂')>=3],
    ['丽娃河摄影师','去丽娃河畔至少三次',daysAt('丽娃河畔')>=3],
    ['最佳搭档','获得至少三次合作加成',count>=3],
    ['校园理财大师','周五结算时零钱至少 90 元',cash>=90],
    ['校园探索家','去过全部四个地点',places.every(p=>visits.includes(p))],
    ['时间管理大师','周五结算时学业和精力都至少 80',study>=80 && energy>=80]
  ];
  // Each action after the player's own is introduced by the same delimiter.
  // Match complete names, including prefixes shared by two different players.
  const meetings=new Map(s.players.filter((_,i)=>i!==s.me).map(p=>[p.name,0]));
  for(const line of s.diary) {
    for(const [,name] of line.matchAll(/」、([\p{L}\p{N}_-]+?)(?:选了|超时代选)「/gu)) {
      if(meetings.has(name)) meetings.set(name,meetings.get(name)+1);
    }
  }
  const max=Math.max(0,...meetings.values());
  const closest=[...meetings].filter(([,n])=>n===max).map(([name])=>name);
  const memory=max?'和'+closest.join('、')+(closest.length>1?'各':'')+'偶遇了 '+max+' 天':'这周大家走了不同的路线';
  return {badges,earned:badges.filter(b=>b[2]).map(b=>b[0]),meetings,count,memory};
}

function renderAwards(s,{badges,earned,meetings,count,memory}) {
  $('graduation').hidden=s.solo;
  if(!s.solo) {
    $('closest').textContent=memory+'。共获得 '+count+' 次合作加成。';
    $('companions').innerHTML=[...meetings].map(([name,n])=>
      '<li><strong>'+esc(name)+'</strong><span>'+n+' 天</span></li>').join('');
    campusArt.drawPhoto($('class-photo'),s.players);
    $('class-photo').setAttribute('aria-label',s.players.map(p=>p.name).join('、')+'在丽娃河桥上的毕业合影');
  }
  const list=badges.map(([title,rule,won])=>'<li class="'+(won?'won':'')+'"><strong>'+
    (won?'★ ':'☆ ')+title+'</strong><span>'+rule+'</span></li>').join('');
  return '<div class="awards">'+earned.map(t=>'<strong>★ '+t+'</strong>').join('')+
    '</div><details class="collection"><summary>本周称号　'+earned.length+' / '+badges.length+
    '</summary><ul>'+list+'</ul></details>';
}

function summary(s) {
  const line=s.diary.at(-1);
  const bonus=hasBonus(line);
  return (bonus?'<strong class="bonus">★ 合作加成</strong>':'')+`<p class="note">${esc(line)}</p>`;
}

function renderStory(s) {
  const game=$('game');
  const sameDay=game.dataset.day===String(s.day) && game.dataset.stage==='EVENT';
  campusArt.setDay(game,s.day);
  game.dataset.stage=s.stage;
  game.classList.toggle('low-energy',s.stage!=='LOBBY' && s.stats[1]<=15);
  $('landscape').dataset.tired=String(game.classList.contains('low-energy'));
  $('graduation').hidden=true;
  $('landscape').dataset.day=s.day;
  const peers = s.peers || [];
  const titles = {
    LOBBY:'等大家到齐', PLAN:'今天去哪儿？',
    EVENT:s.place + (peers.length ? ' · 校园偶遇' : ' · 独自探索'),
    REPORT:'今天的小结', END:'这一周的结局'
  };
  $('phase').textContent = s.stage === 'LOBBY' ? '联机大厅' :
    `周${'一二三四五'[s.day-1]} · ${campusArt.days[s.day-1].name}　 第 ${s.day} / ${s.days} 天`;
  // 每个事件场景两道题先后出现，标题上标出当前是第几题。
  const ask = s.stage === 'EVENT' && s.questions ? ` · 第 ${s.question} / ${s.questions} 题` : '';
  $('title').textContent = titles[s.stage] + ask;
  $('week').innerHTML = s.day ? Array.from({length:s.days},(_,i)=>
    `<i class="${i<s.day?'filled':''} ${i+1===s.day?'today':''}">${'一二三四五'[i]}</i>`).join('') : '';
  const story = $('story');
  const card=$('postcard');
  $('card-frame').hidden=card.hidden=s.stage!=='END';
  switch (s.stage) {
    case 'LOBBY':
      story.innerHTML = `<p>请同学打开同一游戏网址，输入下方房间码。</p>
        <div class="code">${esc(s.room)}</div><p>开局后将锁定名单，最多 3 人。</p>`;
      break;
    case 'END': {
      const me=s.players[s.me], visits=visitsOf(s);
      const recap=memories(s,visits), earned=recap.earned;
      campusArt.drawCard(card,me,s.stats,labels,visits,earned);
      $('card-frame').style.setProperty('--picture-bottom',(100-51600/card.height)+'%');
      card.setAttribute('aria-label',me.name+'的五日纪念卡，'+me.ending+'。'+visits.join('、')+'。'+earned.join('、'));
      story.innerHTML = `<h3>${esc(me.ending)}</h3>`+renderAwards(s,recap)+summary(s);
      break;
    }
    case 'REPORT':
      story.innerHTML = summary(s);
      break;
    default:
      story.innerHTML = (peers.length ? `<h3 class="meeting">在${esc(s.place)}遇见了 ${peers.map(esc).join('、')}</h3>` : '') +
        `<p>${esc(s.prompt)}</p>`;
      if (s.stage === 'PLAN' && !s.solo) {
        story.innerHTML += '<p class="tip">同一天选到同一个地点，就会遇见同学。</p>';
      }
  }
  $('journal').hidden = !s.diary.length;
  const place = places.indexOf(s.place);
  const route = JSON.parse(sessionStorage.getItem(routeKey) || '{}');
  if (s.stage === 'EVENT' && place >= 0) {
    route[s.day] = place;
    sessionStorage.setItem(routeKey,JSON.stringify(route));
  }
  if ($('entries').childElementCount !== s.diary.length) {
    const visits=visitsOf(s);
    $('entries').innerHTML = s.diary.map((text,i) => {
      const image = !visits[i] ? '' :
        `<span class="photo" data-place="${places.indexOf(visits[i])}"><span class="painting"></span></span>`;
      return `<p class="entry">${image}<span>${esc(text)}</span></p>`;
    }).reverse().join('');
    $('entries').querySelectorAll('.entry').forEach((row,i)=>{
      campusArt.setDay(row,s.diary.length-i);
    });
  }
  if (s.stage === 'END') $('journal').open = true;
  $('keepsake').dataset.place = route[s.day] ?? 3;
  renderStats(s);
  // Keep the same scene (and the current camera) between the two questions.
  const continuing=sameDay && s.stage==='EVENT' && s.question===2;
  game.querySelector('.day-stamp')?.remove();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const target=continuing ? story : game.querySelector('article');
    target.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:280});
    if(s.stage==='PLAN') {
      const stamp=document.createElement('div');
      stamp.className='day-stamp';
      stamp.setAttribute('aria-hidden','true');
      stamp.textContent='星期'+'一二三四五'[s.day-1]+'　·　'+campusArt.days[s.day-1].name;
      game.querySelector('article').append(stamp);
      stamp.onanimationend=()=>stamp.remove();
    }
  }
  if(continuing) {
    $('actors').querySelectorAll('.wave').forEach(el=>el.remove());
    return;
  }
  $('landscape').hidden = s.stage !== 'EVENT';
  $('landscape').dataset.place = place;
  $('landscape').style.removeProperty('--scene');
  $('actors').replaceChildren();
  $('actors').classList.remove('together');
  if (s.stage==='EVENT' && place >= 0) {
    if(place===3) $('landscape').style.setProperty('--scene',campusArt.riverView(s.day));
    const genders = [s.players[s.me].gender,...(s.peerGenders || [])];
    const names = [s.players[s.me].name,...peers];
    names.forEach((name,i) => {
      const actor = document.createElement('span');
      actor.title = name;
      actor.dataset.gender = genders[i] || 'M';
      if(peers.length && s.question===1) {
        const arm=document.createElement('i');
        arm.className='wave';
        actor.append(arm);
      }
      if(!i && s.stats[1]<=15) {
        const battery=document.createElement('i');
        battery.className='fatigue';
        actor.append(battery);
      }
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
    return '<button data-op="card">保存纪念卡 ↓</button><button class="light" data-op="save">下载周记 ↓</button><button class="light" data-op="home">再玩一局 →</button>';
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

let lastRoster='';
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
    // Polling and reconnecting to an existing turn must not replay its sound.
    if(previous) {
      if(s.stage==='EVENT' && s.question===1 && s.peers?.length) window.campusSound?.('meet');
      else if((end || s.stage==='REPORT') && hasBonus(s.diary.at(-1))) window.campusSound?.('bonus');
      else if(!lobby) window.campusSound?.('paper');
    }
    previous = key;
    window.scrollTo(0,0);
  }
  $('room').textContent = s.solo ? '个人档案' : '房间　' + s.room;
  const team=$('team');
  const peers=s.peers || [];
  const ordered=[s.me,...s.players.map((_,i)=>i).filter(i=>i!==s.me)];
  const roster=ordered.map((i,seat)=>{
    const player=s.players[i], self=i===s.me;
    const here=peers.includes(player.name);
    const status=end ? player.ending : s.solo ? '' : lobby ? (i===0?'房主':'已加入') :
      player.ready?'✓ 已提交':s.stage==='PLAN'?'选地点':s.stage==='REPORT'?'读小结':'答题中';
    const index=here ? peers.indexOf(player.name)+1 : seat;
    const color=['red','blue','green'][index];
    const avatar='--'+color+'-student'+(player.gender==='F'?'-f':'');
    const away=s.stage==='EVENT' && !self && !here;
    return `<li class="${player.ready?'ready':''}${away?' away':''}">
      <span class="avatar" style="--pic:var(${avatar})" aria-hidden="true"></span>
      <strong>${esc(player.name)}${self?'（我）':''}</strong>${here?'<small>同行</small>':''}
      <span class="status">${esc(status)}</span></li>`;
  }).join('');
  if(lastRoster!==roster) {
    team.innerHTML=roster;
    lastRoster=roster;
  }
  const pending = s.players.filter(p=>!p.ready).map(p=>p.name);
  $('waiting').textContent = lobby ? (s.me ? '等待房主开局…' : s.players.length<2?'还需一位同学加入':'') :
    !end && s.submitted ? `已提交 ${s.players.length-pending.length}/${s.players.length}，正在等 ${pending.join('、')}` : '';
  const waiting=!s.solo && !end && s.submitted;
  $('landscape').dataset.waiting=String(waiting);
  $('waiting').classList.toggle('reading',waiting);
  $('waiting').classList.toggle('female',s.players[s.me].gender==='F');
  const actions = $('actions');
  const actionKey = [key,s.submitted,lobby && s.players.length].join('/');
  if (actions.dataset.key !== actionKey) {
    actions.innerHTML = renderActions(s);
    actions.dataset.key = actionKey;
  }
}

function saveDiary() {
  const me = model.players[model.me];
  const {earned,memory,count}=memories(model,visitsOf(model));
  const lines = ['丽娃河畔的五天',me.name + ' · ' + me.ending,...model.diary,
    labels.map((label,i)=>label + ' ' + model.stats[i]).join('　')];
  if(earned.length) lines.push('本周称号 · '+earned.join('、'));
  if(!model.solo) lines.push(memory+'。共获得 '+count+' 次合作加成。');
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
  if (op === 'card' || op === 'photo') {
    const link=document.createElement('a');
    link.href=$(op==='photo'?'class-photo':'postcard').toDataURL('image/png');
    link.download=op==='photo'?'丽娃河畔毕业合影.png':'丽娃河畔的五天.png';
    link.click();
    return;
  }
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
