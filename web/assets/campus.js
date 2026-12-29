// The title screen and campus map share one pixel grid and drawing palette.
(() => {
  const ink='#243954', cream='#fff3cd', shade='#b77961', tile='#a04140';
  const foliage=['#154958','#196058','#288160','#4aab61','#97c956','#d8dd67'];
  // Both renderers use these colours. A new day never changes the drawing seed.
  const days=[
    {name:'晴空', sky:['#58b6de','#a5e1e8','#ffedbb'],cloud:['#dcf4e9','#fffee3'],wash:'transparent'},
    {name:'春风', sky:['#80c9dc','#ffe0cc','#ffefbc'],cloud:['#ffcfb3','#fff3db'],wash:'#ff9b7312'},
    {name:'雨后', sky:['#7092b2','#a5c8d1','#e5eee0'],cloud:['#a5bfce','#d9e8e7'],wash:'#415b902e'},
    {name:'暖阳', sky:['#6cbfd7','#ffe59d','#ffbe70'],cloud:['#ffd497','#fff4c8'],wash:'#ffb33623'},
    {name:'晚霞', sky:['#626fa9','#ff9064','#ffdf83'],cloud:['#e58168','#ffce85'],wash:'#99334435'}
  ];
  let light=days[0], sunset, bridgeSunset;
  const portraits=[{},{},{}], icons=[];
  let ctx,seed;
  function random(n) {
    seed=seed*16807%2147483647;
    return Math.floor(seed/2147483647*n);
  }
  function rect(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function oval(x,y,w,h,color) {
    for(let row=-h;row<=h;row++) {
      const width=Math.round(w*Math.sqrt(1-(row/h)**2));
      rect(x-width,y+row,width*2+1,1,color);
    }
  }
  function sky(width,height) {
    const gradient=ctx.createLinearGradient(0,0,0,height);
    gradient.addColorStop(0,light.sky[0]);
    gradient.addColorStop(.65,light.sky[1]);
    gradient.addColorStop(1,light.sky[2]);
    rect(0,0,width,height,gradient);
    for(let i=0;i<18;i++) {
      const x=random(width),y=15+random(height-25);
      for(let j=0;j<10;j++) {
        const dx=random(70),size=3+random(11);
        oval(x+dx,y-size/2,size+4,size,light.cloud[0]);
        oval(x+dx,y-size/2-3,size+3,size-1,light.cloud[1]);
      }
      rect(x-14,y+6,100,2,light.cloud[0]);
    }
    if(light===days[4]) {
      oval(194,94,18,18,'#fff6bc');
      rect(170,101,53,2,'#ffb46c');
    }
    for(let x=0;x<width;x+=7) {
      const h=10+random(25);
      rect(x,height-h,12,h,'#81b9b7');
      if (h>27) rect(x+3,height-h-5,1,6,'#81b9b7');
      for(let j=1;j<h;j+=4) rect(x+2,height-h+j,4,1,'#a1cfc4');
    }
  }
  function tree(x,base,r,pink=false) {
    const colors=pink?['#703d5a','#a94e68','#dc6b77','#f69890','#ffbba0','#ffe6be']:foliage;
    rect(x-2,base-r*2,5,r*2,'#533e45');
    rect(x-2,base-r,1,r,shade);
    for(const side of [-1,1]) {
      for(let i=0;i<r;i++) rect(x+side*i*.7,base-i-r*.4,2,2,'#533e45');
    }
    const y=base-r*2;
    oval(x,y,r,r,colors[0]);
    for(let i=0;i<100;i++) {
      const dx=random(r*2)-r,dy=random(r*2)-r;
      if(dx*dx+dy*dy>r*r) continue;
      const level=Math.max(0,Math.min(4,Math.floor(2-(dy+dx*.5)*2.1/r)+random(2)));
      const radius=2+random(Math.ceil(r/4));
      oval(x+dx,y+dy,radius+1,radius,colors[level]);
      for(let j=0;j<5;j++) rect(x+dx+random(radius*2)-radius,y+dy-radius+random(3),2,1,colors[level+1]);
    }
  }
  function roof(x,y,w,h) {
    for(let i=0;i<h;i++) {
      const inset=(h-i)*1.2;
      rect(x+inset,y+i,w-inset*2,1,i%3===0?tile:'#d65840');
      rect(x+inset,y+i,3,1,'#ff9660');
    }
    rect(x-1,y+h,w+2,2,ink);
    rect(x,y+h+2,w,2,cream);
  }
  function library(x,y) {
    rect(x-65,y-50,130,50,'#cc654a');
    roof(x-69,y-61,138,11);
    for(let i=0;i<130;i++) rect(x-65+random(128),y-random(46),2,1,shade);
    for(let j=0;j<3;j++) {
      rect(x-66,y-15*j-1,132,2,'#ffc88a');
      for(let i=-6;i<=6;i++) {
        const left=x+i*10-3,top=y-15*j-13;
        rect(left-1,top-1,8,12,'#ffddac');
        rect(left,top,6,10,ink);
        rect(left+1,top+2,4,5,light===days[4] && (i+j)%3?'#ffda62':'#56839a');
        rect(left+2,top,1,10,'#e0b58b');
        rect(left,top+4,6,1,cream);
      }
    }
    rect(x-15,y-90,30,90,'#f48a58');
    rect(x+10,y-90,5,90,tile);
    for(const side of [-15,11]) rect(x+side,y-87,3,87,'#ffdc9d');
    roof(x-19,y-108,38,18);
    rect(x,y-117,1,10,ink);
    rect(x+1,y-116,10,5,'#ef4839');
    for(let i=-1;i<=1;i++) {
      rect(x+i*8-2,y-85,5,11,ink);
      oval(x+i*8,y-84,2,3,ink);
    }
    for(const h of [73,47,30]) rect(x-17,y-h,34,3,cream);
    oval(x,y-59,10,10,ink);
    oval(x,y-59,9,9,cream);
    rect(x,y-66,1,8,ink);
    rect(x,y-59,5,1,ink);
    rect(x-11,y-24,22,24,cream);
    rect(x-7,y-20,14,20,ink);
    rect(x,y-20,1,20,shade);
    for(let i=0;i<3;i++) rect(x-14-i*2,y-4+i*2,28+i*4,1,'#e4ba88');
  }
  function shop(x,y,cafe) {
    const awning=cafe?'#ef5d3a':'#3878ae';
    rect(x-55,y-59,110,59,'#edb37b');
    roof(x-59,y-74,118,14);
    for(let i=-4;i<=4;i++) {
      rect(x+i*11-4,y-52,9,13,ink);
      rect(x+i*11-3,y-50,7,9,light===days[4]?'#ffd474':'#729dab');
    }
    rect(x-50,y-33,100,33,ink);
    for(let i=0;i<16;i++) {
      const c=i%2?cream:awning;
      rect(x-56+i*7,y-38,7,9,c);
      oval(x-53+i*7,y-29,3,3,c);
    }
    if(cafe) {
      for(let i=-2;i<=2;i++) {
        rect(x+i*19,y-26,1,6,cream);
        oval(x+i*19,y-19,4,3,'#ffb347');
        rect(x+i*19-3,y-18,7,2,cream);
        oval(x+i*19,y-11,6,2,'#ea8960');
      }
      rect(x-51,y-10,102,10,'#d36943');
      rect(x-52,y-10,104,2,cream);
    } else {
      for(let i=0;i<10;i++) for(let j=0;j<1+random(3);j++) {
        rect(x-48+i*10,y-8-j*8,9,7,j%2?'#cd814b':'#edb66a');
        rect(x-45+i*10,y-8-j*8,3,3,cream);
      }
    }
  }
  // The left approach projects from the far lawn. The right one runs
  // into the foreground bank, leaving a continuous channel under the arch.
  function bridge(x,y,w,small=false,empty=false) {
    const width=ctx.canvas.width, bottom=ctx.canvas.height;
    const rise=small?17:24, lip=small?3:6, depth=small?5:10;
    const left=x-w, right=x+w, inset=small?9:16;
    const far=small?170:205, near=small?194:283;
    const grass=small?'#8fc962':'#8ac159';
    function bank(a,b,top) {
      rect(a,top,b-a,depth+3,'#287e95');
      rect(a,top,b-a,depth,shade);
      for(let row=0;row<depth;row+=4) {
        for(let j=a+(row%8?5:0);j<b;j+=10) {
          rect(j,top+row,Math.min(9,b-j),Math.min(3,depth-row),row?'#e4ba88':'#ffdb9f');
        }
      }
      rect(a,top,b-a,1,cream);
    }
    for(let j=far;j<y+lip;j++) {
      const t=(y+lip-j)/(y+lip-far);
      const a=left-inset*2-Math.round(t*t*inset*3);
      const b=left+inset+Math.round(t*t*inset);
      rect(a,j,b-a,1,grass);
      rect(a-3,j,4,1,foliage[2]);
      rect(b,j,3,1,shade);
      rect(left-inset*1.7-t*inset,j,inset*.8,1,'#f0c58e');
      if(j>=y-lip) rect(left-inset*1.7-t*inset,j,2*inset,1,'#f0c58e');
    }
    bank(left-2*inset-3,left+inset+3,y+lip);
    for(let j=y-lip-3;j<bottom;j++) {
      const a=right-inset+Math.round(Math.max(0,j-y-lip)*.4);
      rect(a-4,j,4,1,shade);
      rect(a-2,j,2,1,'#ffdb9f');
      rect(a,j,width-a,1,grass);
      if(j>=y-lip && j<y+lip) rect(right,j,width-right,1,'#f0c58e');
    }
    rect(right-inset-2,y-lip-4,width-right+inset+2,2,foliage[2]);
    for(let j=0;j<width;j++) {
      const edge=near-Math.round((small?2:7)*Math.cos(j/43));
      rect(j,edge-2,1,bottom-edge+2,foliage[2]);
      rect(j,edge,1,bottom-edge,grass);
      if(random(5)===0) rect(j,edge+random(5),3,1,foliage[5]);
    }
    if(!small) {
      for(let i=0;i<115;i++) {
        const px=random(width), py=near+10+random(27);
        rect(px,py,3+random(6),1,foliage[4]);
        if(i%3) continue;
        rect(px,py-2,1,3,foliage[2]);
        rect(px-1,py-4,3,2,i%2?cream:'#ff9169');
      }
    }
    const deck=i=>y-Math.round(rise*(1-(i/w)**2));
    const opening=w-inset;
    for(let i=-w;i<=w;i++) {
      const edge=deck(i), u=Math.abs(i)/opening;
      const soffit=y+lip+depth-Math.round((rise+depth-3)*Math.sqrt(Math.max(0,1-u*u)));
      const h=soffit-edge;
      rect(x+i,soffit,1,2,foliage[1]);
      rect(x+i,edge,1,h,shade);
      rect(x+i,edge,1,h-2,'#e4ba88');
      if(u<1) {
        const joint=Math.round(Math.asin(i/opening)*opening)%10===0;
        rect(x+i,soffit-5,1,4,joint?shade:'#ffdb9f');
      } else {
        for(let k=4;k<h-2;k+=4) rect(x+i,edge+k,1,1,shade);
      }
      rect(x+i,edge-lip,1,lip+3,'#ffdb9f');
      rect(x+i,edge,1,2,cream);
    }
    for(const side of [-1,1]) {
      const end=x+side*(w-inset/2);
      bank(end-inset/2,end+inset/2,y+2);
      for(let k=0;k<(small?3:6);k++) {
        const bx=x+side*(w+random(Math.round(inset*.72))), by=y-lip-5;
        const r=(small?2:4)+random(4);
        oval(bx,by,r+1,r,foliage[1]);
        oval(bx-1,by-2,r,r-1,foliage[3+random(2)]);
        rect(bx-2,by-r,2,2,cream);
      }
    }
    if(small) person(x+5,deck(5)-1,'#f46239');
    else if(!empty) {
      person(x+6,deck(6)-2,'#e65237');
      person(x+20,deck(20)-2,cream);
    }
    for(let i=-w;i<=w;i++) {
      const edge=deck(i);
      rect(x+i,edge-9,1,2,cream);
      if(i%5===0) rect(x+i,edge-8,1,9,cream);
      if(i%15===0) {
        rect(x+i-1,edge-12,3,13,cream);
        rect(x+i+1,edge-12,1,12,'#ffdb9f');
        rect(x+i-2,edge-14,5,2,'#ffd298');
        rect(x+i-2,edge-14,5,1,cream);
      }
    }
  }
  function water(width,y,h) {
    const gradient=ctx.createLinearGradient(0,y,0,y+h);
    gradient.addColorStop(0,'#74d5bf');
    gradient.addColorStop(1,'#287e95');
    rect(0,y,width,h,gradient);
    ctx.globalAlpha=.37;
    for(let i=0;i<h;i++) ctx.drawImage(ctx.canvas,0,y-i-1,width,1,random(7)-3,y+i,width,1);
    ctx.globalAlpha=1;
    for(let i=0;i<400;i++) rect(random(width),y+random(h),random(10)+1,1,i%4?'#82dbca':'#fff7c9');
  }
  function person(x,y,shirt) {
    rect(x-3,y-7,3,7,ink);
    rect(x+1,y-7,3,7,ink);
    rect(x-4,y-14,9,9,shirt);
    rect(x-5,y-13,7,7,ink);
    oval(x,y-18,5,5,'#ffcd94');
    oval(x-1,y-20,5,4,'#352e42');
    rect(x-5,y-19,6,5,'#352e42');
  }
  function paint(width,height,cover,empty=false) {
    const surface=document.createElement('canvas');
    surface.width=width;
    surface.height=height;
    ctx=surface.getContext('2d');
    seed=42;
    sky(width,cover?185:142);
    if(cover) {
      rect(0,185,width,28,'#8ac159');
      for(let x=0;x<width;x+=14) tree(x,193,9+random(13));
      library(356,194);
      for(const x of [244,271,437,468,491]) tree(x,204,18+random(8),x===271);
      rect(0,207,width,5,'#54834e');
      rect(0,212,width,3,'#e2bf87');
      water(width,215,105);
      bridge(363,237,105,false,empty);
      for (const [x,y] of [[304,55],[320,48],[314,64],[441,82]]) {
        for (let i=0;i<4;i++) {
          rect(x-i,y-i*.6,1,1,ink);
          rect(x+i,y-i*.6,1,1,ink);
        }
      }
      for(const x of [0,35,90,130,174,211,496,512]) tree(x,341,18+random(16));
      for(let i=0;i<100;i++) {
        const x=random(width);
        if(x<228||x>465) oval(x,295+random(25),2,2,i%2?'#ff9169':cream);
      }
    } else {
      rect(0,142,width,58,'#8fc962');
      for(let x=0;x<width;x+=14) tree(x,141,8+random(10));
      library(80,153);
      shop(240,153,true);
      shop(400,153,false);
      rect(0,158,width,12,'#f0c58e');
      for(const x of [2,157,177,306,323,467,625,640]) tree(x,161,17+random(6),x%2===1);
      water(width,175,25);
      bridge(555,180,60,true);
      for(const x of [54,202,278,359]) person(x,166,x%3?cream:'#f46239');
    }
    if(light!==days[0]) rect(0,0,width,height,light.wash);
    if(cover && light===days[4]) {
      if(empty) bridgeSunset=surface;
      else sunset=surface;
    }
    return 'url('+surface.toDataURL()+')';
  }
  const style=document.documentElement.style;
  style.setProperty('--cover',paint(512,320,true));
  style.setProperty('--campus',paint(640,200,false));
  function interior(place) {
    const surface=document.createElement('canvas');
    surface.width=480;
    surface.height=150;
    ctx=surface.getContext('2d');
    seed=750;
    const wood='#995441',dark='#573744',sun='#f8bf6b';
    function windowPane(x) {
      rect(x-4,9,76,87,wood);
      rect(x,13,68,77,'#8fd6df');
      for(let i=0;i<4;i++) tree(x+12+i*14,87,6+random(9));
      rect(x,84,68,7,foliage[2]);
      for(let i=0;i<3;i++) rect(x+16+i*17,13,2,77,cream);
      rect(x,38,68,3,cream);
      rect(x,65,68,3,cream);
      rect(x-6,91,80,5,cream);
    }
    function lamp(x,y) {
      rect(x,y,2,14,wood);
      oval(x+1,y+14,7,2,wood);
      oval(x,y-2,10,6,'#207366');
      rect(x-11,y,22,4,'#164d50');
      rect(x-9,y+4,18,1,'#ffea83');
    }
    function bookcase(x) {
      rect(x,5,80,109,dark);
      for(let j=0;j<5;j++) {
        const y=26+j*20;
        for(let i=3;i<74;) {
          const w=2+random(5),h=10+random(8);
          rect(x+i,y-h,w,h,[tile,'#39877d',sun,'#dd7551','#5375a2',cream][random(6)]);
          rect(x+i,y-h+3,w,1,'#efbf84');
          i+=w+1;
        }
        rect(x,y,80,3,wood);
        rect(x,y,80,1,sun);
      }
      for(const i of [0,76]) rect(x+i,5,4,110,wood);
    }
    rect(0,0,480,150,'#f0b875');
    rect(0,96,480,54,wood);
    for(let y=111;y<150;y+=7) rect(0,y,480,6,'#d48a54');
    if(place===0) {
      for(let i=0;i<3;i++) windowPane(118+88*i);
      for(const x of [0,80,320,400]) bookcase(x);
      for(let x=-30;x<480;x+=145) {
        rect(x,107,128,9,sun);
        rect(x,116,128,6,dark);
        for(const offset of [4,116]) rect(x+offset,120,7,30,wood);
        lamp(x+38,94);
        rect(x+56,108,35,4,cream);
        rect(x+73,108,1,5,shade);
        rect(x+62,122,27,28,dark);
        rect(x+64,123,23,20,wood);
      }
    } else if(place===1) {
      for(const x of [5,407]) windowPane(x);
      rect(84,6,312,102,ink);
      for(let i=0;i<26;i++) {
        const color=i%2?cream:'#ea5930';
        rect(84+i*12,4,12,19,color);
        oval(90+i*12,22,6,5,color);
      }
      for(let i=0;i<5;i++) {
        const x=116+i*62;
        rect(x,24,1,16,cream);
        oval(x,44,8,6,sun);
        rect(x-10,46,21,2,cream);
        for(let j=-1;j<=1;j++) {
          oval(x+j*17,78,7,4,[foliage[3],sun,'#e37545'][j+1]);
          rect(x+j*17-7,80,15,4,cream);
        }
      }
      rect(80,84,320,34,tile);
      rect(78,84,324,5,cream);
      for(let x=0;x<480;x+=94) {
        rect(x,125,80,25,wood);
        rect(x,122,80,13,sun);
        oval(x+33,126,14,5,cream);
        oval(x+32,125,10,4,'#e27332');
        rect(x+53,116,7,12,'#438b90');
        rect(x+55,110,1,8,ink);
        rect(x+58,109,1,9,ink);
      }
    } else {
      windowPane(206);
      for(const x of [0,96,288,384]) {
        rect(x,4,96,108,ink);
        for(let y=36;y<125;y+=27) {
          for(let i=2;i<74;i+=23) {
            const h=12+random(12);
            rect(x+i,y-h,21,h,random(2)?sun:'#bf7140');
            rect(x+i+8,y-h,4,h,'#e99b5c');
            rect(x+i+2,y-h+4,7,5,cream);
          }
          rect(x,y,96,4,'#4d8498');
        }
        rect(x,5,3,116,'#4d8498');
      }
      rect(143,109,194,41,'#34688a');
      rect(140,107,200,6,cream);
      for(let i=0;i<3;i++) {
        rect(164+i*23,89,21,18,sun);
        rect(171+i*23,89,5,18,'#cf773f');
      }
      rect(255,77,40,23,ink);
      rect(271,100,8,8,ink);
      rect(258,80,34,17,'#72c8c6');
      for(let y=83;y<95;y+=4) rect(260,y,10+random(20),1,cream);
    }
    rect(0,0,480,6,dark);
    return 'url('+surface.toDataURL()+')';
  }
  for(let i=0;i<3;i++) style.setProperty('--inside'+i,interior(i));
  // Four shared frames per student: walk, stand, opposite stride and blink.
  const student = [
    '    hhhhh    ',
    '  hhbbbbbhh  ',
    ' hbbbbbddbbh ',
    ' hbbbbbbbbbh ',
    'hbbbhbbsbbbhh',
    'hbbhssbssbhbh',
    ' hssessseshh ',
    '  ssesssess  ',
    '  sspssspss  ',
    '   hssmssh   ',
    '  hctwwwtch  ',
    ' hccctwtccch ',
    ' hchctctchch ',
    ' sshcctcchss ',
    '  hhcccccch  ',
    '   hnnnnnh   ',
    '   hnn nnh   ',
    '   hnn nnh   ',
    '   www www   ',
    '   hhh hhh   '
  ];
  // Female variant: hair falls past the shoulders and the legs become a skirt.
  const female = student.map((row,y)=>{
    const a=[...row];
    if(y>=4 && y<=10) {
      for(const x of [0,12]) if(a[x]===' ') a[x]='b';
      for(const x of [1,11]) if(a[x]===' ') a[x]='h';
    }
    if(y>=15 && y<=17) {
      for(let x=3;x<=9;x++) if(a[x]==='n'||a[x]===' ') a[x]='c';
      if(y===17) { a[2]='c'; a[10]='c'; }
    }
    return a.join('');
  });
  function sprite(shirt,hair,rows,seat) {
    const sheet=document.createElement('canvas');
    sheet.width=64;
    sheet.height=20;
    ctx=sheet.getContext('2d');
    const colors={h:'#202539',b:hair,d:'#925446',s:'#ffcb92',e:'#27354a',
      p:'#e78a68',m:'#b55d51',t:'#6a423c',w:cream,c:shirt,n:'#39476b'};
    for(let frame=0;frame<4;frame++) {
      rows.forEach((row,y)=>{
        [...row].forEach((key,x)=>{
          if(key===' ') return;
          const stride=frame===0 || frame===2;
          const step=stride && y>=16 ? (frame===0?1:-1)*(x<6?-1:1) : 0;
          const blink=key==='e' && y===6 && frame===3;
          rect(frame*16+1+x+step,y+(stride && y<16?1:0),1,1,blink?colors.s:colors[key]);
        });
      });
    }
    portraits[seat][rows===female?'F':'M']=sheet;
    return 'url('+sheet.toDataURL()+')';
  }
  for(const [seat,[name,shirt,hair]] of [['red','#e65237','#452c36'],['blue','#407db3','#302a40'],['green','#259480','#773e36']].entries()) {
    style.setProperty('--'+name+'-student',sprite(shirt,hair,student,seat));
    style.setProperty('--'+name+'-student-f',sprite(shirt,hair,female,seat));
  }
  // A single set of 12-pixel icons for the HUD and the exported card.
  const glyphs=[
    ['  ########  ',' #wwwwwwww# ','#bbbbbbbb# #','#bbwwwwbb# #','#bbbbbbbb# #','#bbwwwbbb# #','#bbbbbbbb# #','#bbbbbbbb# #','########## #','#wwwwwwww## ',' #########  '],
    ['      ###   ','     #yy#   ','    #yy#    ','   #yyy#    ','  #yyy##### ',' #yyyyyyy#  ',' #####yy#   ','    #yy#    ','   #yy#     ','   #y#      ','   ##       '],
    ['  ##    ##  ',' #rr#  #rr# ','#rwrr##rrrr#','#rwrrrrrrrr#','#rrrrrrrrrr#',' #rrrrrrrr# ','  #rrrrrr#  ','   #rrrr#   ','    #rr#    ','     ##     '],
    ['    ####    ','  ##yyyy##  ',' #yywwwyyo# ',' #ywyoyyyo# ','#ywyoyoyyyo#','#yyyoyoyyyo#','#yyyoyoyyyo#',' #yyyoyyyo# ',' #yyyyyooo# ','  ##oooo##  ','    ####    ']
  ];
  const colors={'#':ink,w:cream,b:'#407db3',y:'#ffd354',o:'#ee8b30',r:'#e65237'};
  glyphs.forEach((glyph,i)=>{
    const icon=document.createElement('canvas');
    icon.width=icon.height=12;
    const pen=icon.getContext('2d');
    glyph.forEach((row,y)=>[...row].forEach((c,x)=>{
      if(c===' ') return;
      pen.fillStyle=colors[c];
      pen.fillRect(x,y,1,1);
    }));
    icons.push(icon);
    style.setProperty('--icon'+i,'url('+icon.toDataURL()+')');
  });

  const maps=new Map([[1,[style.getPropertyValue('--cover'),style.getPropertyValue('--campus')]]]);
  function setDay(game,day) {
    if(game.dataset.day===String(day)) return;
    game.dataset.day=day;
    light=days[day-1] || days[0];
    game.style.setProperty('--wash',light.wash);
    if(!day) return;
    if(!maps.has(day)) maps.set(day,[paint(512,320,true),paint(640,200,false)]);
    const [cover,map]=maps.get(day);
    if(game.id==='game') game.style.setProperty('--cover',cover);
    game.style.setProperty('--campus',map);
  }

  // Draw the on-screen keepsake and export that same canvas, without a
  // screenshot library or any data about other players.
  function drawCard(canvas,me,stats,labels,visits,earned=[]) {
    canvas.width=1024;
    canvas.height=960+Math.ceil(earned.length/2)*72;
    const c=canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
    function fill(x,y,w,h,color) {
      c.fillStyle=color;
      c.fillRect(x,y,w,h);
    }
    function text(str,x,y,size,color=ink,max=940,align='left') {
      c.fillStyle=color;
      c.font='bold '+size+'px "Microsoft YaHei",sans-serif';
      c.textAlign=align;
      c.fillText(str,x,y,max);
    }
    fill(0,0,1024,canvas.height,ink);
    fill(10,10,1004,canvas.height-20,cream);
    fill(22,22,980,84,ink);
    text('华东师范大学  /  普陀校区',48,79,36,cream);
    text('五日纪念卡',970,79,36,'#ffca76',300,'right');
    c.drawImage(sunset,0,61,512,219,22,106,980,420);
    fill(22,526,980,8,ink);
    c.drawImage(portraits[0][me.gender] || portraits[0].M,16,0,16,20,38,548,112,140);
    text(me.name+' 同学',166,592,36,tile,510);
    text(me.ending,166,660,54,ink,790);
    const counts=new Map();
    for(const place of visits) if(place) counts.set(place,(counts.get(place)||0)+1);
    const top=Math.max(...counts.values());
    const most=[...counts.keys()].filter(place=>counts.get(place)===top);
    if(most.length===1) text('常去 · '+most[0]+' × '+top,973,592,30,'#196058',306,'right');
    for(let x=42;x<984;x+=22) fill(x,708,13,4,'#c69869');
    stats.forEach((value,i)=>{
      const x=50+i*240;
      c.drawImage(icons[i],x,740,48,48);
      text(labels[i],x+58,777,32);
      text(String(value),x+210,778,43,ink,82,'right');
      if(i<3) {
        fill(x,801,210,12,'#d7bd93');
        fill(x,801,Math.round(2.1*value),12,['#407db3','#288160','#d46549'][i]);
      } else fill(x,801,210,12,'#eda541');
    });
    earned.forEach((title,i)=>{
      const x=42+i%2*475, y=948+Math.floor(i/2)*72;
      fill(x,y,463,57,'#f6d88c');
      fill(x,y,8,57,tile);
      text('★  '+title,x+28,y+41,33,ink,415);
    });
    visits.forEach((place,i)=>{
      const x=42+i*190;
      fill(x,842,178,85,i===4?tile:'#196058');
      text('周'+'一二三四五'[i],x+89,874,25,'#ffdb9f',165,'center');
      text(place || '—',x+89,915,34,cream,165,'center');
    });
  }
  // The event uses live student sprites instead of the cover's two bystanders.
  const riverViews=new Map();
  function riverView(day) {
    if(!riverViews.has(day)) {
      const previous=light;
      light=days[day-1];
      riverViews.set(day,paint(512,320,true,true));
      light=previous;
    }
    return riverViews.get(day);
  }
  // Shared photo uses public seats, avatars and endings only. Seat order stays
  // identical for every viewer, even when the group split up on the last day.
  function drawPhoto(canvas,players) {
    canvas.width=1392;
    canvas.height=1112;
    const c=canvas.getContext('2d');
    c.imageSmoothingEnabled=false;
    const fill=(x,y,w,h,color)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
    const label=(str,x,y,size,color,width)=>{
      c.font='bold '+size+'px "Microsoft YaHei",sans-serif';
      c.textAlign='center';
      c.fillStyle=color;
      c.fillText(str,x,y,width);
    };
    fill(0,0,1392,1112,ink);
    fill(10,10,1372,1092,cream);
    fill(24,24,1344,78,ink);
    label('华东师范大学　/　普陀校区',290,77,36,cream,510);
    label('丽娃河畔 · 毕业合影',1144,77,38,'#ffca76',405);
    riverView(5);
    c.drawImage(bridgeSunset,176,56,336,210,24,102,1344,840);
    fill(24,942,1344,6,ink);
    players.forEach((p,i)=>{
      const offset=(i-(players.length-1)/2)*39;
      const x=24+4*(363+offset-176);
      const y=102+4*(237-Math.round(24*(1-(offset/105)**2))-56);
      fill(x-54,y-5,108,9,'#55334488');
      c.drawImage(portraits[i][p.gender] || portraits[i].M,16,0,16,20,x-68,y-180,144,180);
      // Mortarboard and gold tassel, built on the same pixel grid as the sprite.
      fill(x-47,y-187,94,25,'#202539');
      for(let j=-4;j<=4;j++) {
        const w=87-Math.abs(j)*18;
        fill(x-w,y-192+j*5,w*2,5,j<3?ink:'#202539');
      }
      fill(x+3,y-194,64,5,'#ffca51'); fill(x+63,y-194,5,43,'#ffca51');
      fill(x+59,y-156,13,20,'#ffca51');
      const width=1344/players.length, mid=24+(i+.5)*width;
      if(i) fill(23+i*width,973,3,102,'#ce995c');
      label(p.name,mid,1008,40,[tile,'#35669a','#196058'][i],width-44);
      label(p.ending,mid,1062,33,ink,width-36);
    });
  }
  window.campusArt={days,setDay,drawCard,drawPhoto,riverView};
})();
