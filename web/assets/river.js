import * as T from '../vendor/three.module.min.js';

// A low-poly stand-in for the real 丽娃河 / 丽虹桥: dark mirror water, stone banks,
// white flat bridge, metasequoia and willows, red-brick pitched roofs. No GLB assets.
export function buildRiver(host, onFailure) {
  const renderer = new T.WebGLRenderer({antialias:false, alpha:false});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label','丽娃河与白色丽虹桥的立体场景');
  canvas.addEventListener('webglcontextlost',onFailure);
  renderer.setPixelRatio(1);
  const world = new T.Scene();
  const sky = document.createElement('canvas');
  sky.width=2;
  sky.height=256;
  const ctx=sky.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,256);
  gradient.addColorStop(0,'#8fc4d8');
  gradient.addColorStop(.55,'#d6e6dc');
  gradient.addColorStop(1,'#f3e2c0');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,2,256);
  world.background=new T.CanvasTexture(sky);
  world.background.colorSpace=T.SRGBColorSpace;
  world.fog = new T.Fog(0xb9d4cc,46,86);
  world.add(new T.HemisphereLight(0xfff5ed,0x8fa9a0,1.25));
  const sun = new T.DirectionalLight(0xfff0d5,2.1);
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
  const cylinder = new T.CylinderGeometry(.5,.5,1,12);
  const fir = new T.ConeGeometry(.5,1,7);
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
  const stone = 0xe9e6da, trim = 0xf8f5ea, brick = 0xa8503c, glass = 0x2c4a52;
  const bank = 0x9b8f7d, bark = 0x5d4a3f;
  const greens = [0x1d4038,0x285a48,0x36724f,0x4b8c58,0x6b9e5e];
  const willow = [0x3e7c4e,0x55925a,0x77a763];

  // 杉树：细高叠锥；垂柳：下垂细枝；梧桐：宽圆冠。三种共用同一套合批。
  function tree(x,z,size,kind=0) {
    if (kind===0) {
      piece(cylinder,bark,x,size*.3,z,.12*size,.6*size,.12*size);
      for(let i=0;i<3;i++) {
        const y=size*(.42+i*.27);
        piece(fir,greens[1+i%2],x,y,z,size*(.56-i*.11),size*.62,size*(.56-i*.11));
      }
      return;
    }
    piece(cylinder,bark,x,size*.28,z,.14*size,.56*size,.14*size);
    if (kind===1) {
      piece(leaf,greens[3],x,size*.86,z,size*.62,size*.42,size*.62);
      for(let i=0;i<9;i++) {
        const a=i/9*Math.PI*2, r=size*.27;
        const px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r;
        block(willow[i%3],px,size*.53,pz,.055*size,.66*size,.055*size,Math.cos(a)*.16);
      }
    } else {
      piece(leaf,greens[3],x,size*.92,z,size*.86,size*.72,size*.86);
      piece(leaf,greens[4],x-size*.3,size*1.02,z+.1,size*.5,size*.46,size*.5);
      piece(leaf,greens[2],x+size*.3,size*.98,z-.1,size*.52,size*.48,size*.52);
    }
  }

  // 红砖坡顶低层楼（群贤堂、文史楼一带），没有臆造的钟楼。
  function campus(x,z) {
    block(brick,x,2.6,z,22,5.2,4);
    piece(roof,0x4b4038,x,6.0,z,23,1.5,4.8);
    block(trim,x,5.2,z,22.4,.2,4.3);
    block(trim,x,.7,z,22.4,.22,4.3);
    for(let i=-7;i<=7;i++) {
      for(const y of [1.9,4.0]) {
        const px=x+i*1.42;
        block(trim,px,y,z+2,.98,1.54,.18);
        block(glass,px,y,z+2.12,.76,1.3,.12);
        block(stone,px,y,z+2.2,.055,1.3,.05);
      }
    }
    block(0x7a4838,x,2.9,z+2.12,1.5,2.9,.14);
    for(let i=0;i<6;i++) block(trim,x-10+i*4,5.35,z+2.1,2.4,.12,.14);
  }

  block(0x7d9150,0,.2,-42,160,.84,61);
  campus(-4,-19);
  // 河尽头的水杉林与校园树影
  for (let i=0;i<38;i++) {
    const x = random()*68-34;
    if (Math.abs(x+4)>2.8) tree(x,-13-random()*2,3+random()*6,i%7===0?2:0);
  }
  for (const side of [-1,1]) {
    block(0x87a15a,side*36.5,.21,0,60,.82,52);
    // 石砌驳岸：分层灰石，实景里沿河连续延伸
    block(bank,side*6.65,.42,0,.72,1.0,43);
    block(0xb4a892,side*6.65,.92,0,.76,.12,43);
    for(let i=-20;i<=20;i++) block(0x877c6c,side*6.65,.3,i*2,.74,.06,.1);
    block(0xd6c9a6,side*8,.63,0,2,.05,43);
    for (let i=-5;i<=6;i++) {
      tree(side*(10+random()*4),i*2.7,3.4+random()*4,i%3===0?1:(i%3===1?2:0));
    }
    for (let i=0;i<110;i++) {
      const z=random()*28-14;
      if (Math.abs(z)<1.7) continue;
      const x=side*(6.75+random()*.36);
      piece(leaf,greens[i%5],x,.8,z,.64,.57,.69);
      piece(leaf,[0xf3b6a4,0xffe1b7,0xdd8a78][i%3],x,1.08,z,.17,.17,.17);
    }
  }
  // 水面上的荷叶与睡莲，贴着驳岸疏疏落落
  for(let i=0;i<26;i++) {
    const side=i%2?1:-1, z=random()*26-13;
    const x=side*(5.6+random()*.7);
    piece(leaf,0x4e7f4a,x,.06,z,.5+random()*.4,.055,.5+random()*.4);
    if(i%5===0) piece(leaf,0xf2c3c0,x+.1,.14,z+.1,.16,.12,.16);
  }

  // 丽虹桥：近水平的白色桥面，简洁栏杆，无路灯塔柱。
  const deck = x => 2.42 - .005*x*x;
  const arch = new T.Shape();
  arch.moveTo(-7.75,0);
  for(let i=-31;i<=31;i++) arch.lineTo(i/4,deck(i/4));
  arch.lineTo(7.75,0);
  for(let i=24;i>=-24;i--) arch.lineTo(i/4,1.86*Math.sqrt(1-(i/24)**2));
  arch.closePath();
  const span = new T.ExtrudeGeometry(arch,{depth:2.5,bevelEnabled:false});
  piece(span,stone,0,0,-1.25,1,1,1);
  for(let i=-15;i<=15;i++) {
    const x=i*.5;
    const slope = Math.atan(-.01*x);
    block(trim,x,deck(x),0,.56,.12,2.8,slope);
    for (const z of [-1.24,1.24]) {
      block(trim,x,deck(x)+.66,z,.57,.12,.16,slope);
      const major = i%3===0;
      const w = major ? .17 : .08;
      block(stone,x,deck(x)+.38,z,w,major?.82:.56,w,slope);
    }
  }
  for (const x of [-6.6,6.6]) {
    for (const z of [-1.22,1.22]) block(0xd9d3c2,x,deck(x)+.5,z,.3,1.0,.3);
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

  // 深绿近镜面的水面：极缓慢的细纹与很淡的反光，让下面的倒影保持清楚。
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
        float ripple=sin(pos.y*13.+sin(pos.x*1.4+time*.4)+time*.45);
        float light=pow(max(0.,ripple*sin(pos.y*5.-time*.3+pos.x*.4)),14.);
        vec3 base=mix(vec3(.025,.13,.115),vec3(.045,.20,.165),.5+.5*sin(pos.y*.5+time*.12));
        gl_FragColor=vec4(base+vec3(.9,.85,.68)*light*.5,.42);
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
