if (typeof THREE === 'undefined') {
    document.body.innerHTML = '<div style="padding:40px;color:#fff;font-size:18px;">Для загрузки 3D-движка Three.js требуется подключение к интернету.</div>';
    throw new Error('Three.js not loaded');
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 900);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.body.appendChild(renderer.domElement);

function createAsphaltTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1e2229';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18000; i++) {
        const v = 22 + Math.random() * 24;
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    ctx.fillStyle = '#eab308';
    ctx.fillRect(252, 0, 3, 512);
    ctx.fillRect(257, 0, 3, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let y = 0; y < 512; y += 64) {
        ctx.fillRect(128, y, 4, 32);
        ctx.fillRect(384, y, 4, 32);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(45, 45);
    tex.anisotropy = 4;
    return tex;
}

function createFacadeTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 256, 512);
    const cols = 6, rows = 14;
    const padX = 10, padY = 10;
    const w = (256 - padX * (cols + 1)) / cols;
    const h = (512 - padY * (rows + 1)) / rows;
    for (let r = 0; r < rows; r++) {
        for (let cl = 0; cl < cols; cl++) {
            const lit = Math.random() > 0.42;
            ctx.fillStyle = lit ? (Math.random() > 0.5 ? '#fde68a' : '#bae6fd') : '#0b0f17';
            ctx.fillRect(padX + cl * (w + padX), padY + r * (h + padY), w, h);
        }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

const asphaltTex = createAsphaltTexture();
const facadeTex = createFacadeTexture();

const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
sunLight.position.set(120, 220, 90);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 550;
const d = 180;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

const timeModes = [
    { name: 'День', sky: 0x7dd3fc, fog: 0xbae6fd, sunColor: 0xfffbeb, sunInt: 1.35, hemiInt: 0.8, night: false },
    { name: 'Закат', sky: 0xf97316, fog: 0xfdba74, sunColor: 0xffedd5, sunInt: 1.1, hemiInt: 0.55, night: false },
    { name: 'Ночь', sky: 0x050811, fog: 0x090d16, sunColor: 0x38bdf8, sunInt: 0.25, hemiInt: 0.25, night: true }
];
let timeIdx = 0;
scene.background = new THREE.Color(timeModes[0].sky);
scene.fog = new THREE.FogExp2(timeModes[0].fog, 0.0022);

const groundGeo = new THREE.PlaneGeometry(1600, 1600);
const groundMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.78,
    metalness: 0.12
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const colliders = [];
const gridStep = 68;
const cityRange = 480;

const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
const glassMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.22,
    metalness: 0.75,
    emissive: 0x1e293b,
    emissiveIntensity: 0.35
});
const concreteMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.65,
    metalness: 0.25
});

for (let gx = -cityRange; gx <= cityRange; gx += gridStep) {
    for (let gz = -cityRange; gz <= cityRange; gz += gridStep) {
        if (Math.abs(gx) < 50 && Math.abs(gz) < 50) continue;

        const sw = new THREE.Mesh(new THREE.BoxGeometry(44, 0.4, 44), sidewalkMat);
        sw.position.set(gx, 0.2, gz);
        sw.receiveShadow = true;
        scene.add(sw);

        const w = 26 + Math.random() * 12;
        const d = 26 + Math.random() * 12;
        const h = 28 + Math.random() * 95;
        const mat = Math.random() > 0.45 ? glassMat : concreteMat;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        mesh.position.set(gx, h / 2 + 0.4, gz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        if (h > 65) {
            const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 8, d * 0.55), sidewalkMat);
            top.position.set(gx, h + 4.4, gz);
            scene.add(top);
        }

        colliders.push({
            minX: gx - w / 2 - 1.2,
            maxX: gx + w / 2 + 1.2,
            minZ: gz - d / 2 - 1.2,
            maxZ: gz + d / 2 + 1.2
        });
    }
}

const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
for (let x = -340; x <= 340; x += 136) {
    for (let z = -340; z <= 340; z += 136) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 11, 6), lampPoleMat);
        pole.position.set(x + 21, 5.5, z + 21);
        scene.add(pole);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.6), lampBulbMat);
        bulb.position.set(x + 20.3, 11, z + 21);
        scene.add(bulb);
    }
}

const cars = [];
function createCar(x, z, colorHex, isPolice = false, isAI = false) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const bodyMat = new THREE.MeshStandardMaterial({
        color: isPolice ? 0x0f172a : colorHex,
        roughness: 0.2,
        metalness: 0.8
    });
    const cabinMat = new THREE.MeshStandardMaterial({
        color: isPolice ? 0xf8fafc : 0x090d16,
        roughness: 0.1,
        metalness: 0.9
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.95, 5.0), bodyMat);
    chassis.position.y = 0.85;
    chassis.castShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.8, 2.6), cabinMat);
    cabin.position.set(0, 1.65, -0.2);
    cabin.castShadow = true;
    group.add(cabin);

    if (!isPolice && !isAI) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.45), bodyMat);
        wing.position.set(0, 1.55, -2.25);
        group.add(wing);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.35, 12);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    const wheels = [];
    [[-1.2, 1.5], [1.2, 1.5], [-1.2, -1.5], [1.2, -1.5]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.48, wz);
        group.add(w);
        wheels.push(w);
    });

    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    [-0.8, 0.8].forEach(hx => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.1), headMat);
        hl.position.set(hx, 0.9, 2.51);
        group.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.1), tailMat);
        tl.position.set(hx, 0.95, -2.51);
        group.add(tl);
    });

    const headlight = new THREE.SpotLight(0xfef08a, 0, 55, Math.PI / 5, 0.45, 1);
    headlight.position.set(0, 1.1, 2.3);
    headlight.target.position.set(0, 0.2, 18);
    group.add(headlight);
    group.add(headlight.target);

    let sirenMesh = null;
    if (isPolice) {
        sirenMesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.22, 0.35),
            new THREE.MeshBasicMaterial({ color: 0xef4444 })
        );
        sirenMesh.position.set(0, 2.15, -0.2);
        group.add(sirenMesh);
    }

    scene.add(group);
    const carObj = {
        mesh: group,
        wheels,
        headlight,
        sirenMesh,
        x,
        z,
        angle: 0,
        speed: 0,
        maxSpeed: isPolice ? 1.15 : (isAI ? 0.55 : 1.25),
        isPolice,
        isAI,
        aiTimer: Math.random() * 120
    };
    cars.push(carObj);
    return carObj;
}

createCar(8, 12, 0xdc2626, false, false);
createCar(-10, 15, 0x2563eb, false, false);
createCar(14, -12, 0xf59e0b, true, false);
const palette = [0x10b981, 0x8b5cf6, 0xf43f5e, 0xe2e8f0, 0x0ea5e9];
for (let i = 0; i < 14; i++) {
    const rx = ((i % 4) - 1.5) * gridStep * 2;
    const rz = (Math.floor(i / 4) - 1.5) * gridStep * 2;
    createCar(rx + 34, rz, palette[i % palette.length], i % 4 === 0, true);
}

function createHuman(colorHex) {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 1.0, 0.42),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6 })
    );
    torso.position.y = 1.25;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.45, 0.45),
        new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.5 })
    );
    head.position.y = 2.02;
    head.castShadow = true;
    g.add(head);

    const legs = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.85, 0.38),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
    );
    legs.position.y = 0.42;
    legs.castShadow = true;
    g.add(legs);
    scene.add(g);
    return g;
}

const playerMesh = createHuman(0x38bdf8);
const player = { x: 0, z: 0, angle: 0, inCar: null };

const peds = [];
for (let i = 0; i < 24; i++) {
    const px = (Math.random() - 0.5) * 600;
    const pz = (Math.random() - 0.5) * 600;
    const m = createHuman([0xf472b6, 0xa78bfa, 0x34d399, 0xfbbf24][i % 4]);
    m.position.set(px, 0, pz);
    peds.push({ mesh: m, x: px, z: pz, angle: Math.random() * Math.PI * 2, timer: 100 });
}

const beaconGroup = new THREE.Group();
const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 3.6, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.15;
const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 80, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
);
beam.position.y = 40;
beaconGroup.add(ring, beam);
scene.add(beaconGroup);

const mission = { x: 136, z: -136, reward: 1000 };
beaconGroup.position.set(mission.x, 0, mission.z);

function spawnNextMission() {
    mission.x = (Math.floor(Math.random() * 9) - 4) * gridStep + 34;
    mission.z = (Math.floor(Math.random() * 9) - 4) * gridStep + 34;
    mission.reward = 800 + Math.floor(Math.random() * 6) * 200;
    beaconGroup.position.set(mission.x, 0, mission.z);
}

const keys = {};
let money = 2500;
let wanted = 0;
let camYaw = 0, camPitch = 0.28, camMode = 0;
let alertTimer = 0;

function showAlert(msg, color = '#4ade80') {
    const el = document.getElementById('alert');
    el.textContent = msg;
    el.style.color = color;
    el.style.opacity = '1';
    alertTimer = 140;
}

window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'KeyF') toggleVehicle();
});
window.addEventListener('keyup', e => keys[e.code] = false);

window.addEventListener('mousemove', e => {
    if (document.pointerLockElement === renderer.domElement || e.buttons === 1) {
        camYaw -= e.movementX * 0.005;
        camPitch = Math.max(0.08, Math.min(0.85, camPitch + e.movementY * 0.004));
    }
});
renderer.domElement.addEventListener('click', () => {
    if (renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
});

document.getElementById('btn-time').onclick = () => {
    timeIdx = (timeIdx + 1) % timeModes.length;
    const m = timeModes[timeIdx];
    scene.background.setHex(m.sky);
    scene.fog.color.setHex(m.fog);
    sunLight.color.setHex(m.sunColor);
    sunLight.intensity = m.sunInt;
    hemiLight.intensity = m.hemiInt;
    glassMat.emissiveIntensity = m.night ? 0.95 : 0.3;
    cars.forEach(c => c.headlight.intensity = m.night ? 2.4 : 0);
};

let highGfx = false;
document.getElementById('btn-gfx').onclick = e => {
    highGfx = !highGfx;
    renderer.setPixelRatio(highGfx ? window.devicePixelRatio : Math.min(window.devicePixelRatio, 1.25));
    sunLight.shadow.mapSize.width = sunLight.shadow.mapSize.height = highGfx ? 2048 : 1024;
    e.target.textContent = highGfx ? 'Графика: Ультра 3D' : 'Графика: K52F Оптимальная';
};

document.getElementById('btn-cam').onclick = e => {
    camMode = (camMode + 1) % 2;
    e.target.textContent = camMode === 0 ? 'Камера: От 3-го лица' : 'Камера: Кинематограф';
};

document.getElementById('btn-clear').onclick = () => {
    if (wanted > 0 && money >= 500) {
        money -= 500;
        wanted = 0;
        showAlert('РОЗЫСК СНЯТ (-$500)', '#38bdf8');
    }
};

function toggleVehicle() {
    if (player.inCar) {
        const c = player.inCar;
        player.x = c.x + Math.cos(c.angle) * 2.8;
        player.z = c.z - Math.sin(c.angle) * 2.8;
        player.inCar = null;
        playerMesh.visible = true;
        return;
    }
    let best = null, minDist = 6.5;
    for (const c of cars) {
        const d = Math.hypot(c.x - player.x, c.z - player.z);
        if (d < minDist) {
            minDist = d;
            best = c;
        }
    }
    if (best) {
        player.inCar = best;
        best.isAI = false;
        playerMesh.visible = false;
        if (best.isPolice && wanted < 2) {
            wanted = 2;
            showAlert('УГОН ПОЛИЦЕЙСКОЙ МАШИНЫ!', '#ef4444');
        }
    }
}

function checkCollision(nx, nz, radius) {
    if (Math.abs(nx) > 540 || Math.abs(nz) > 540) return true;
    for (const b of colliders) {
        if (nx + radius > b.minX && nx - radius < b.maxX &&
            nz + radius > b.minZ && nz - radius < b.maxZ) return true;
    }
    return false;
}

const miniCanvas = document.getElementById('minimap');
const mCtx = miniCanvas.getContext('2d');

function update() {
    if (alertTimer > 0 && --alertTimer === 0) {
        document.getElementById('alert').style.opacity = '0';
    }

    const fwd = (keys['KeyW'] || keys['ArrowUp']) ? 1 : (keys['KeyS'] || keys['ArrowDown']) ? -1 : 0;
    const turn = (keys['KeyA'] || keys['ArrowLeft']) ? 1 : (keys['KeyD'] || keys['ArrowRight']) ? -1 : 0;
    const boost = keys['Space'];

    if (!player.inCar) {
        const spd = (boost ? 0.42 : 0.24) * fwd;
        player.angle += turn * 0.055;
        const nx = player.x + Math.sin(player.angle) * spd;
        const nz = player.z + Math.cos(player.angle) * spd;
        if (!checkCollision(nx, nz, 0.8)) {
            player.x = nx;
            player.z = nz;
        }
        playerMesh.position.set(player.x, 0, player.z);
        playerMesh.rotation.y = player.angle;
    } else {
        const c = player.inCar;
        if (fwd > 0) c.speed = Math.min(c.maxSpeed, c.speed + 0.028);
        else if (fwd < 0) c.speed = Math.max(-c.maxSpeed * 0.45, c.speed - 0.035);
        else c.speed *= 0.965;
        if (boost) c.speed *= 0.9;

        if (Math.abs(c.speed) > 0.03) {
            const dir = c.speed >= 0 ? 1 : -1;
            c.angle += turn * 0.038 * dir;
        }
        const nx = c.x + Math.sin(c.angle) * c.speed;
        const nz = c.z + Math.cos(c.angle) * c.speed;
        if (!checkCollision(nx, nz, 2.2)) {
            c.x = nx;
            c.z = nz;
        } else {
            c.speed = -c.speed * 0.35;
        }
        player.x = c.x;
        player.z = c.z;
        player.angle = c.angle;
    }

    const flash = Math.floor(Date.now() / 150) % 2 === 0;
    for (const c of cars) {
        if (c.isPolice && c.sirenMesh) {
            c.sirenMesh.material.color.setHex(flash ? 0xef4444 : 0x3b82f6);
        }
        if (c !== player.inCar) {
            if (c.isPolice && wanted > 0) {
                const targetA = Math.atan2(player.x - c.x, player.z - c.z);
                let diff = targetA - c.angle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                c.angle += Math.sign(diff) * Math.min(Math.abs(diff), 0.045);
                c.speed = Math.min(c.maxSpeed * 0.92, c.speed + 0.025);
            } else if (c.isAI) {
                c.speed = 0.36;
                if (--c.aiTimer <= 0) {
                    c.aiTimer = 110 + Math.random() * 150;
                    c.angle = [0, Math.PI / 2, Math.PI, -Math.PI / 2][Math.floor(Math.random() * 4)];
                }
            } else {
                c.speed *= 0.94;
            }
            const nx = c.x + Math.sin(c.angle) * c.speed;
            const nz = c.z + Math.cos(c.angle) * c.speed;
            if (!checkCollision(nx, nz, 2.2)) {
                c.x = nx;
                c.z = nz;
            } else {
                c.angle += Math.PI / 2;
            }
        }
        c.mesh.position.set(c.x, 0, c.z);
        c.mesh.rotation.y = c.angle;
        c.wheels.forEach(w => w.rotation.x += c.speed * 0.4);
    }

    for (const p of peds) {
        if (--p.timer <= 0) {
            p.timer = 120 + Math.random() * 140;
            p.angle += (Math.random() - 0.5) * 2.2;
        }
        const nx = p.x + Math.sin(p.angle) * 0.08;
        const nz = p.z + Math.cos(p.angle) * 0.08;
        if (!checkCollision(nx, nz, 0.8)) {
            p.x = nx;
            p.z = nz;
        } else {
            p.angle += Math.PI;
        }
        p.mesh.position.set(p.x, 0, p.z);
        p.mesh.rotation.y = p.angle;

        if (player.inCar && Math.abs(player.inCar.speed) > 0.35 && Math.hypot(p.x - player.x, p.z - player.z) < 2.6) {
            p.x = (Math.random() - 0.5) * 600;
            p.z = (Math.random() - 0.5) * 600;
            if (wanted < 5) wanted++;
            showAlert('РОЗЫСК ПОЛИЦИИ!', '#ef4444');
        }
    }

    ring.rotation.z += 0.03;
    if (Math.hypot(player.x - mission.x, player.z - mission.z) < 5.5) {
        money += mission.reward;
        showAlert(`КОНТРАКТ ВЫПОЛНЕН +$${mission.reward}`, '#4ade80');
        spawnNextMission();
    }

    const dist = player.inCar ? (camMode === 0 ? 11.5 : 18) : 6.5;
    const totalYaw = player.angle + camYaw;
    const targetCamX = player.x - Math.sin(totalYaw) * dist;
    const targetCamZ = player.z - Math.cos(totalYaw) * dist;
    const targetCamY = (player.inCar ? 3.2 : 2.4) + Math.sin(camPitch) * dist;

    camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), 0.16);
    camera.lookAt(player.x, player.inCar ? 1.5 : 1.6, player.z);

    sunLight.position.set(player.x + 80, 160, player.z + 60);
    sunLight.target.position.set(player.x, 0, player.z);
    sunLight.target.updateMatrixWorld();

    document.getElementById('ui-mode').textContent = player.inCar ? 'В автомобиле' : 'Пешком';
    document.getElementById('ui-speed').textContent = player.inCar ? Math.abs(Math.round(player.inCar.speed * 135)) : 0;
    document.getElementById('ui-money').textContent = `$${money.toLocaleString('en-US')}`;
    let wHtml = '';
    for (let i = 1; i <= 5; i++) wHtml += i <= wanted ? '★' : '<span class="off">★</span>';
    document.getElementById('wanted').innerHTML = wHtml;

    mCtx.fillStyle = '#090d16';
    mCtx.fillRect(0, 0, 170, 170);
    const s = 0.28;
    mCtx.fillStyle = '#334155';
    for (const b of colliders) {
        const mx = 85 + (b.minX - player.x) * s;
        const mz = 85 + (b.minZ - player.z) * s;
        if (mx > -30 && mx < 200 && mz > -30 && mz < 200) {
            mCtx.fillRect(mx, mz, (b.maxX - b.minX) * s, (b.maxZ - b.minZ) * s);
        }
    }
    const mmx = Math.max(12, Math.min(158, 85 + (mission.x - player.x) * s));
    const mmz = Math.max(12, Math.min(158, 85 + (mission.z - player.z) * s));
    mCtx.fillStyle = '#facc15';
    mCtx.beginPath();
    mCtx.arc(mmx, mmz, 5, 0, Math.PI * 2);
    mCtx.fill();

    mCtx.fillStyle = '#38bdf8';
    mCtx.beginPath();
    mCtx.arc(85, 85, 4, 0, Math.PI * 2);
    mCtx.fill();
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

let frames = 0, lastFps = performance.now();
function animate(now) {
    requestAnimationFrame(animate);
    update();
    renderer.render(scene, camera);
    frames++;
    if (now - lastFps >= 1000) {
        document.getElementById('ui-fps').textContent = frames;
        frames = 0;
        lastFps = now;
    }
}
animate(performance.now());
