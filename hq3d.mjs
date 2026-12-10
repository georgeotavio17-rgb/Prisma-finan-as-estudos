import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Original procedural models; no remote images or model downloads.
export function createHQ(host, agents, callbacks) {
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x101b2a);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  const canvas=renderer.domElement;canvas.className='agency-room agency-hq-canvas';canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Prisma HQ, escritório tridimensional interativo');
  canvas.style.cssText='display:block;width:100%;aspect-ratio:940/540;touch-action:pan-y;cursor:grab;outline-offset:2px;';
  host.prepend(canvas);
  const camera=new THREE.PerspectiveCamera(36,940/540,.1,130);
  const ambient=new THREE.HemisphereLight(0xd6edff,0x74624d,2.1);scene.add(ambient);
  const sun=new THREE.DirectionalLight(0xffe2b9,3.4);sun.position.set(-8,14,7);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-14,right:14,top:12,bottom:-12,near:1,far:42});sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;scene.add(sun);
  const rim=new THREE.DirectionalLight(0x91cfff,1.4);rim.position.set(8,8,-9);scene.add(rim);
  const material=(c,rough=.65,metal=0)=>new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
  const m={wall:material(0x24374b,.83),wall2:material(0x35485a),trim:material(0x162335,.55),gold:material(0xb28b49,.34,.65),wood:material(0xa77a4c,.47),darkWood:material(0x5a402e,.56),metal:material(0x263241,.45,.6),leather:material(0x1d2a3a,.83),rug:material(0x43556b,.96),white:material(0xdde7ec,.65),glass:new THREE.MeshStandardMaterial({color:0x6ba2bd,transparent:true,opacity:.22,roughness:.15,metalness:.15,depthWrite:false}),black:material(0x0c1826,.45),plant:material(0x47774d,.9),pot:material(0xe1d3bb,.75)};
  const root=new THREE.Group();scene.add(root);
  const geometryCache=new Map();
  function mesh(g,mat,parent=root,x=0,y=0,z=0){const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  function box(w,h,d,mat,parent=root,x=0,y=0,z=0,round=0){
    const key=[w,h,d,round].join('/');let g=geometryCache.get(key);
    if(!g){g=round?new RoundedBoxGeometry(w,h,d,2,Math.min(round,w/3,h/3,d/3)):new THREE.BoxGeometry(w,h,d);geometryCache.set(key,g);}
    return mesh(g,mat,parent,x,y,z);
  }
  const sphereG=new THREE.SphereGeometry(1,20,14);
  function sphere(rx,ry,rz,mat,parent,x,y,z){const a=mesh(sphereG,mat,parent,x,y,z);a.scale.set(rx,ry,rz);return a;}
  const cylinderG=new THREE.CylinderGeometry(1,1,1,16);
  function cylinder(r,h,mat,parent,x,y,z){const o=mesh(cylinderG,mat,parent,x,y,z);o.scale.set(r,h,r);return o;}
  function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function woodTexture(){
    const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');let seed=731;
    const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    x.fillStyle='#93623f';x.fillRect(0,0,512,512);
    for(let j=0;j<8;j++)for(let i=-1;i<5;i++){const xx=i*128+(j%2)*64,yy=j*64;
      const base=145+Math.floor(rnd()*31);x.fillStyle='rgb('+base+','+(base-47)+','+(base-77)+')';x.fillRect(xx+1,yy+1,127,63);
      for(let k=0;k<10;k++){x.strokeStyle='rgba(45,20,10,'+(rnd()*.15)+')';x.beginPath();x.moveTo(xx,yy+rnd()*64);x.lineTo(xx+128,yy+rnd()*64);x.stroke();}
    }
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
  }
  const floorMat=new THREE.MeshStandardMaterial({map:woodTexture(),roughness:.68});
  box(19.4,.35,10.9,m.trim,root,0,-.22,.4,.08);
  box(19.15,.06,10.65,floorMat,root,0,-.015,.4);
  box(19.4,3.5,.22,m.wall,root,0,1.75,-5);
  box(19.2,.15,.32,m.gold,root,0,3.55,-4.92);
  box(19.2,.22,.28,m.trim,root,0,.12,-4.86);
  // Panoramic window bands and inset skyline silhouettes.
  const skyMat=material(0x2d6076,.9);
  for(const side of [-1,1]){
    const wx=side*5.9;
    box(6.5,2.25,.09,skyMat,root,wx,2,-4.84);
    for(let i=0;i<9;i++){const h=.4+((i*17+side*11+100)%9)*.14;const b=box(.47,h,.06,material(i%2?0x24475d:0x1b394e),root,wx-2.85+i*.66,.9+h/2,-4.75);b.castShadow=false;
      for(let j=0;j<3;j++)box(.055,.07,.025,m.gold,root,wx-2.99+i*.66+j*.13,1.08,-4.69).castShadow=false;}
    box(6.55,2.28,.06,m.glass,root,wx,2,-4.62).castShadow=false;
    for(let k=-3;k<=3;k++)box(.055,2.3,.12,m.trim,root,wx+k*1.02,2,-4.57);
    box(6.6,.08,.16,m.trim,root,wx,.9,-4.57);
    box(6.6,.08,.16,m.trim,root,wx,3.1,-4.57);
  }
  box(.22,2.2,3.7,m.wall2,root,-9.6,1.1,-3.05);
  box(.22,2.2,3.7,m.wall2,root,9.6,1.1,-3.05);
  // Side cabinets, shelving, baseboard and brass light strips.
  for(const side of [-1,1]){
    const x=side*8.44;
    box(1.25,1.0,.65,m.darkWood,root,x,.5,-4.0,.04);
    box(1.37,.08,.72,m.wood,root,x,1.04,-4,.03);
    for(let i=0;i<3;i++){box(.36,.86,.04,m.wood,root,x-.4+i*.4,.51,-3.65);box(.10,.025,.035,m.gold,root,x-.4+i*.4,.65,-3.61);}
    box(.07,2.5,.09,m.gold,root,x-side*.78,2.0,-4.72);
  }
  const screens=[];
  function screen(w,h,parent,x,y,z,title){
    const g=group(parent,x,y,z);
    box(w+.08,h+.08,.10,m.black,g,0,0,0,.025);
    const cv=document.createElement('canvas');cv.width=512;cv.height=256;const ctx=cv.getContext('2d');
    const texture=new THREE.CanvasTexture(cv);texture.colorSpace=THREE.SRGBColorSpace;
    const mat=new THREE.MeshStandardMaterial({map:texture,emissive:0xb9d9ff,emissiveMap:texture,emissiveIntensity:.38,roughness:.5});
    const panel=mesh(new THREE.PlaneGeometry(w,h),mat,g,0,0,.056);panel.castShadow=false;panel.receiveShadow=false;
    const item={ctx,texture,title,last:''};screens.push(item);return item;
  }
  const hub=screen(5.0,1.9,root,0,2.25,-4.72,'PRISMA HQ');
  box(5.22,.055,.11,m.gold,root,0,3.28,-4.63);
  function screenDraw(s,lines,accent='#7bd9bc'){
    const key=lines.join('|')+accent;if(s.last===key)return;s.last=key;
    const x=s.ctx;x.fillStyle='#0b1728';x.fillRect(0,0,512,256);
    x.fillStyle='#142b42';x.fillRect(0,0,512,48);
    x.fillStyle=accent;x.font='bold 24px system-ui';x.fillText(s.title,20,32,470);
    x.fillStyle='#dcebf5';x.font='19px system-ui';lines.slice(0,4).forEach((v,i)=>x.fillText(String(v),20,82+i*40,470));
    x.fillStyle=accent;x.fillRect(20,238,472,3);s.texture.needsUpdate=true;
  }
  function plant(x,z,size=1){
    const p=group(root,x,0,z);p.scale.setScalar(size);
    const pot=mesh(new THREE.CylinderGeometry(.33,.25,.47,18),m.pot,p,0,.235,0);pot.castShadow=true;
    cylinder(.035,.85,m.darkWood,p,0,.75,0);
    for(let i=0;i<8;i++){const ang=i*Math.PI*2/8;const leaf=sphere(.11,.35,.17,m.plant,p,Math.sin(ang)*.23,.72+(i%3)*.15,Math.cos(ang)*.23);leaf.rotation.set(Math.cos(ang)*.65,ang,Math.sin(ang)*.65);}
  }
  plant(-8.9,3.7);plant(8.9,4.1);plant(-8.4,-2.5,.8);plant(8.6,-2.4,.8);
  // Central meeting area with a woven rug and small conference table.
  box(4.8,.025,2.1,m.rug,root,0,.035,.95,.03);
  const table=group(root,0,0,.05);
  box(2.45,.10,.62,m.darkWood,table,0,.76,0,.05);
  box(2.42,.025,.60,m.wood,table,0,.825,0,.04);
  for(const x of [-.96,.96])box(.09,.74,.44,m.metal,table,x,.37,0);
  box(.35,.025,.26,m.white,table,.35,.855,0,.015);
  const actorMap={},selectables=[];
  const agentMaterials={green:material(0x236c5b),cyan:material(0x337392),gold:material(0x9b793e),violet:material(0x63538c),navy:material(0x293a55)};
  const skins=[0xd7aa89,0xba876a,0xc99270,0xe1b99c,0xa97b62].map(c=>material(c,.78));
  const hairs=[0x342b28,0x30231d,0x92908d,0x30282b,0x473225].map(c=>material(c,.85));
  function chair(parent,x,z){
    const g=group(parent,x,0,z);
    cylinder(.06,.45,m.metal,g,0,.24,0);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const bar=box(.06,.06,.36,m.metal,g,Math.sin(a)*.15,.07,Math.cos(a)*.15,.02);bar.rotation.y=a;cylinder(.055,.07,m.black,g,Math.sin(a)*.34,.05,Math.cos(a)*.34);}
    box(.57,.12,.54,m.leather,g,0,.49,0,.06);box(.57,.62,.11,m.leather,g,0,.87,.27,.065);
    for(const side of [-1,1]){box(.055,.22,.055,m.metal,g,side*.31,.65,0);box(.075,.07,.36,m.leather,g,side*.31,.77,0,.025);}
  }
  function station(a,index){
    const g=group(root,(a.x+22)*.1,0,(a.z+10)*.1);g.userData.agent=a.id;selectables.push(g);
    const coat=agentMaterials[a.material]||m.wall2;
    box(3.8,.045,2.9,m.rug,g,0,.025,.5,.04);
    box(3.45,.12,1.48,m.wood,g,0,.84,0,.04);
    for(const xx of [-1.54,1.54]){box(.09,.79,1.27,m.metal,g,xx,.40,0,.02);}
    box(3.20,.23,.07,m.darkWood,g,0,.65,-.67);
    box(1.0,.05,.38,m.black,g,0,.93,.51,.025);
    for(let j=0;j<7;j++)for(let k=0;k<3;k++)box(.07,.018,.045,m.wall2,g,-.30+j*.09,.963,.42+k*.08,.004).castShadow=false;
    box(.11,.045,.18,m.black,g,.70,.93,.51,.02);
    for(const xx of [-.79,.79]){box(.33,.04,.27,m.black,g,xx,.93,-.22,.02);box(.07,.30,.07,m.metal,g,xx,1.10,-.25);}
    const sc1=screen(1.30,.72,g,-.78,1.55,-.36,a.short);
    const sc2=screen(1.30,.72,g,.78,1.55,-.36,'STATUS');
    box(.32,.035,.25,m.white,g,-1.31,.93,.34,.01);box(.03,.035,.21,m.gold,g,-1.24,.96,.34);
    cylinder(.10,.19,m.pot,g,1.33,.99,.34);
    chair(g,-.05,1.05);
    const p=group(root,(a.x+21.5)*.1,0,(a.z+20.5)*.1);p.userData.agent=a.id;selectables.push(p);
    // Articulated, stylized human anatomy, distinct clothing and features.
    const body=group(p,0,.84,0);
    sphere(.24,.34,.135,coat,body,0,.25,0);
    box(.12,.34,.03,m.white,body,0,.28,-.13,.012);
    box(.038,.22,.035,m.gold,body,0,.30,-.155,.008);
    cylinder(.07,.13,skins[index],body,0,.57,0);
    const head=group(body,0,.78,0);
    sphere(.155,.205,.15,skins[index],head,0,0,0);
    sphere(.161,.125,.151,hairs[index],head,0,.12,.012);
    sphere(.046,.075,.05,skins[index],head,-.157,-.01,0);
    sphere(.046,.075,.05,skins[index],head,.157,-.01,0);
    for(const s of [-1,1])sphere(.018,.015,.012,m.black,head,s*.053,.022,-.139);
    sphere(.021,.022,.027,skins[index],head,0,-.018,-.149);
    if(index===2||index===3){for(const s of [-1,1])box(.10,.052,.014,m.metal,head,s*.056,.02,-.15,.006);box(.028,.015,.015,m.gold,head,0,.02,-.155);}
    const arms=[],legs=[];
    for(const s of [-1,1]){
      const arm=group(body,s*.25,.44,0);
      sphere(.071,.165,.074,coat,arm,0,-.13,0);
      const fore=group(arm,0,-.27,0);
      sphere(.061,.12,.062,coat,fore,0,-.10,0);
      sphere(.056,.069,.057,skins[index],fore,0,-.225,0);
      arms.push({arm,fore,s});
      const leg=group(p,s*.115,.84,0);
      sphere(.095,.225,.10,m.leather,leg,0,-.19,0);
      const shin=group(leg,0,-.39,0);
      sphere(.078,.18,.08,m.leather,shin,0,-.17,0);
      box(.17,.11,.27,m.black,shin,0,-.35,-.07,.035);
      legs.push({leg,shin,s});
    }
    const halo=mesh(new THREE.RingGeometry(.36,.41,36),new THREE.MeshBasicMaterial({color:0xe7bd62,transparent:true,opacity:.65,side:THREE.DoubleSide}),p,0,.035,0);halo.rotation.x=-Math.PI/2;halo.visible=false;halo.castShadow=false;
    actorMap[a.id]={p,body,head,arms,legs,sc1,sc2,halo,previous:null,yaw:0};
  }
  agents.forEach(station);
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  let drag=null,dragged=false,lastW=0,lastH=0,disposed=false;
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,last:e.clientX};dragged=false;canvas.setPointerCapture?.(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(Math.abs(e.clientX-drag.x)>5)dragged=true;if(dragged){callbacks.rotate((e.clientX-drag.last)*.22);drag.last=e.clientX;}});
  canvas.addEventListener('pointercancel',()=>{drag=null;dragged=false;});
  canvas.addEventListener('pointerup',e=>{
    if(!drag)return;const moved=dragged;drag=null;dragged=false;if(moved)return;
    const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(selectables,true);
    for(const hit of hits){let o=hit.object;while(o&&!o.userData.agent)o=o.parent;if(o?.userData.agent){callbacks.select(o.userData.agent);break;}}
  });
  canvas.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();callbacks.zoom(e.deltaY>0?-.1:.1);},{passive:false});
  canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();callbacks.rotate(e.key==='ArrowLeft'?-7:7);}if(e.key==='+'||e.key==='-'){e.preventDefault();callbacks.zoom(e.key==='+'?.1:-.1);}});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disposed=true;callbacks.fallback('Contexto gráfico interrompido.');});
  function render(state){
    if(disposed)return null;
    const w=Math.max(1,Math.round(host.clientWidth)),h=Math.max(1,Math.round(w*540/940));
    if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();lastW=w;lastH=h;}
    let target=new THREE.Vector3(0,.7,.35);
    if(state.follow&&state.selected&&state.motion[state.selected]){const p=state.motion[state.selected];target.set(p.x*.1,1.0,p.z*.1);}
    const angle=state.camera*Math.PI/180,dist=(state.follow&&state.selected?10:25.5)/Math.max(.65,state.zoom);
    camera.position.set(target.x+Math.sin(angle)*dist*.82,target.y+dist*.68,target.z+Math.cos(angle)*dist*.82);
    camera.lookAt(target);
    const output={};
    for(const [i,a] of agents.entries()){
      const actor=actorMap[a.id],motion=state.motion[a.id];if(!motion)continue;
      const x=motion.x*.1,z=motion.z*.1,phase=state.visualTime*.007+i*1.4,walking=!motion.seated&&motion.path.length>0;
      if(actor.previous&&walking){const dx=x-actor.previous.x,dz=z-actor.previous.z;if(Math.hypot(dx,dz)>.002)actor.yaw=Math.atan2(-dx,-dz);}
      actor.previous={x,z};actor.p.position.set(x,0,z);actor.p.rotation.y=motion.seated?0:state.meeting&&!walking?Math.atan2(x,z-.05):actor.yaw;
      const pulse=state.visualTime<(state.pulse[a.id]||0);
      const wave=state.animating?Math.sin(phase):0;actor.body.position.y=motion.seated?.58:.84+(walking?Math.abs(wave)*.035:Math.sin(phase)*.008);
      actor.head.rotation.y=motion.seated?wave*.10:wave*.12;
      for(const arm of actor.arms){arm.arm.rotation.x=motion.seated?1.15+wave*.055*arm.s:walking?wave*.55*arm.s:state.meeting?.30+wave*.24*arm.s:0;arm.fore.rotation.x=motion.seated?.65+wave*.055*arm.s:walking?.16:state.meeting?.55:0;}
      for(const l of actor.legs){l.leg.position.y=motion.seated?.52:.84;l.leg.rotation.x=motion.seated?Math.PI/2:walking?wave*.48*l.s:0;l.shin.rotation.x=motion.seated?-Math.PI/2:walking?-Math.max(0,-wave*l.s)*.36:0;l.shin.scale.y=motion.seated?1.35:1;}
      actor.halo.visible=pulse||state.selected===a.id;actor.halo.material.color.setHex(pulse?0xffcf63:0x72d4c3);
      const d=state.reports?.[a.id];screenDraw(actor.sc1,[d?.status||'Aguardando dados',d?.rows?.[0]||'Sem registro nesta consulta'],pulse?'#f2c96c':'#7bd9bc');
      screenDraw(actor.sc2,[d?.rows?.[1]||'Dados do servidor',state.meeting?'Reunião demonstrativa':'Simulação financeira']);
      const projected=new THREE.Vector3(x,motion.seated?1.84:2.1,z).project(camera);output[a.id]={x:(projected.x+1)*50,y:(1-projected.y)*50,visible:projected.z<1&&Math.abs(projected.x)<1&&Math.abs(projected.y)<1};
    }
    screenDraw(hub,['5 estações · capital fictício',state.bannerTitle||'Central de operações',state.bannerMessage||'Aguardando registros'],'#e6c987');
    renderer.render(scene,camera);return output;
  }
  return {canvas,render,dispose(){disposed=true;renderer.dispose();canvas.remove();}};
}
