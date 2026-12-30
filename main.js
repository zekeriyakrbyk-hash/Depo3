import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=s=>document.querySelector(s);
const mount=$('#game'),overlay=$('#overlay');
const ui={count:$('#count'),score:$('#score'),coins:$('#coins'),wave:$('#wave')};
const scene=new THREE.Scene();scene.background=new THREE.Color(0x91b7c8);scene.fog=new THREE.Fog(0x91b7c8,35,105);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,180);
camera.position.set(0,18,13);camera.lookAt(0,0,-5);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd9edff,0x354333,2));
const sun=new THREE.DirectionalLight(0xfff1d6,2.8);sun.position.set(-7,15,8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const material=(c,r=.8,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const mats={road:material(0x303b43),line:material(0xe2d6a6),grass:material(0x526b50),uniform:material(0x304f79),skin:material(0xd5a47b),dark:material(0x17212b),zombie:material(0x688b65),gold:material(0xf4c542,.35,.45),wood:material(0x98633f),blue:material(0x25b8e6,.3,.2)};
const ground=new THREE.Mesh(new THREE.PlaneGeometry(160,190),mats.grass);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.14,-65);ground.receiveShadow=true;scene.add(ground);
const road=new THREE.Mesh(new THREE.PlaneGeometry(11,150),mats.road);road.rotation.x=-Math.PI/2;road.position.set(0,-.09,-60);road.receiveShadow=true;scene.add(road);
function line(x,z1,z2,w){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,z2-z1),mats.line);o.rotation.x=-Math.PI/2;o.position.set(x,-.045,(z1+z2)/2);scene.add(o)}
line(0,-135,12,.09);line(-5.42,-135,12,.12);line(5.42,-135,12,.12);
for(let z=4;z>-130;z-=13)for(const side of [-1,1]){const h=5+Math.random()*10,w=2+Math.random()*2;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,6),material([0x667783,0x887e72,0x596b76,0x9a8c78][Math.floor(Math.random()*4)]));b.position.set(side*(7+Math.random()*2),h/2-.1,z);b.castShadow=true;b.receiveShadow=true;scene.add(b);for(let y=1.5;y<h-.5;y+=1.8)for(let x=-w/2+.5;x<w/2;x+=1){const win=new THREE.Mesh(new THREE.BoxGeometry(.4,.6,.035),material(0x9fc7d2,.35));win.position.set(b.position.x+x,y,z+3.02);scene.add(win)}}
let soldiers=[],bullets=[],enemies=[],gates=[],obstacles=[];
let running=false,units=1,score=0,coins=0,wave=1,playerX=0,elapsed=0,fireTimer=0,spawnTimer=2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function makeSoldier(x,z){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.55,4,8),mats.uniform);body.position.y=.72;body.castShadow=true;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.19,12,10),mats.skin);head.position.y=1.2;g.add(head);const helmet=new THREE.Mesh(new THREE.SphereGeometry(.21,12,8),material(0x263e50));helmet.scale.y=.55;helmet.position.y=1.32;g.add(helmet);for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.34,3,6),mats.dark);leg.position.set(side*.12,.25,0);g.add(leg);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.3,3,6),mats.uniform);arm.position.set(side*.25,.77,-.08);arm.rotation.z=side*.35;g.add(arm)}const gun=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.55),mats.dark);gun.position.set(0,.86,-.36);g.add(gun);g.position.set(x,0,z);g.userData.offset=x;g.userData.phase=Math.random()*6;scene.add(g);return g}
function formation(){soldiers.forEach(s=>scene.remove(s));soldiers=[];const cols=Math.min(5,Math.ceil(Math.sqrt(units*1.5)));for(let i=0;i<units;i++){const row=Math.floor(i/cols),col=i%cols;soldiers.push(makeSoldier((col-(Math.min(cols,units-row*cols)-1)/2)*.65,4+row*.7))}ui.count.textContent=units}
function shoot(x,z){const b=new THREE.Mesh(new THREE.SphereGeometry(.075,8,8),mats.gold);b.position.set(x,.95,z);scene.add(b);bullets.push(b)}
function spawnZombie(x,z){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.52,4,8),mats.zombie);body.position.y=.65;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),material(0x789b70));head.position.y=1.15;g.add(head);for(const s of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.4,3,6),mats.zombie);arm.position.set(s*.34,.68,-.03);arm.rotation.z=s*.35;g.add(arm)}g.position.set(x,0,z);scene.add(g);enemies.push({g,hp:2,dead:false})}
function spawnGate(z){const g=new THREE.Group();for(const x of [-1.55,1.55]){const p=new THREE.Mesh(new THREE.BoxGeometry(.82,1.35,.9),mats.wood);p.position.set(x,.68,0);g.add(p)}const field=new THREE.Mesh(new THREE.PlaneGeometry(1.3,2.3),new THREE.MeshBasicMaterial({color:0x20bfff,transparent:true,opacity:.38,side:THREE.DoubleSide,depthWrite:false}));field.position.set(0,1.12,0);g.add(field);const label=new THREE.Mesh(new THREE.BoxGeometry(.95,.3,.08),new THREE.MeshBasicMaterial({color:0x087fba}));label.position.y=2.35;g.add(label);g.position.z=z;scene.add(g);gates.push(g)}
function spawnObstacle(z){const o=new THREE.Mesh(new THREE.BoxGeometry(1.35,1.1,1),mats.wood);o.position.set((Math.random()-.5)*5,.55,z);o.userData.hp=2;o.userData.dead=false;o.castShadow=true;scene.add(o);obstacles.push(o)}
function updateHud(){ui.count.textContent=units;ui.score.textContent=score;ui.coins.textContent=coins;ui.wave.textContent=wave}
function reset(){units=1;score=0;coins=0;wave=1;playerX=0;elapsed=0;fireTimer=0;spawnTimer=2;for(const a of [...enemies.map(x=>x.g),...bullets,...gates,...obstacles])scene.remove(a);enemies=[];bullets=[];gates=[];obstacles=[];formation();updateHud()}
function gameOver(){running=false;$('#panel-title').textContent='GÖREV SONA ERDİ';$('#panel-copy').textContent='Puan: '+score+' · Altın: '+coins+' · Yeniden denemek için hazır ol.';$('#start').textContent='TEKRAR OYNA';overlay.style.display='grid'}
$('#start').addEventListener('click',()=>{reset();running=true;overlay.style.display='none';$('#panel-title').textContent='DEPO3';$('#start').textContent='OYUNA BAŞLA'});
function movePointer(e){if(!running)return;const r=renderer.domElement.getBoundingClientRect();playerX=clamp(((e.clientX-r.left)/r.width-.5)*9,-4.3,4.3)}
renderer.domElement.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture?.(e.pointerId);movePointer(e)});
renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')movePointer(e)});
function award(){coins++;score+=10;updateHud()}
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-(animate.last||now))/1000,.04);animate.last=now;
if(running){elapsed+=dt;fireTimer+=dt;spawnTimer-=dt;const speed=9+Math.min(6,wave*.35);
for(const s of soldiers){s.position.x+=(playerX+s.userData.offset-s.position.x)*Math.min(1,dt*8);s.position.y=.025*(1+Math.sin(elapsed*10+s.userData.phase))}
if(fireTimer>.4){fireTimer=0;for(const s of soldiers)shoot(s.position.x,s.position.z-.55)}
if(spawnTimer<=0){spawnTimer=Math.max(1.8,4.5-wave*.12);for(let i=0;i<2+Math.min(wave,3);i++)spawnZombie((Math.random()-.5)*8,-30-Math.random()*7);if(Math.random()>.25)spawnGate(-35);spawnObstacle(-43);if(elapsed>wave*28){wave++;updateHud()}}
for(const b of bullets)b.position.z-=dt*25;
for(const e of enemies){e.g.position.z+=dt*(3.5+wave*.12);for(const b of bullets){if(b.visible&&b.position.distanceTo(e.g.position.clone().add(new THREE.Vector3(0,.8,0)))<.72){b.visible=false;e.hp--}}if(e.hp<=0&&!e.dead){e.dead=true;scene.remove(e.g);award()}if(e.g.position.z>5&&!e.dead){e.dead=true;scene.remove(e.g);units=Math.max(0,units-1);formation();if(units===0)gameOver()}}
enemies=enemies.filter(e=>!e.dead);bullets=bullets.filter(b=>b.visible&&b.position.z>-120);
for(const o of obstacles){o.position.z+=dt*speed;for(const b of bullets){if(b.visible&&!o.userData.dead&&b.position.distanceTo(o.position.clone().add(new THREE.Vector3(0,.5,0)))<.8){b.visible=false;o.userData.hp--;if(o.userData.hp<=0){o.userData.dead=true;scene.remove(o);award()}}}if(!o.userData.dead&&Math.abs(o.position.z-4)<.7&&Math.abs(o.position.x-playerX)<1.05){o.userData.dead=true;scene.remove(o);units=Math.max(0,units-1);formation();if(!units)gameOver()}}
obstacles=obstacles.filter(o=>!o.userData.dead&&o.position.z<90);
for(const g of gates){g.position.z+=dt*speed;if(Math.abs(g.position.z-4)<.65){if(Math.abs(playerX)<.75){units+=5;score+=20;formation();updateHud()}else if(Math.abs(playerX)>1.1){units=Math.max(0,units-1);formation();if(!units)gameOver()}g.position.z=1000}}
gates=gates.filter(g=>g.position.z<100);
}
renderer.render(scene,camera)}
requestAnimationFrame(animate);
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))}
addEventListener('resize',resize);
