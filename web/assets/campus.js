// The title screen and campus map share one pixel grid and drawing palette.
(() => {
  const ink='#243954', cream='#fff3cd', shade='#b77961', tile='#a04140';
  const foliage=['#154958','#196058','#288160','#4aab61','#97c956','#d8dd67'];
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
    gradient.addColorStop(0,'#58b6de');
    gradient.addColorStop(.65,'#a5e1e8');
    gradient.addColorStop(1,'#ffedbb');
    rect(0,0,width,height,gradient);
    for(let i=0;i<18;i++) {
      const x=random(width),y=15+random(height-25);
      for(let j=0;j<10;j++) {
        const dx=random(70),size=3+random(11);
        oval(x+dx,y-size/2,size+4,size,'#dcf4e9');
        oval(x+dx,y-size/2-3,size+3,size-1,'#fffee3');
      }
      rect(x-14,y+6,100,2,'#dcf4e9');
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
        rect(left+1,top+2,4,5,'#56839a');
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
      rect(x+i*11-3,y-50,7,9,'#729dab');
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
  function bridge(x,y,w) {
    for(let i=-w;i<=w;i++) {
      const height=Math.round(24*(1-(i/w)**2));
      const edge=y-height;
      rect(x+i,edge,1,Math.min(height+5,6+Math.floor(11*(i/w)**6)),'#bb8061');
      rect(x+i,edge,1,4,'#ffdb9f');
      rect(x+i,edge-10,1,2,cream);
      if(i%5===0) rect(x+i,edge-9,1,10,cream);
      if(i%15===0) {
        rect(x+i-1,edge-14,3,15,cream);
        rect(x+i-2,edge-15,5,2,'#ffd298');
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
  function paint(width,height,cover) {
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
      bridge(390,237,115);
      person(390,212,'#f46239');
      person(405,212,cream);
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
      bridge(552,178,75);
      for(const x of [54,202,278,359,559]) person(x,x>500?153:166,x%3?cream:'#f46239');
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
  function sprite(shirt,hair,rows) {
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
    return 'url('+sheet.toDataURL()+')';
  }
  for(const [name,shirt,hair] of [['red','#e65237','#452c36'],['blue','#407db3','#302a40'],['green','#259480','#773e36']]) {
    style.setProperty('--'+name+'-student',sprite(shirt,hair,student));
    style.setProperty('--'+name+'-student-f',sprite(shirt,hair,female));
  }
})();
