
import * as THREE from 'https://unpkg.com/three@0.179.1/build/three.module.js';

const menu = document.getElementById('menu');
const hud = document.getElementById('hud');
const gameOverScreen = document.getElementById('gameOver');
const scoreEl = document.getElementById('score');
const finalScoreEl = document.getElementById('finalScore');
const bestEl = document.getElementById('best');
const startBtn = document.getElementById('startBtn');

let selectedColor = '#ff5252';
document.querySelectorAll('#characters button').forEach(btn => {
  btn.addEventListener('click', () => {
    selectedColor = btn.dataset.color;
    document.querySelectorAll('#characters button').forEach(b => b.style.outline = '');
    btn.style.outline = '3px solid white';
  });
});

let scene, camera, renderer;
let player, police;
let lane = 0;
const laneX = [-4, 0, 4];
const obstacles = [];
let speed = 0.45;
let score = 0;
let running = false;
let clock;

startBtn.addEventListener('click', startGame);

function startGame() {
  menu.classList.add('hidden');
  hud.classList.remove('hidden');
  bestEl.textContent = localStorage.getItem('runner_best') || '0';

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x87ceeb, 20, 150);

  camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 1000);
  camera.position.set(0, 6, 12);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(devicePixelRatio);
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);

  // Luzes
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 2);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(10, 20, 10);
  sun.castShadow = true;
  scene.add(sun);

  // Chão
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(14, 1, 400),
    new THREE.MeshStandardMaterial({ color: 0x333333 })
  );
  road.receiveShadow = true;
  road.position.z = -180;
  scene.add(road);

  // Faixas
  for (let z = 0; z > -400; z -= 10) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.05, 4),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    stripe.position.set(0, 0.55, z);
    scene.add(stripe);
  }

  // Jogador
  player = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.2, 1.2),
    new THREE.MeshStandardMaterial({ color: selectedColor })
  );
  player.castShadow = true;
  player.position.set(0, 1.6, 5);
  scene.add(player);

  // Policial
  police = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.2, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x1e40af })
  );
  police.position.set(0, 1.6, 8);
  scene.add(police);

  // Cenário lateral
  for (let i = 0; i < 80; i++) {
    createBuilding(-12, -i * 10);
    createBuilding(12, -i * 10);
  }

  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', onKey);
  window.addEventListener('touchstart', onTouch);

  clock = new THREE.Clock();
  running = true;
  animate();
}

function createBuilding(x, z) {
  const h = 2 + Math.random() * 10;
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(4, h, 4),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(Math.random(), 0.5, 0.5)
    })
  );
  building.position.set(x, h / 2, z);
  scene.add(building);
}

function spawnObstacle() {
  const obs = new THREE.Mesh(
    new THREE.BoxGeometry(2, 2, 2),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
  );
  const obstacleLane = Math.floor(Math.random() * 3);
  obs.position.set(laneX[obstacleLane], 1.5, -120);
  scene.add(obs);
  obstacles.push(obs);
}

let spawnTimer = 0;

function animate() {
  if (!running) return;
  requestAnimationFrame(animate);

  const dt = clock.getDelta();
  spawnTimer += dt;

  if (spawnTimer > 0.8) {
    spawnObstacle();
    spawnTimer = 0;
  }

  // Movimento suave do jogador
  player.position.x += (laneX[lane] - player.position.x) * 0.2;
  player.rotation.z = Math.sin(performance.now() * 0.01) * 0.05;
  player.position.y = 1.6 + Math.abs(Math.sin(performance.now() * 0.02)) * 0.15;

  // Policial segue
  police.position.x += (player.position.x - police.position.x) * 0.08;
  police.position.z += (player.position.z + 3 - police.position.z) * 0.03;

  // Obstáculos
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.position.z += speed * 2.2;

    if (obs.position.distanceTo(player.position) < 1.7) {
      endGame();
    }

    if (obs.position.z > 15) {
      scene.remove(obs);
      obstacles.splice(i, 1);
      score += 10;
      scoreEl.textContent = score;
      speed += 0.002;
    }
  }

  // Câmera
  camera.position.x += (player.position.x - camera.position.x) * 0.08;
  camera.lookAt(player.position.x, 2, player.position.z - 8);

  renderer.render(scene, camera);
}

function onKey(e) {
  if (e.key === 'ArrowLeft' && lane > 0) lane--;
  if (e.key === 'ArrowRight' && lane < 2) lane++;
}

let touchStartX = 0;
function onTouch(e) {
  const x = e.touches[0].clientX;
  if (!touchStartX) {
    touchStartX = x;
    return;
  }
  const diff = x - touchStartX;
  if (diff > 40 && lane < 2) lane++;
  if (diff < -40 && lane > 0) lane--;
  touchStartX = 0;
}

function endGame() {
  running = false;
  finalScoreEl.textContent = score;
  const best = Math.max(score, Number(localStorage.getItem('runner_best') || 0));
  localStorage.setItem('runner_best', best);
  gameOverScreen.classList.remove('hidden');
}

function onResize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
