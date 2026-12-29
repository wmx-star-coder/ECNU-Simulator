// Visual cues only. Each row follows Scenes.at (Mon–Fri), each column a place.
// A cell lists Q1 A/B, then Q2 A/B. Use the original event, before its options change.
window.campusReaction = (() => {
  const solo = [
    ['write save write book', 'chat soup drink soup', 'open coin book box', 'cat mic cat mic'],
    ['cards drink laptop leaves', 'book soup write soup', 'card music card music', 'music laptop music laptop'],
    ['write cards write book', 'phone cake soup chat', 'laptop box laptop walk', 'leaves draw walk draw'],
    ['book cards write cards', 'chat mic box mic', 'open tape board box', 'phone walk write leaves'],
    ['write rest mic walk', 'cards soup cards egg', 'laptop write photo mic', 'photo mic photo walk']
  ];
  const shared = [
    ['book card write book', 'soup box soup walk', 'open box open box', 'walk music photo leaves'],
    ['board book board laptop', 'soup box soup rest', 'box walk box walk', 'mic rest book walk'],
    ['cards write cards write', 'chat rest soup rest', 'cards coin board drink', 'book music write rest'],
    ['laptop book book write', 'soup fruit chat soup', 'phone laptop box book', 'mic music chat walk'],
    ['book card write walk', 'soup box soup box', 'open walk board book', 'mic walk photo leaves']
  ];

  // Draw a short strip on demand. All frames share a 40px grid, centered on the hands.
  const strips = new Map();
  const ink='#243954', paper='#fff3cd', gold='#ffd354', orange='#ee8b30',
        green='#288160', mint='#74d5bf', red='#e65237', blue='#407db3', tan='#ffcb92';
  function strip(kind) {
    if(strips.has(kind)) return strips.get(kind);
    const sheet=document.createElement('canvas');
    sheet.width=40*13; sheet.height=40;
    const c=sheet.getContext('2d');
    function rect(x,y,w,h,color) {
      c.fillStyle=color;
      c.fillRect(Math.round(x),Math.round(y),w,h);
    }
    function panel(x,y,w,h,color) {
      rect(x,y,w,h,ink);
      rect(x+1,y+1,w-2,h-2,color);
    }
    function star(x,y,color) {
      rect(x-2,y,5,1,color); rect(x,y-2,1,5,color);
    }
    for(let f=0;f<=12;f++) {
      c.setTransform(1,0,0,1,40*f,0);
      const wave=Math.round(2*Math.sin(f*Math.PI/3));
      switch(kind) {
        case 'write': case 'draw': case 'board': case 'cards': {
          if(kind==='cards') {
            panel(9,16-f%3,12,10,red);
            panel(18,15+f%3,12,10,mint);
          }
          panel(12,16,16,11,kind==='board'?green:paper);
          if(kind==='draw') {
            rect(14,18,3,3,gold);
            for(let x=0;x<f;x++) {
              rect(14+x,21-Math.round(2*Math.sin(x*.56)),1,1,green);
              rect(14+x,24,1,1,blue);
            }
          } else {
            for(let j=0;j<3;j++) {
              const len=Math.max(0,Math.min(4,f-4*j));
              rect(14,18+j*3,len*2+(len===4?2-j:0),1,kind==='board'?paper:j?blue:red);
            }
          }
          if(kind==='cards'||kind==='board') break;
          const x=kind==='draw'?14+f:14+2*(f%4), y=kind==='draw'?22:18+3*Math.min(2,f>>2);
          for(let i=0;i<8;i++) rect(x+i,y-i,3,2,ink);
          for(let i=1;i<8;i++) rect(x+i+1,y-i,1,2,i>5?red:gold);
          break;
        }
        case 'book': {
          panel(10,17,20,9,blue);
          for(const x of [11,21]) {
            panel(x,15,9,10,paper);
            rect(x+2,18,5,1,orange); rect(x+2,21,4,1,blue);
          }
          const k=f%6;
          if(k) panel(k<3?19:19-(k-3)*3,13+Math.abs(k-3),2+Math.abs(k-3)*3,10,paper);
          break;
        }
        case 'laptop': case 'save': {
          panel(12,15,16,10,blue);
          rect(10,24,20,2,ink); rect(11,24,18,1,paper);
          if(kind==='save') {
            rect(14,19,Math.min(10,f*2),2,mint);
            if(f>=5) {
              rect(13,16,14,8,green);
              for(let i=0;i<8;i++) rect(16+i,21-Math.abs(2-i),2,2,paper);
            }
          } else {
            rect(14,17,9,1,paper); rect(14,19,f%9+2,1,mint); rect(14,21,f%5+1,1,gold);
          }
          break;
        }
        case 'drink': case 'soup': {
          if(kind==='drink') {
            panel(22,18,6,6,paper); panel(14,17,11,10,paper);
            rect(15,18,9,2,'#995441'); rect(15,22,9,2,green);
          } else {
            panel(15,23,10,4,ink); panel(12,20,16,5,paper);
            panel(10,17,20,5,paper); rect(12,18,16,2,orange);
            rect(15,18,3,1,green); rect(22,19,2,1,red); rect(13,22,14,1,blue);
          }
          for(let i=0;i<3;i++) {
            const t=(f+4*i)%13;
            for(let j=0;j<4;j++) rect(14+6*i+Math.sin(t+j),15-t+j,1,2,paper);
          }
          break;
        }
        case 'cake': case 'egg': case 'fruit':
          panel(11,23,18,3,paper);
          if(kind==='cake') {
            panel(13,17,14,7,orange); rect(14,18,12,2,paper); rect(14,21,12,1,red);
            rect(18,15,4,3,red);
          } else {
            const fruit=kind==='fruit';
            panel(15,16,10,9,fruit?red:paper);
            rect(17,14,6,4,fruit?red:paper);
            rect(18,18,4,4,fruit?orange:gold);
            if(fruit) rect(21,12,4,3,green);
          }
          star(28,14+wave,gold);
          break;
        case 'box': case 'open': case 'tape':
          panel(11,16,18,11,'#cf773f');
          rect(12,17,16,3,tan); rect(18,17,4,kind==='tape'?Math.min(9,f+1):5,gold);
          rect(13,22,4,3,paper); rect(23,23,4,1,ink);
          if(kind==='open') {
            const lift=Math.min(f,5);
            for(const side of [-1,1]) for(let i=0;i<8;i++) {
              rect(19+side*(8-i+lift*i*.4),16-lift*i/7,2,2,tan);
            }
            if(f>3) star(20,18-lift+wave,gold);
          }
          break;
        case 'coin': {
          const w=2+Math.round(5*Math.abs(Math.cos(f*Math.PI/6)));
          const y=15-Math.round(Math.sin(Math.PI*f/12)*11);
          panel(20-w,y,2*w,12,orange);
          rect(21-w,y+1,2*w-2,8,gold); rect(19,y+3,2,5,orange);
          star(28,y+1,paper);
          break;
        }
        case 'chat': case 'phone': case 'card':
          if(kind==='card') {
            panel(12,16+wave,16,10,paper); rect(13,17+wave,14,2,blue);
            rect(14,20+wave,4,4,orange); rect(20,21+wave,6,1,ink);
          } else {
            panel(15,14,10,13,blue); rect(16,15,8,9,mint); rect(19,25,2,1,paper);
            panel(18,11-wave,13,7,paper); rect(19,17-wave,2,2,paper);
            for(let i=0;i<3;i++) if(f>=i*2) rect(20+3*i,14-wave,2,1,green);
          }
          break;
        case 'photo':
          panel(11,16,18,10,blue); panel(15,14,6,3,ink);
          panel(16,17,8,8,paper); panel(17,18,6,6,mint);
          rect(25,17,3,2,gold);
          if(f>2 && f<7) { star(27,15,paper); star(31,11,gold); }
          break;
        case 'mic':
          panel(18,17,4,10,blue); panel(16,12,8,9,ink);
          rect(17,13,6,5,'#699ab7'); rect(18,14,2,3,paper); rect(18,21,4,2,red);
          for(let i=0;i<4;i++) for(const side of [-1,1])
            rect(19+side*(7+3*i),14-wave,2,5+wave+i%2*2,i%2?gold:paper);
          break;
        case 'cat':
          for(let i=0;i<10;i++) rect(25+i,25-i*i/12+wave*i/8,3,3,orange);
          panel(13,20,15,9,orange); panel(10,12,17,12,orange);
          for(const x of [10,22]) for(let i=0;i<5;i++) rect(x,8+i,i+1,1,orange);
          rect(13,17,2,f%6===4?1:3,ink); rect(22,17,2,f%6===4?1:3,ink);
          rect(16,20,5,3,paper); rect(18,20,1,1,red);
          rect(15,26,3,3,paper); rect(22,26,3,3,paper);
          break;
        case 'music':
          for(let j=0;j<2;j++) {
            const x=10+j*13, y=24-5*j+(j?wave:-wave);
            rect(x,y,6,5,ink); rect(x+4,y-10,2,12,ink); rect(x+6,y-10,4,3,ink);
            rect(x+1,y+1,4,3,j?red:blue);
          }
          break;
        case 'rest':
          for(let j=0;j<2;j++) {
            const x=10+12*j, y=19-8*j+wave;
            rect(x,y,8,2,blue); rect(x,y+7,8,2,blue);
            for(let i=1;i<7;i++) rect(x+7-i,y+i,2,2,blue);
          }
          break;
        case 'walk': case 'leaves':
          for(let j=0;j<3;j++) {
            const x=8+(j*9+f*2)%24, y=12+j*6+wave;
            if(kind==='walk') {
              rect(x-5,y-1,6,5,ink); rect(x,y-5,4,9,ink);
              rect(x-4,y,7,3,j===1?red:blue);
            } else {
              rect(x-3,y,7,4,green); rect(x-1,y-2,6,4,'#97c956');
            }
          }
          break;
      }
      if(f>1 && f<11) {
        star(6,17-wave,gold); star(33,24+wave,paper);
      }
    }
    const url='url('+sheet.toDataURL()+')';
    strips.set(kind,url);
    return url;
  }

  function prop(kind) {
    const node=document.createElement('i');
    node.className='reaction';
    node.setAttribute('aria-hidden','true');
    node.dataset.kind=kind;
    node.style.setProperty('--prop',strip(kind));
    return node;
  }

  // While waiting, only the local student acts. Once the group moves on, show
  // the activity in the new prompt. Only the server's actual bonus earns hearts.
  const companions={
    book:['write','cards'], board:['book','write'], cards:['card','cards'],
    soup:['drink','soup'], open:['box','card'], box:['open','box'],
    laptop:['book','cards'], phone:['card','box'], mic:['chat','mic']
  };
  let current;
  return function update(s,from,choice,place) {
    const stage=document.getElementById('landscape');
    if(from?.stage!=='EVENT' || s.room!==from.room || s.turn>from.turn+1) {
      current?.node.remove();
      current=null;
      document.querySelector('.souvenir')?.remove();
      return;
    }
    const team=!!from.peers?.length;
    if(!Number.isInteger(place) || place<0 || place>3) return;
    const actions=(team?shared:solo)[from.day-1][place].split(' ');
    const companion=i=>prop(companions[actions[0]]?.[i] || actions[0]);
    if(choice!==undefined && s.stage==='EVENT') {
      current?.node.remove();
      const kind=actions[2*(from.question-1)+Number(choice)];
      current={node:prop(kind),turn:from.turn,invite:team && Number(choice)===0};
    }
    if(s.stage==='REPORT' || s.stage==='END') {
      current?.node.remove();
      current=null;
      // Game.settle lists the local answer first, then the same peers in display
      // order. Only read their choices after the diary has made them public.
      const bonus=team && !!document.querySelector('#story .bonus');
      const answers=Array.from(s.diary.at(-1).matchAll(/→(超时代选)?「([^」]+)」/g));
      const group=document.createElement('div');
      group.className='students souvenir'+(bonus?' together success':'');
      group.setAttribute('aria-hidden','true');
      const genders=[s.players[s.me].gender,...(from.peerGenders || [])];
      genders.forEach((gender,i)=>{
        const actor=document.createElement('span');
        actor.dataset.gender=gender;
        if(bonus) {
          // The middle player in a group of three meets both raised hands.
          for(const side of ['left','right']) {
            if(side==='left'?i===0:i===genders.length-1) continue;
            const arm=document.createElement('i');
            arm.className='high-five '+side;
            actor.append(arm);
          }
        }
        const answer=answers[i];
        const index=from.options.findIndex(option=>option.name===answer?.[2]);
        if(index>=0 && !answer?.[1]) actor.append(prop(actions[2+index]));
        group.append(actor);
      });
      document.getElementById(s.stage==='END'?'card-frame':'keepsake').append(group);
      return;
    }
    if(current?.turn!==from.turn) {
      current?.node.remove();
      current=null;
      return;
    }
    const {node,invite}=current;

    const together=invite && s.turn!==from.turn;
    if(place===3) {
      node.dataset.group=String(together);
      document.getElementById('actors').classList.toggle('together',together);
      if(node.parentNode!==stage) stage.append(node);
      window.campusStage?.react(node);
    } else {
      const actors=document.getElementById('actors');
      if(!node.parentNode) actors.firstElementChild.append(node);
      if(together) {
        actors.classList.add('together');
        [...actors.children].slice(1).forEach((peer,i)=>peer.append(companion(i)));
        const item=prop(['cards','soup','box'][place]);
        item.classList.add('handoff');
        actors.append(item);
        item.onanimationend=()=>item.remove();
      }
    }
  };
})();
