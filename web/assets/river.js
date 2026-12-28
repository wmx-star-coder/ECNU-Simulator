import * as T from '../vendor/three.module.min.js';

export function buildRiver(host, onFailure) {
  const renderer = new T.WebGLRenderer({antialias:false, alpha:false});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label','丽娃河石桥与校园钟楼');
  canvas.addEventListener('webglcontextlost',onFailure);
  renderer.setPixelRatio(1);
  const world = new T.Scene();
  const sky = document.createElement('canvas');
  sky.width=2;
  sky.height=256;
  const ctx=sky.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,256);
  gradient.addColorStop(0,'#58b6de');
  gradient.addColorStop(.45,'#a5e1e8');
  gradient.addColorStop(1,'#efad83');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,2,256);
  world.background=new T.CanvasTexture(sky);
  world.background.colorSpace=T.SRGBColorSpace;
  world.fog = new T.Fog(0x9fe5e3,42,78);
  world.add(new T.HemisphereLight(0xfff5ed,0xa0c4f0,1.35));
  const sun = new T.DirectionalLight(0xfff0d5,2.35);
  sun.position.set(-14,19,10);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,far:65});
  sun.shadow.normalBias=.045;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  world.add(sun);

  const camera = new T.OrthographicCamera(-16,16,7,-7,0.1,100);
  const box = new T.BoxGeometry();
  const leaf = new T.DodecahedronGeometry(0.5);
  const fir = new T.ConeGeometry(.5,1,7);
  const cylinder = new T.CylinderGeometry(.5,.5,1,12);
  const roof = new T.ConeGeometry(.71,1,4).rotateY(Math.PI/4);
  const batches = new Map();
  const transform = new T.Object3D();
  let seed = 374;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  // Batch repeated shapes with per-instance colour for a small number of draw calls.
  function piece(geometry,color,x,y,z,w,h,d,roll=0,tilt=0) {
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(tilt,0,roll);
    transform.updateMatrix();
    if (!batches.has(geometry)) batches.set(geometry,[]);
    batches.get(geometry).push({matrix:transform.matrix.clone(),color});
  }
  const block = (...args) => piece(box,...args);
  const stone = 0xe8ca9f, trim = 0xffe7b8, brick = 0xb65038, glass = 0x234155;
  const evergreen = [0x154958,0x196058,0x288160,0x4aab61,0x97c956];

  function tree(x,z,size,pink=false) {
    const palette = pink ? [0xc45e69,0xf5928a,0xffb2ae,0xffd3ba] : evergreen;
    const base = .62;
    piece(cylinder,0x664439,x,base+size*.32,z,.13*size,.65*size,.13*size);
    for (const sign of [-1,1]) {
      block(0x664439,x+sign*size*.11,base+size*.45,z,.08*size,.43*size,.08*size,-sign*.65);
    }
    for (let i=0;i<21;i++) {
      const a = random()*Math.PI*2;
      const r = random()*.37;
      const elevation = .58+random()*.44-r*.32;
      const color = palette[Math.min(palette.length-1,Math.floor((elevation-.44)*palette.length*1.7))];
      const width = (.28+random()*.29)*size;
      piece(leaf,color,x+Math.cos(a)*r*size,base+size*elevation,z+Math.sin(a)*r*size,
        width,width*.88,width,random(),random());
    }
    piece(cylinder,0x63843d,x+.4,.64,z-.2,size*.85,.03,size*.47);
  }

  function campus(x,z) {
    block(brick,x,3.45,z,22,5.8,4);
    piece(roof,0xb53728,x,7,z,23,1.6,4.8);
    for (const y of [.9,3.55,6.25]) block(trim,x,y,z,22.3,.22,4.3);
    for (let i=-7;i<=7;i++) {
      if (Math.abs(i)<2) continue;
      for (const y of [2.25,4.9]) {
        const px=x+i*1.42;
        block(trim,px,y,z+2,.98,1.91,.18);
        block(glass,px,y,z+2.12,.76,1.64,.12);
        block(stone,px,y,z+2.2,.055,1.64,.05);
        block(stone,px,y+.34,z+2.2,.77,.06,.05);
      }
    }
    block(0xec7849,x,5.5,z+1.4,3.2,10,3.2);
    for (const y of [6.3,9.1,10.7]) block(trim,x,y,z+1.4,3.55,.22,3.55);
    for (let i=-1;i<=1;i++) {
      block(glass,x+i*.89,9.9,z+3,.55,1.25,.12);
      block(glass,x+i*.89,2.1,z+3,.67,3,.13);
    }
    piece(roof,0xc84733,x,11.75,z+1.4,3.9,2,3.9);
    piece(cylinder,0x795038,x,13,z+1.4,.07,.96,.07);
    piece(cylinder,trim,x,7.73,z+3.1,2,.14,2,0,Math.PI/2);
    block(glass,x,8,z+3.2,.09,.62,.06);
    block(glass,x+.24,7.65,z+3.2,.58,.09,.06,-.36);
  }

  block(0x849b48,0,.2,-42,160,.84,61);
  campus(-4,-19);
  for (let i=0;i<38;i++) {
    const x = random()*68-34;
    if (Math.abs(x+4)>2.8) tree(x,-13-random()*2,3+random()*6,i%6===0);
  }
  for (const side of [-1,1]) {
    block(0x8fac50,side*36.5,.21,0,60,.82,52);
    block(stone,side*6.65,.27,0,.65,.84,43);
    block(0xd6b686,side*8,.63,0,2,.05,43);
    for (let i=-5;i<=6;i++) {
      tree(side*(10+random()*4),i*2.7,3.4+random()*4,i%3===0);
    }
    for (let i=0;i<110;i++) {
      const z=random()*28-14;
      if (Math.abs(z)<1.7) continue;
      const x=side*(6.75+random()*.36);
      piece(leaf,evergreen[i%5],x,.8,z,.64,.57,.69);
      piece(leaf,[0xffb7aa,0xffe1b7,0xe06570][i%3],x,1.08,z,.17,.17,.17);
    }
  }

  // Continuous curved stone arch with individually sloped balustrades.
  const deck = x => 2.49 - .029*x*x;
  const arch = new T.Shape();
  arch.moveTo(-7.75,0);
  for(let i=-31;i<=31;i++) arch.lineTo(i/4,deck(i/4));
  arch.lineTo(7.75,0);
  for(let i=24;i>=-24;i--) arch.lineTo(i/4,1.98*Math.sqrt(1-(i/24)**2));
  arch.closePath();
  const span = new T.ExtrudeGeometry(arch,{depth:2.5,bevelEnabled:false});
  piece(span,stone,0,0,-1.25,1,1,1);
  for(let i=-15;i<=15;i++) {
    const x=i*.5;
    const slope = Math.atan(-.058*x);
    block(trim,x,deck(x),0,.56,.12,2.8,slope);
    for (const z of [-1.24,1.24]) {
      block(trim,x,deck(x)+.78,z,.57,.13,.16,slope);
      const major = i%3===0;
      const w = major ? .21 : .09;
      block(stone,x,deck(x)+.45,z,w,major?1.03:.7,w,slope);
      if (major) piece(leaf,trim,x,deck(x)+1.05,z,.29,.32,.29);
    }
  }
  for (const x of [-6,6]) {
    for (const z of [-1.22,1.22]) {
      const y=deck(x);
      piece(cylinder,glass,x,y+1.35,z,.105,2.7,.105);
      block(0xffdc81,x,y+2.81,z,.45,.62,.45);
      piece(roof,glass,x,y+3.28,z,.72,.36,.72);
      block(glass,x,y+2.48,z,.56,.13,.56);
    }
  }

  const material = new T.MeshToonMaterial();
  const scenery = new T.Group();
  for (const [geometry,items] of batches) {
    const mesh = new T.InstancedMesh(geometry,material,items.length);
    items.forEach(({matrix,color},i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new T.Color(color));
    });
    scenery.add(mesh);
  }
  batches.clear();
  world.add(scenery);
  const mirror = scenery.clone();
  mirror.scale.y=-1;
  world.add(mirror);
  for (const shape of scenery.children) {
    shape.castShadow = shape.receiveShadow = true;
  }

  const water = new T.Mesh(new T.PlaneGeometry(13,120),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:{value:0}},
    vertexShader:`varying vec2 pos;
      void main(){
        pos=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 pos;
      uniform float time;
      void main(){
        float ripple=sin(pos.y*18.+sin(pos.x*2.+time)+time*1.5);
        float light=pow(max(0.,ripple*sin(pos.y*8.-time+pos.x*.72)),9.);
        vec3 base=mix(vec3(.025,.29,.31),vec3(.10,.48,.45),.5+.5*sin(pos.y*1.2+time*.45));
        gl_FragColor=vec4(base+vec3(1.,.83,.52)*light,.72);
        #include <colorspace_fragment>
      }`
  }));
  water.position.z=48;
  water.rotation.x=-Math.PI/2;
  world.add(water);

  function student(color) {
    const group = new T.Group();
    const male = new T.Group(), lady = new T.Group();
    group.add(male,lady);
    const materials = new Map();
    function part(parent,geometry,tint,x,y,z,w,h,d) {
      const key = geometry.uuid+'/'+tint;
      let mat = materials.get(key);
      if (!mat) { mat = new T.MeshStandardMaterial({color:tint,flatShading:true}); materials.set(key,mat); }
      const mesh = new T.Mesh(geometry,mat);
      mesh.position.set(x,y,z);
      mesh.scale.set(w,h,d);
      parent.add(mesh);
      return mesh;
    }
    for(const side of [-1,1]) {
      part(male,cylinder,0x243654,side*.13,.31,0,.19,.56,.2);
      part(male,leaf,0xfff3de,side*.13,.09,.06,.24,.17,.39);
      part(lady,cylinder,0x3b3a52,side*.13,.3,0,.18,.5,.19);
      part(lady,leaf,0xfff3de,side*.13,.11,.06,.23,.16,.37);
      // 长发：头两侧各一片，垂到肩
      part(lady,box,0x3a2b2c,side*.3,1.28,-.03,.16,.68,.42);
      if(side===-1) {
        part(male,cylinder,color,-.29,.83,0,.14,.47,.19);
        part(lady,cylinder,color,-.29,.83,0,.14,.47,.19);
      }
    }
    part(male,cylinder,color,0,.84,0,.52,.61,.42);
    part(lady,fir,color,0,.5,0,.66,.9,.58); // 裙摆：锥尖朝上，上窄下宽
    part(lady,cylinder,color,0,.86,0,.5,.55,.4);
    for(const g of [male,lady]) {
      part(g,leaf,0xf7bd8d,0,1.36,0,.56,.6,.54);
      part(g,leaf,0x432e2e,0,1.5,-.05,.64,.48,.61);
      for(const x of [-.1,.1]) part(g,leaf,0x342329,x,1.35,.233,.044,.065,.04);
      part(g,box,0x674335,0,.87,-.22,.42,.47,.24);
    }
    group.userData.arm = part(male,cylinder,color,.29,.83,0,.14,.47,.19);
    group.userData.ladyArm = part(lady,cylinder,color,.29,.83,0,.14,.47,.19);
    group.userData.setGender = g => {
      male.visible = g !== 'F';
      lady.visible = g === 'F';
      group.userData.arm3d = g === 'F' ? group.userData.ladyArm : group.userData.arm;
    };
    group.scale.setScalar(1.38);
    world.add(group);
    return group;
  }
  const students = [0xcd3421,0x265c9d,0xe8a22a].map(student);
  let yaw=.13, zoom=1, drag, frame;
  function paint() {
    const ratio=host.clientWidth/Math.max(1,host.clientHeight);
    const height=Math.max(8.65,9/ratio)/zoom;
    Object.assign(camera,{left:-height*ratio,right:height*ratio,top:height,bottom:-height});
    camera.position.set(32*Math.sin(yaw),8.6,32*Math.cos(yaw));
    camera.lookAt(0,5.9,0);
    camera.updateProjectionMatrix();
    renderer.render(world,camera);
  }
  function resize() {
    if (!canvas.isConnected || !host.clientWidth) return;
    const factor = Math.min(1, 480 / host.clientWidth);
    renderer.setSize(Math.round(host.clientWidth*factor),Math.round(host.clientHeight*factor),false);
    paint();
  }
  const observer = new ResizeObserver(resize);
  canvas.onpointerdown = e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,yaw};
  };
  canvas.onpointermove = e=>{
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    yaw=T.MathUtils.clamp(drag.yaw+(e.clientX-drag.x)*.003,-.72,.72);
    paint();
  };
  canvas.onlostpointercapture=()=>{ drag=null; };
  canvas.onwheel = e=>{
    e.preventDefault();
    zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.8,1.8);
    paint();
  };
  let last=0;
  let arrival=0;
  function animate(time) {
    frame=requestAnimationFrame(animate);
    if(time-last<40 || document.hidden) return;
    last=time;
    water.material.uniforms.time.value=time/1000;
    students.forEach((person,i)=>{
      if(!person.visible) return;
      const t=Math.max(0,(time-arrival)/1000-i*.55);
      // 沿桥面缓慢走动、偶尔转头；只有一人短暂抬手打招呼
      const x=person.userData.baseX;
      person.position.x=x+.32*Math.sin(t*.45+i*.8);
      person.rotation.y=-x*.55+.16*Math.sin(t*.7+i);
      const greeting = i===0 && t<1.6 ? Math.min(1,t*3,(1.6-t)*3)*.85 : 0;
      const arm = person.userData.arm3d;
      arm.rotation.z=greeting;
      arm.position.set(.29+.22*Math.sin(greeting),1.06-.22*Math.cos(greeting),0);
    });
    paint();
  }
  return {
    start(genders,reduceMotion) {
      const list = Array.isArray(genders) ? genders : Array(genders).fill('M');
      arrival=performance.now();
      students.forEach((person,i)=>{
        person.visible=i<list.length;
        const g=list[i] || 'M';
        person.userData.setGender(g);
        const arm = person.userData.arm3d;
        arm.rotation.z=0;
        arm.position.set(.29,.83,0);
        const x=(i-(list.length-1)/2)*1.12;
        person.userData.baseX=x;
        person.position.set(x,deck(x)+.05,.24);
        person.rotation.y=-x*.55;
      });
      renderer.shadowMap.needsUpdate=true;
      host.append(canvas);
      observer.observe(host);
      resize();

      cancelAnimationFrame(frame);
      if (!reduceMotion) frame=requestAnimationFrame(animate);
    },
    stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.remove();
    }
  };
}
