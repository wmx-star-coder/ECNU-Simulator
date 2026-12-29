import * as T from '../vendor/three.module.min.js';

const ink=0x243954, cream=0xfff3cd, shade=0xb77961, tile=0xa04140;
const stone=0xffdb9f, grass=0x8ac159, ground=.8;
const greens=[0x154958,0x196058,0x288160,0x4aab61,0x97c956,0xd8dd67];
const blossoms=[0x703d5a,0xa94e68,0xdc6b77,0xf69890,0xffbba0,0xffe6be];

function sky(random,light) {
  const sheet=document.createElement('canvas');
  sheet.width=512;
  sheet.height=224;
  const ctx=sheet.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,85);
  const [top,mid,horizon]=light?.sky || ['#58b6de','#a5e1e8','#ffedbb'];
  const [shadow,lit]=light?.cloud || ['#dcf4e9','#fffee3'];
  gradient.addColorStop(0,top);
  gradient.addColorStop(.52,mid);
  gradient.addColorStop(1,horizon);
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,512,224);
  for(const [x,y,size] of [[-15,49,62],[65,26,95],[184,65,52],[265,36,74],[400,55,67],[470,20,62]]) {
    for(let i=0;i<14;i++) {
      const dx=Math.floor(random()*size), r=Math.floor(3+random()*7+5*Math.sin(dx/size*Math.PI));
      for(let j=-r;j<=r;j++) {
        const w=Math.round(Math.sqrt(r*r-j*j)*1.27);
        ctx.fillStyle=j>r*.62?shadow:lit;
        ctx.fillRect(x+dx-w,y+j-Math.floor(r*.6),2*w+1,1);
      }
    }
    ctx.fillStyle=shadow;
    ctx.fillRect(x-9,y+5,size+17,1);
    ctx.fillRect(x+8,y+8,size/2,1);
  }
  for(const [x,y] of [[202,32],[214,26],[222,33],[368,16]]) {
    ctx.fillStyle='#243954';
    for(let j=0;j<4;j++) for(const s of [-1,1]) ctx.fillRect(x+s*j,y-Math.round(j*.6),1,1);
  }
  if(light && light===window.campusArt.days[4]) {
    ctx.fillStyle='#fff6bc';
    for(let j=-10;j<=10;j++) {
      const w=Math.round(Math.sqrt(100-j*j));
      ctx.fillRect(186-w,34+j,2*w+1,1);
    }
  }
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;
  return map;
}

// Grow overlapping clumps on a small voxel grid. Only the exposed faces
// survive, and the whole grove reuses a few instanced crown geometries.
function crown(palette,n,random) {
  const cells=new Uint8Array(n*n*n);
  const index=(x,y,z)=>x+n*(y+n*z);
  const r=(n-1)/2;
  function clump(cx,cy,cz,size) {
    const bottom=Math.max(0,Math.floor(cy-size)), top=Math.min(n-1,Math.ceil(cy+size));
    for(let y=bottom;y<=top;y++) {
      for(let z=Math.max(0,Math.floor(cz-size));z<=Math.min(n-1,cz+size);z++) {
        for(let x=Math.max(0,Math.floor(cx-size));x<=Math.min(n-1,cx+size);x++) {
          if((x-cx)**2+(y-cy)**2+(z-cz)**2>size*size) continue;
          const light=(cy-r-.39*(cx-r))/r+(.68*(y-cy)-.28*(x-cx))/size;
          const tone=T.MathUtils.clamp(Math.floor(3.15+2.3*light),1,5);
          cells[index(x,y,z)]=tone+(light>-.2 && random()<.21?1:0);
        }
      }
    }
  }
  clump(r,r,r,.8*r);
  for(let i=0;i<52;i++) {
    const a=random()*Math.PI*2, h=random()*2-1;
    const radius=r*(.54+random()*.26), spread=radius*Math.sqrt(1-h*h);
    clump(r+Math.cos(a)*spread,r+h*radius,r+Math.sin(a)*spread,r*(.19+.22*random()));
  }
  const positions=[],colors=[],indices=[];
  const shades=palette.map(c=>new T.Color(c));
  for(let z=0;z<n;z++) for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const cell=cells[index(x,y,z)];
    if(!cell) continue;
    for(let axis=0;axis<3;axis++) for(const sign of [-1,1]) {
      const p=[x,y,z];
      p[axis]+=sign;
      if(p[axis]>=0 && p[axis]<n && cells[index(...p)]) continue;
      if(sign<0) p[axis]++;
      const color=shades[Math.max(0,cell-1-(axis===1 && sign<0?1:0))];
      const start=positions.length/3;
      for(let j=0;j<4;j++) {
        const q=p.slice();
        q[(axis+1)%3]+=j%2;
        q[(axis+2)%3]+=j>>1;
        positions.push(q[0]/n-.5,q[1]/n-.5,q[2]/n-.5);
        colors.push(color.r,color.g,color.b);
      }
      for(const j of sign>0?[0,1,2,2,1,3]:[0,2,1,2,3,1]) indices.push(start+j);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  return geometry;
}

export function buildRiver(host,onFailure) {
  const canvas=document.createElement('canvas');
  const options={antialias:false,alpha:false};
  const context=canvas.getContext('webgl2',options) || canvas.getContext('webgl',options);
  if(!context) throw new Error('WebGL unavailable');
  const renderer=new T.WebGLRenderer({canvas,context,...options});
  canvas.setAttribute('aria-label','丽娃河石拱桥、粉花树与校园钟楼');
  canvas.style.touchAction='none';
  canvas.addEventListener('webglcontextlost',onFailure);
  const world=new T.Scene();
  const camera=new T.OrthographicCamera(-18,18,8,-8,.1,150);
  let seed=42;
  function random() {
    seed=seed*16807%2147483647;
    return seed/2147483647;
  }
  world.background=sky(random);
  const box=new T.BoxGeometry();
  const disc=new T.CylinderGeometry(.5,.5,1,32);
  const batches=new Map(), transform=new T.Object3D();
  const flat=new T.MeshBasicMaterial();
  const leaves=new T.MeshBasicMaterial({vertexColors:true});
  function piece(shape,color,x,y,z,w,h,d,roll=0,tilt=0) {
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(tilt,0,roll);
    transform.updateMatrix();
    if(!batches.has(shape)) batches.set(shape,[]);
    batches.get(shape).push([transform.matrix.clone(),color]);
  }
  const block=(...args)=>piece(box,...args);

  function roof(x,y,z,w,h,d,rows) {
    for(let i=0;i<rows;i++) {
      const width=w-2*h*i/rows, depth=d-(d-.25)*i/rows;
      const level=y+h*(i+.5)/rows;
      block(0xd65840,x,level,z,width,h/rows,depth);
      block(tile,x,level-h*.32/rows,z,width+.04,h*.32/rows,depth+.06);
      block(0xff9660,x-width/2+.09,level,z,.2,h/rows,depth+.02);
    }
    block(ink,x,y-.09,z,w+.15,.18,d+.12);
    block(cream,x,y-.24,z,w,.13,d);
  }
  function campus(x,z) {
    // Slightly foreshorten the distant facade to leave sky above the flag.
    const block=(color,px,py,pz,w,h,d,roll)=>piece(box,color,px,ground+(py-ground)*.91,pz,w,h*.91,d,roll);
    block(0xcc654a,x,ground+2.05,z,12,4.1,3.6);
    roof(x,ground+4.3*.91,z,12.6,.91,4.3,5);
    for(let floor=0;floor<3;floor++) {
      const y=ground+floor*1.27;
      block(0xffc88a,x,y+.1,z,12.1,.15,3.72);
      for(let i=-6;i<=6;i++) {
        if(Math.abs(i)<2) continue;
        const px=x+i*.91;
        block(stone,px,y+.74,z+1.82,.74,1.07,.11);
        block(ink,px,y+.74,z+1.89,.57,.9,.06);
        block(0x56839a,px,y+.84,z+1.93,.42,.48,.04);
        block(0xe0b58b,px,y+.74,z+1.97,.075,.9,.05);
        block(cream,px,y+.8,z+1.98,.57,.08,.05);
      }
    }
    const front=z+2.65;
    block(tile,x,ground+3.94,z+1.12,2.92,7.88,3);
    block(0xf48a58,x,ground+3.94,front,2.84,7.88,.16);
    for(const s of [-1,1]) block(0xffdc9d,x+s*1.32,ground+3.84,front+.1,.23,7.68,.18);
    for(const y of [2.55,4.03,6.25]) block(cream,x,ground+y,z+1.28,3.12,.2,3.25);
    for(let i=-1;i<=1;i++) {
      block(ink,x+i*.74,ground+6.94,front+.1,.44,1,.09);
      piece(disc,ink,x+i*.74,ground+7.41*.91,front+.1,.44,.1,.44,0,Math.PI/2);
    }
    roof(x,ground+7.96*.91,z+1.22,3.6,1.43,3.7,8);
    block(ink,x,ground+9.96,z+1.22,.07,1,.07);
    const cy=ground+5.15;
    const clockY=ground+5.15*.91;
    piece(disc,ink,x,clockY,front+.14,1.81,.13,1.81,0,Math.PI/2);
    piece(disc,cream,x,clockY,front+.23,1.58,.08,1.58,0,Math.PI/2);
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      block(shade,x+.7*Math.sin(a),cy+.77*Math.cos(a),front+.29,.07,.1,.04,-a);
    }
    block(ink,x,cy+.3,front+.31,.1,.7,.05);
    block(ink,x+.23,cy,front+.31,.55,.1,.05);
    block(cream,x,ground+1.1,front+.16,2,2.2,.25);
    block(ink,x,ground+.94,front+.31,1.42,1.88,.08);
    block(shade,x,ground+.94,front+.37,.08,1.88,.06);
    for(let j=0;j<3;j++) block(stone,x,ground+.05+j*.08,front+.88-j*.22,2.6-j*.2,.1,.46);
    block(0xf0c58e,x,ground+.015,front+.82,2.7,.035,1.62);
  }

  const crowns=[crown(greens,23,random),crown(greens,21,random),crown(blossoms,23,random)];
  const shrub=crown(greens,10,random);
  const twig=crown(greens,13,random);
  function tree(x,z,h,pink=false) {
    const wood=0x533e45;
    piece(disc,0x54834e,x+.35,ground+.012,z,h*.66,.02,h*.31);
    block(wood,x,ground+h*.27,z,h*.085,h*.54,h*.09);
    block(shade,x-h*.03,ground+h*.19,z+h*.047,h*.014,h*.38,.02);
    for(const s of [-1,1]) block(wood,x+s*h*.11,ground+h*.32,z,h*.044,h*.34,h*.05,-s*.76);
    const shape=pink?crowns[2]:crowns[Math.floor(random()*2)];
    const tilt=(random()-.5)*.7;
    piece(shape,0xffffff,x,ground+h*.66,z,h*.74,h*.71,h*.67,tilt);
    for(const s of [-1,1]) {
      piece(pink?shape:twig,0xffffff,x+s*h*.23,ground+h*(.5+random()*.18),z+h*.16,h*.44,h*.41,h*.42,-s*.3);
    }
  }
  function bush(x,z,h) {
    piece(shrub,0xffffff,x,ground+h*.32,z,h*1.56,h,h*1.28);
    for(let i=0;i<5;i++) {
      block([cream,0xff9169,0xffbba0][i%3],x+(random()-.5)*h,ground+h*(.54+random()*.24),z+h*.32,.14,.13,.13);
    }
  }

  const center=1.5, half=10.5;
  const left=center-half+1.1, right=center+half-1.1;
  // Four connected lawns define the bends upstream and downstream.
  function lawn(x1,x2,z1,z2) {
    block(grass,(x1+x2)/2,ground/2,(z1+z2)/2,x2-x1,ground,z2-z1);
  }
  function quay(x,z,length,alongZ=false) {
    function strip(color,offset,y,len,h,d) {
      block(color,x+(alongZ?0:offset),y,z+(alongZ?offset:0),alongZ?d:len,h,alongZ?len:d);
    }
    strip(shade,0,.36,length,.72,.34);
    strip(0x196058,0,.068,length,.136,.4);
    for(let j=0;j<2;j++) for(let i=j*.55;i<length;i+=1.1) {
      const len=Math.min(1.06,length-i);
      strip(j?0xe4ba88:0xbb8061,(len-length)/2+i,.265+j*.25,len,.22,.37);
    }
    strip(stone,0,.71,length,.18,.43);
    strip(cream,0,.79,length,.045,.44);
  }
  lawn(-72,72,-31,-10);
  lawn(-72,left,-10,3.2);
  lawn(right,72,-3.6,15);
  lawn(-72,72,15,65);
  quay((left+72)/2,-10,72-left);
  quay(left,-3.4,13.2,true);
  quay((left-72)/2,3.2,72+left);
  quay((right+72)/2,-3.6,72-right);
  quay(right,5.7,18.6,true);
  quay((right-72)/2,15,72+right);
  for(const s of [-1,1]) {
    block(0xf0c58e,center+s*(half+18),ground+.012,0,36.1,.024,3.45);
    block(stone,center+s*(half+18),ground+.016,1.7,36.1,.032,.16);
  }
  campus(6.2,-14.2);
  for(let i=-14;i<=14;i++) {
    const x=i*3.5;
    if(Math.abs(x-6)<6.8) continue;
    tree(x,-19-random()*2,3.5+random()*2.9);
  }
  for(let i=-11;i<=11;i++) {
    const x=i*3.8;
    if(Math.abs(x-6)<8) continue;
    tree(x,-12.7-random()*1.8,4.4+random()*2.6);
  }
  tree(-2.65,-11.45,5.25,true);
  tree(13.65,-11.5,5.6);
  for(let i=0;i<8;i++) {
    tree(-12-i*3.9,-5-random()*2,3.7+random()*2.45);
    tree(17+i*4,-2.65,4.3+random()*2.1);
  }
  for(let i=0;i<55;i++) {
    const x=random()*60-30;
    if(x<left-1 || x>right+1) bush(x,2.44,.48+random()*.84);
    if(Math.abs(x-6)>2) bush(x,-10.65,.42+random()*.76);
    if(Math.abs(x)>6) bush(x,15.7+random()*2,1+random()*1.75);
  }
  for(let i=0;i<210;i++) {
    const x=random()*48-24, z=random()*12-9.7;
    if((x<left-.4 && Math.abs(z)>1.92) || (x>right+.4 && z>1.92)) {
      block(random()<.5?0x97c956:0xd8dd67,x,ground+.02,z,.18+random()*.45,.04,.12);
    }
  }
  for(let i=-22;i<=22;i++) {
    block(stone,i*1.6,1.26,15.4,.18,1,.18);
    block(cream,i*1.6,1.78,15.4,.28,.15,.28);
  }
  for(let j=0;j<130;j++) {
    const x=random()*52-26, z=15.7+random()*4;
    block(0x97c956,x,ground+.036,z,.15+random()*.45,.05,.16);
    if(j%3) continue;
    block(0x288160,x,ground+.15,z,.06,.28,.07);
    block(j%2?cream:0xff9169,x,ground+.3,z,.19,.13,.14);
  }
  block(0xbb8061,0,1.5,15.4,71,.13,.14);
  block(cream,0,1.59,15.4,71,.07,.15);

  // Use the same parabola for the walking surface, coping and feet.
  const rise=2.28;
  const deck=u=>ground+rise*(1-(u/half)**2);
  const opening=half-1.65;
  const arch=new T.Shape();
  arch.moveTo(-half,0);
  for(let i=-42;i<=42;i++) arch.lineTo(i/4,deck(i/4)-.12);
  arch.lineTo(half,0);
  for(let i=0;i<=64;i++) {
    const a=i*Math.PI/64;
    arch.lineTo(opening*Math.cos(a),2.26*Math.sin(a));
  }
  arch.closePath();
  const span=new T.ExtrudeGeometry(arch,{depth:3.26,bevelEnabled:false});
  piece(span,0xbb8061,center,0,-1.63,1,1,1);
  for(const side of [-1,1]) {
    const z=side*1.64;
    for(let i=0;i<38;i++) {
      const a=Math.PI*(i+.5)/38;
      const dx=opening*Math.sin(a), dy=-2.26*Math.cos(a);
      block(i%3?0xffdb9f:0xe4ba88,center+opening*Math.cos(a),2.26*Math.sin(a)+.16,z,
        Math.hypot(dx,dy)*Math.PI/38-.025,.34,.12,Math.atan2(dy,dx));
    }
    const end=center+side*(half-.61);
    block(0xbb8061,end,.38,0,1.24,.76,3.8);
    for(let j=0;j<3;j++) block(j===2?stone:0xe4ba88,end,.19+j*.245,0,1.32,.21,3.9);
  }
  for(let i=-21;i<=21;i++) {
    const u=i*.5, x=center+u, y=deck(u);
    if(i<21) {
      const a=Math.atan2(deck(u+.5)-y,.5), mid=(deck(u+.5)+y)*.5;
      const len=.5/Math.cos(a)+.015;
      block(stone,x+.25,mid-.105,0,len,.21,3.48,a);
      for(const s of [-1,1]) {
        block(cream,x+.25,mid-.12,s*1.75,len,.105,.11,a);
        block(cream,x+.25,mid+.82,s*1.51,len,.13,.16,a);
      }
    }
    for(const s of [-1,1]) {
      const z=s*1.51, major=i%3===0;
      const w=major ? .22 : .1;
      block(s>0?cream:0xe4ba88,x,y+.42,z,w,major?1.08:.86,w);
      if(!major) continue;
      block(stone,x,y+.1,z,.32,.2,.32);
      block(stone,x,y+1.01,z,.32,.15,.32);
      block(cream,x,y+1.11,z,.36,.1,.36);
      if(Math.abs(i)!==15 || s<0) continue;
      block(ink,x,y+1.62,z,.12,1.05,.12);
      block(ink,x,y+2.17,z,.47,.12,.47);
      block(0xffd298,x,y+2.49,z,.39,.54,.39);
      block(cream,x,y+2.49,z,.27,.46,.42);
      block(ink,x,y+2.83,z,.63,.16,.63);
      block(ink,x,y+2.98,z,.36,.16,.36);
    }
  }
  const windows=[];
  for(const [shape,items] of batches) {
    const mesh=new T.InstancedMesh(shape,shape.hasAttribute('color')?leaves:flat,items.length);
    items.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new T.Color(color));
      if(color===0x56839a) windows.push({mesh,i});
    });
    world.add(mesh);
  }
  batches.clear();

  let day=1;
  function daylight() {
    const next=Number(host.dataset.day) || 1;
    if(next===day) return;
    day=next;
    seed=42;
    world.background.dispose();
    world.background=sky(random,window.campusArt?.days[day-1]);
    windows.forEach(({mesh,i},n)=>{
      mesh.setColorAt(i,new T.Color(day===5 && n%3 ? 0xffda62 : 0x56839a));
      mesh.instanceColor.needsUpdate=true;
    });
  }

  // Refresh the reflection on a camera or daylight change.
  const reflection=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  const mirror=camera.clone();
  const uniforms={
    reflection:{value:reflection.texture}, time:{value:0},
    size:{value:new T.Vector2()}, shallow:{value:new T.Color(0x74d5bf)},
    deep:{value:new T.Color(0x287e95)}
  };
  // Keep the static depth with the colour so moving feet, rails and the
  // river still occlude one another. WebGL 1 can render the scene directly.
  const dynamic=renderer.capabilities.isWebGL2 ? new T.Scene() : world;
  let backdrop;
  if(dynamic!==world) {
    backdrop=new T.WebGLRenderTarget(1,1,{
      minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(1,1)
    });
    backdrop.texture.colorSpace=T.SRGBColorSpace;
    const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{image:{value:backdrop.texture},depthMap:{value:backdrop.depthTexture}},
      vertexShader:`
        varying vec2 st;
        void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`
        varying vec2 st;
        uniform sampler2D image,depthMap;
        void main(){
          gl_FragDepth=texture2D(depthMap,st).r;
          gl_FragColor=texture2D(image,st);
          #include <colorspace_fragment>
        }`
    }));
    screen.frustumCulled=false;
    screen.renderOrder=-1;
    dynamic.add(screen);
  }
  const water=new T.Mesh(new T.PlaneGeometry(150,25),new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 pos;
      void main(){
        pos=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 pos;
      uniform sampler2D reflection;
      uniform float time;
      uniform vec2 size;
      uniform vec3 shallow,deep;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
      void main(){
        vec2 uv=gl_FragCoord.xy/size;
        float row=floor(gl_FragCoord.y);
        float shift=sin(row*1.34+time*1.3)+sin(row*.68-time+pos.x*.8);
        vec2 sampleUV=vec2(uv.x,1.-uv.y)+vec2(floor(2.*shift),floor(shift*.75))/size;
        vec3 reflected=texture2D(reflection,sampleUV).rgb;
        float wave=hash(vec2(floor((gl_FragCoord.x+shift*2.+time*2.)/7.),row));
        float depth=clamp(.12+(.3-uv.y)*2.7+.14*wave,0.,1.);
        vec3 color=mix(mix(shallow,deep,depth),reflected,.26);
        float shadow=(1.-smoothstep(1.6,3.1,abs(pos.y-2.12)))*(1.-smoothstep(9.,10.,abs(pos.x-1.5)));
        color*=1.-shadow*.41;
        if(wave>.89) color=mix(color,vec3(.28,.75,.64),.47);
        if(wave>.976) color=vec3(1.,.93,.58);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }));
  water.rotation.x=-Math.PI/2;
  water.position.z=2.5;
  dynamic.add(water);

  // Rigid parts share one draw call per joint, including the face details.
  const party=new T.Group();
  dynamic.add(party);
  function joint(parent,parts,x=0,y=0,z=0) {
    const mesh=new T.InstancedMesh(box,flat,parts.length);
    mesh.position.set(x,y,z);
    parts.forEach(([color,px,py,pz,w,h,d],i)=>{
      transform.position.set(px,py,pz);
      transform.rotation.set(0,0,0);
      transform.scale.set(w,h,d);
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
      mesh.setColorAt(i,new T.Color(color));
    });
    parent.add(mesh);
    return mesh;
  }
  // The flag and duck stay outside the cached scenery. Each flag strip
  // hinges on the previous one, with the first edge attached to the pole.
  const flag=new T.Group();
  flag.position.set(6.2,ground+10.19*.91,-14.2+1.22);
  party.add(flag);
  const folds=Array.from({length:6},(_,i)=>joint(flag,[
    [i%3===1?0xd64032:0xef4839,.09,0,0,.19,.43,.055]
  ]));
  const duck=joint(party,[
    [0xffffff,0,.21,0,1.02,.4,.58],[0xffffff,.38,.56,0,.47,.54,.47],
    [0xffffff,-.54,.35,0,.25,.22,.42],[0xff922e,.72,.51,0,.27,.14,.38],
    ...[-1,1].flatMap(s=>[
      [ink,.47,.64,s*.24,.1,.1,.04],[0xffefc1,-.12,.24,s*.28,.56,.23,.08],
      [0xa5e1e8,-.43,.026,s*.43,.98,.025,.061],[cream,-1.14,.023,s*.53,.28,.02,.06]
    ])
  ]);
  function breeze(t) {
    duck.position.set(1+5.6*Math.sin(t*.16-.65),.012+.026*Math.sin(t*2.2),5.75+.5*Math.sin(t*.5));
    duck.rotation.y=-Math.PI/2*(1-Math.tanh(8*Math.cos(t*.16-.65)));
    duck.rotation.z=.036*Math.sin(t*2);
    let x=0,z=0;
    folds.forEach((fold,i)=>{
      const a=.58*Math.sin(t*3-i*.84);
      fold.position.set(x,i*.012*Math.sin(t*3-i*.6),z);
      fold.rotation.y=a;
      x+=.18*Math.cos(a);
      z-=.18*Math.sin(a);
    });
  }
  function student(shirt) {
    const hair=0x202539, skin=0xffcb92;
    const body=new T.Group();
    party.add(body);
    const head=joint(body,[
      [skin,0,0,0,.79,.67,.66],[hair,0,.35,0,.93,.27,.81],
      [hair,0,.49,0,.7,.1,.67],[hair,0,.06,-.3,.91,.6,.28],
      [hair,-.34,.14,.32,.2,.32,.11],[hair,-.1,.21,.34,.22,.18,.1],
      [hair,.32,.14,.31,.18,.31,.13],[hair,.12,.25,.34,.12,.13,.1],
      ...[-1,1].flatMap(s=>[
        [0xe78a68,s*.245,-.14,.34,.11,.06,.03],
        [hair,s*.407,.12,.015,.105,.39,.54]
      ]),[0xb55d51,0,-.19,.34,.1,.045,.04]
    ],0,1.64,0);
    joint(body,[
      [shirt,0,.936,0,.67,.72,.46],[cream,0,1.24,.245,.44,.12,.04],
      [cream,0,1.15,.245,.19,.1,.04],[0x6a423c,0,1.04,.25,.085,.2,.03],
      [0x6a423c,0,.97,-.29,.58,.61,.23],
      ...[-1,1].map(s=>[ink,s*.24,1.05,.24,.066,.48,.056])
    ]);
    const eyes=joint(head,[-1,1].map(s=>[hair,s*.165,0,.34,.083,.15,.04]),0,-.03,0);
    const longHair=joint(head,[
      [hair,0,-.335,-.32,.9,.68,.26],
      ...[-1,1].map(s=>[hair,s*.42,-.25,.04,.14,.72,.55])
    ]);
    const skirt=joint(body,[[shirt,0,.56,0,.76,.24,.55],[shirt,0,.41,0,.89,.14,.62]]);
    const sides=[-1,1];
    const arms=sides.map(s=>joint(body,[
      [shirt,0,-.12,0,.21,.42,.34],[skin,0,-.42,.02,.19,.23,.25]
    ],s*.426,1.17,0));
    const legs=sides.map(s=>joint(body,[
      [0x39476b,0,.37,0,.228,.57,.31],[cream,0,.148,.04,.24,.13,.36],
      [hair,0,.052,.054,.27,.104,.43]
    ],s*.16,0,0));
    return {body,head,eyes,longHair,skirt,arms,legs};
  }
  const students=[0xe65237,0x407db3,0x259480].map(student);
  const fatigue=joint(students[0].body,[
    [ink,0,0,0,.95,.48,.08],[ink,.53,0,0,.13,.22,.08],
    [cream,0,0,.06,.79,.32,.06],[0xe65237,-.26,0,.12,.18,.24,.06]
  ],0,2.67,0);
  // Follow the local student's head through camera changes without moving the camera.
  const anchor=new T.Vector3();
  let reaction, responseAt;
  function pinReaction() {
    if(!reaction?.isConnected) return;
    anchor.copy(students[0].body.position);
    anchor.y+=fatigue.visible?3.02:2.32;
    anchor.project(camera);
    reaction.style.setProperty('--pin-x',Math.round((1+anchor.x)*viewWidth/2)+'px');
    reaction.style.setProperty('--pin-y',Math.round((1-anchor.y)*viewHeight/2)+'px');
  }
  let count=0;
  function pose(t,moving) {
    breeze(t);
    fatigue.visible=host.dataset.tired==='true';
    const waiting=moving && host.dataset.waiting==='true';
    for(let i=0;i<count;i++) {
      const {body,head,eyes,arms,legs}=students[i];
      eyes.scale.y=moving && (t+i*.8)%4.4>4.24 ? .2 : 1;
      const offset=i-(count-1)*.5;
      const phase=t*.38;
      const arrivalGap=moving && count>1?Math.max(0,1-t/.85):0;
      const u=offset*(1.7+arrivalGap)+1.75*Math.sin(phase);
      const stride=moving?Math.cos(phase)*Math.sin(t*5.2+i):0;
      const hello=t-i*.26;
      const greeting=moving && hello>0 && hello<1.5?Math.sin(Math.PI*hello/1.5):0;
      body.position.set(center+u,deck(u),.1);
      body.rotation.y=-offset*.31+.45*Math.sin(phase*2);
      head.rotation.y=.21*Math.sin(t*.87+i);
      if(!i && waiting) head.rotation.y+=.58*Math.sin(t*2.3);
      const progress=(t-responseAt-i*.18)/1.4;
      const together=reaction?.dataset.group==='true';
      const acting=(!i || together) && moving && reaction?.isConnected && progress>=0 && progress<1 ? Math.sin(progress*Math.PI) : 0;
      const speaking=reaction?.dataset.kind==='mic';
      head.rotation.x=acting*(speaking?-.12:.28);
      if(together) {
        head.rotation.y-=offset*.52*acting;
        body.rotation.y-=offset*.28*acting;
      }
      arms[1].rotation.z=Math.max(greeting,together?acting:0)*(2.15+.19*Math.sin(t*12));
      legs.forEach((leg,j)=>{
        const step=(j?1:-1)*stride;
        leg.position.z=.126*step;
        const dx=leg.position.x*Math.cos(body.rotation.y)+leg.position.z*Math.sin(body.rotation.y);
        leg.position.y=deck(u+dx)-deck(u)+.075*Math.max(0,step);
        leg.rotation.z=Math.atan(-2*rise*(u+dx)/(half*half));
        arms[j].rotation.x=-.29*step+acting*(speaking && j?1.65:.64);
      });
    }
  }

  let yaw=.1, zoom=1, drag, frame, arrival, last;
  let active=false, dirty=true, viewWidth=0, viewHeight=0;
  function paint() {
    if(!active || !canvas.isConnected || !host.clientWidth || !host.clientHeight) return;
    if(dirty) {
      viewWidth=host.clientWidth;
      viewHeight=host.clientHeight;
      const ratio=viewWidth/viewHeight;
      const height=Math.max(18,30/ratio)/zoom;
      const w=Math.min(720,viewWidth), h=Math.max(1,Math.round(w/ratio));
      if(canvas.width!==w || canvas.height!==h) {
        renderer.setSize(w,h,false);
        reflection.setSize(w,h);
        backdrop?.setSize(w,h);
        uniforms.size.value.set(w,h);
      }
      const top=height/2, right=top*ratio;
      const focus=4.92-(zoom-1)*1.72;
      // Leave room for the top-right toggle on narrow screens.
      const shift=T.MathUtils.clamp((480-viewWidth)/40,0,4)/zoom;
      for(const cam of [camera,mirror]) {
        const sign=cam===camera?1:-1;
        Object.assign(cam,{left:shift-right,right:shift+right,top,bottom:-top});
        cam.position.set(54*Math.sin(yaw),sign*(focus+11.8),54*Math.cos(yaw));
        cam.lookAt(0,sign*focus,0);
        cam.updateProjectionMatrix();
      }
      party.visible=water.visible=false;
      renderer.setRenderTarget(reflection);
      renderer.render(world,mirror);
      if(backdrop) {
        renderer.setRenderTarget(backdrop);
        renderer.render(world,camera);
      }
      renderer.setRenderTarget(null);
      party.visible=water.visible=true;
      dirty=false;
    }
    renderer.render(dynamic,camera);
    pinReaction();
  }
  function redraw() {
    dirty=true;
    paint();
  }
  const observer=new ResizeObserver(()=>{
    if(viewWidth!==host.clientWidth || viewHeight!==host.clientHeight) redraw();
  });
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,yaw};
  };
  canvas.onpointermove=e=>{
    if(!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    yaw=T.MathUtils.clamp(drag.yaw+(e.clientX-drag.x)*.003,-.72,.72);
    redraw();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onwheel=e=>{
    e.preventDefault();
    zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.8,1.8);
    redraw();
  };
  function animate(now) {
    if(!active) return;
    frame=requestAnimationFrame(animate);
    if(document.hidden || now-last<40) return;
    last=now;
    const t=(now-arrival)/1000;
    uniforms.time.value=t;
    pose(t,true);
    paint();
  }
  return {
    react(node) {
      if(!active) return;
      reaction=node;
      responseAt=uniforms.time.value;
      pinReaction();
    },
    start(genders,reduceMotion) {
      reaction=host.querySelector('.reaction');
      responseAt=-2;
      cancelAnimationFrame(frame);
      count=Math.min(students.length,genders.length);
      students.forEach(({body,skirt,longHair},i)=>{
        body.visible=i<count;
        skirt.visible=longHair.visible=genders[i]==='F';
      });
      active=true;
      daylight();
      uniforms.time.value=0;
      pose(0,false);
      host.append(canvas);
      observer.observe(host);
      redraw();
      arrival=last=performance.now();
      if(!reduceMotion) frame=requestAnimationFrame(animate);
    },
    stop() {
      active=false;
      reaction=null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      drag=null;
      canvas.remove();
    }
  };
}
