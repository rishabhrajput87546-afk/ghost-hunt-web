import * as THREE from '/vendor/three/three.module.js';
const socket=io(); let myId=null, roomCode='', ghosts=[], players=new Map(), found=new Set(), flashlightOn=true;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x03060d); scene.fog=new THREE.Fog(0x03060d,7,34);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,100); camera.position.set(0,1.7,5);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); document.querySelector('#scene').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0x9ab9dc,0x10131b,.42)); const ambient=new THREE.AmbientLight(0x24344d,.25); scene.add(ambient);
const lamp=new THREE.SpotLight(0xd8eaff,35,24,Math.PI/7,.45,1); scene.add(lamp); scene.add(lamp.target);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(38,38),new THREE.MeshStandardMaterial({color:0x20242b,roughness:1})); floor.rotation.x=-Math.PI/2; floor.position.y=-.06; scene.add(floor);
const wallMat=new THREE.MeshStandardMaterial({color:0x30343d}), darkMat=new THREE.MeshStandardMaterial({color:0x111722});
function wall(x,y,z,w,h,d,mat=wallMat){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);scene.add(m);return m}
// House perimeter and interior partitions
wall(0,1.5,-18,38,3,.5);wall(0,1.5,18,38,3,.5);wall(-19,1.5,0,.5,3,36);wall(19,1.5,0,.5,3,36);
wall(-7,1.5,-7,.35,3,13);wall(7,1.5,-7,.35,3,13);wall(0,1.5,1,13,3,.35);wall(-12,1.5,7,13,3,.35);wall(12,1.5,7,13,3,.35);
for(let i=0;i<12;i++){let x=-15+(i%4)*10,z=-14+Math.floor(i/4)*12;let m=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.5,1.1),new THREE.MeshStandardMaterial({color:0x29232a}));m.position.set(x,.75,z);scene.add(m)}
const playerMat=new THREE.MeshStandardMaterial({color:0x64b5f6});function makePlayer(id,name,x,z){let g=new THREE.Group();let body=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.65,4,8),playerMat);body.position.y=.8;g.add(body);let head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),new THREE.MeshStandardMaterial({color:0xd8c3ae}));head.position.y=1.45;g.add(head);g.position.set(x,0,z);scene.add(g);players.set(id,{group:g,name});}
const ghostMeshes=new Map();function makeGhost(g){let group=new THREE.Group();let mat=new THREE.MeshStandardMaterial({color:0xdcecff,transparent:true,opacity:.68,emissive:0x527ca8,emissiveIntensity:.7});let body=new THREE.Mesh(new THREE.SphereGeometry(.55,16,12),mat);body.scale.y=1.5;body.position.y=1;group.add(body);let eyeMat=new THREE.MeshBasicMaterial({color:0x9deaff});for(let x of [-.18,.18]){let e=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),eyeMat);e.position.set(x,1.2,.48);group.add(e)}group.position.set(g.x,0,g.z);scene.add(group);ghostMeshes.set(g.id,{group,meta:g});}
let yaw=0,pitch=0,keys={};document.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')scan()});document.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
renderer.domElement.addEventListener('click',()=>{if(document.querySelector('#hud').style.display==='block')renderer.domElement.requestPointerLock?.()});document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.002;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.002))}});
function toast(t){let el=document.querySelector('#toast');el.textContent=t;el.style.display='block';setTimeout(()=>el.style.display='none',2300)}
function scan(){let nearest=null,dist=3.4;for(let [id,o] of ghostMeshes){if(found.has(id))continue;let d=camera.position.distanceTo(o.group.position);if(d<dist){nearest=id;dist=d}}if(nearest!==null){socket.emit('evidence',{ghostId:nearest});toast('Ghost evidence detected!')}else toast('No ghost nearby. Keep searching.')}
document.querySelector('#scan').onclick=scan;document.querySelector('#light').onclick=()=>{flashlightOn=!flashlightOn;lamp.intensity=flashlightOn?35:0;document.querySelector('#light').textContent='FLASHLIGHT: '+(flashlightOn?'ON':'OFF')};
document.querySelector('#join').onclick=()=>{let name=document.querySelector('#player').value.trim()||'Player';roomCode=document.querySelector('#room').value.trim().toUpperCase()||'NIGHT';socket.emit('join',{name,room:roomCode})};
socket.on('joined',d=>{
  myId=d.id;ghosts=d.ghosts;
  d.players.forEach(p=>{if(p.id!==myId)makePlayer(p.id,p.name,p.x,p.z)});
  ghosts.forEach(g=>{if(g.active)makeGhost(g);else found.add(g.id)});
  document.querySelector('#menu').style.display='none';
  document.querySelector('#hud').style.display='block';
  document.querySelector('#roomLabel').textContent='ROOM: '+d.room;
  document.querySelector('#status').textContent=`Evidence: ${found.size} / 5`;
  document.querySelector('#joystick').style.display='block';
  toast('Stay together. The house is not empty.');
});
socket.on('players',arr=>{for(let p of arr){if(p.id!==myId&&!players.has(p.id))makePlayer(p.id,p.name,p.x,p.z)}for(let [id,o] of players)if(!arr.some(p=>p.id===id)){scene.remove(o.group);players.delete(id)}});
socket.on('playerMoved',p=>{let o=players.get(p.id);if(o)o.group.position.set(p.x,0,p.z)});
socket.on('ghostFound',g=>{found.add(g.ghostId);let o=ghostMeshes.get(g.ghostId);if(o){scene.remove(o.group);ghostMeshes.delete(g.ghostId)}document.querySelector('#status').textContent=`Evidence: ${found.size} / 5`;toast('Identified: '+g.name)});
socket.on('roundWon',()=>{document.querySelector('#win').style.display='grid';document.exitPointerLock?.()});
document.querySelector('#playAgain').onclick=()=>{location.reload()};
let joy={x:0,y:0};const pad=document.querySelector('#joystick'),stick=document.querySelector('#stick');function joyMove(e){let r=pad.getBoundingClientRect(),t=e.touches?e.touches[0]:e,dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),m=Math.min(32,len);if(len){joy.x=dx/len*m/32;joy.y=dy/len*m/32}stick.style.transform=`translate(${joy.x*32}px,${joy.y*32}px)`}pad.addEventListener('touchstart',e=>{e.preventDefault();joyMove(e)},{passive:false});pad.addEventListener('touchmove',e=>{e.preventDefault();joyMove(e)},{passive:false});pad.addEventListener('touchend',()=>{joy.x=joy.y=0;stick.style.transform=''});pad.addEventListener('mousedown',joyMove);window.addEventListener('mousemove',e=>{if(e.buttons&&e.target===pad)joyMove(e)});window.addEventListener('mouseup',()=>{joy.x=joy.y=0;stick.style.transform=''});
let lastEmit=0;function animate(){requestAnimationFrame(animate);let forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y;let side=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;let v=new THREE.Vector3(side,0,-forward);if(v.length()>1)v.normalize();v.applyAxisAngle(new THREE.Vector3(0,1,0),yaw);camera.position.addScaledVector(v,.105);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-17.5,17.5);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-17.5,17.5);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);lamp.position.copy(camera.position);lamp.position.y-=.1;lamp.target.position.copy(camera.position).add(new THREE.Vector3(0,0,-1).applyEuler(camera.rotation).multiplyScalar(8));let now=performance.now();if(myId&&now-lastEmit>70){socket.emit('move',{x:camera.position.x,z:camera.position.z,rot:yaw});lastEmit=now}let t=now*.001;for(let [id,o] of ghostMeshes){o.group.position.y=.15+Math.sin(t*2+id)*.18;o.group.rotation.y=Math.sin(t*.5+id)*.4}renderer.render(scene,camera)}animate();window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
