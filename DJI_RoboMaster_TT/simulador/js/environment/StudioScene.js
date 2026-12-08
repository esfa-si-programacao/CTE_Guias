// ============================================================================
// Cenário 3D — Estúdio 4C (CTE Informático) · Sala Interior 4,2 × 4,2 m
// Zona segura delimitada 3,0 × 3,0 m, iluminação regulável e 3 tipos de piso.
// ============================================================================

import * as THREE from '../../vendor/three.module.js';
import { SPECS } from '../config.js';

export class StudioScene {
  constructor(scene) {
    this.scene = scene;
    this.wallMeshes = []; // Usados para raycast do sensor ToF
    this.floorTextures = {};

    this._buildTextures();
    this._buildLights();
    this._buildRoom();
    this._buildStudioDecor();
    this.setLightLevel(85);
    this.setFloorType('cte');
  }

  _buildTextures() {
    this.floorTextures.cte = this._createCteFloorTexture();
    this.floorTextures.grid = this._createGridFloorTexture();
    this.floorTextures.dark = this._createDarkFloorTexture();
  }

  _createCteFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#dde6e4';
    ctx.fillRect(0, 0, 512, 512);

    // Mosaico subtil com textura de alto contraste para sensores óticos VPS
    const tile = 128;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        ctx.fillStyle = (x / tile + y / tile) % 2 === 0 ? '#e3ecea' : '#d6e2df';
        ctx.fillRect(x, y, tile, tile);
        ctx.strokeStyle = '#c2d3cf';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
      }
    }

    // Textura granulada fina
    ctx.fillStyle = 'rgba(16, 50, 43, 0.08)';
    for (let i = 0; i < 650; i++) {
      const rx = (i * 73) % 512;
      const ry = (i * 139) % 512;
      ctx.fillRect(rx, ry, 2, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createGridFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#f3f8f7';
    ctx.fillRect(0, 0, 1024, 1024);

    // Sala 4,2 m → cada quadrado de 50 cm ≈ 121.9 px
    const pxPerM = 1024 / SPECS.ROOM_SIZE;
    const step = 0.5 * pxPerM;
    const mid = 512;

    ctx.strokeStyle = '#bfd4cf';
    ctx.lineWidth = 2;
    for (let d = -2; d <= 2; d += 0.5) {
      const pos = mid + d * pxPerM;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, 1024);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(1024, pos);
      ctx.stroke();
    }

    // Eixos centrais destacados
    ctx.strokeStyle = '#12876F';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mid, 0);
    ctx.lineTo(mid, 1024);
    ctx.moveTo(0, mid);
    ctx.lineTo(1024, mid);
    ctx.stroke();

    // Legendas métricas
    ctx.fillStyle = '#0D6B58';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('50 cm / quadrado', 32, 42);
    ctx.fillText('FRENTE (-Z)', mid - 55, 42);
    ctx.fillText('CENTRO (0, 0)', mid + 10, mid - 10);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createDarkFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createWallSignTexture() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#10322B';
    ctx.fillRect(0, 0, 768, 256);
    ctx.strokeStyle = '#12876F';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 758, 246);

    ctx.fillStyle = '#CCCC65';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('CTE INFORMÁTICO · ESTÚDIO 4C', 36, 56);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillText('ZONA DE VOO ROBOMASTER TT', 36, 118);

    ctx.fillStyle = '#D0E7E2';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('✓ 4 Protetores obrigatórios   ✓ 3 × 3 m livres   ✓ Interiores apenas', 36, 178);
    ctx.fillText('✓ Desligar entre testes   ✓ try / finally: tello.land()', 36, 218);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildLights() {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x94a3b8, 0.65);
    this.scene.add(this.hemiLight);

    this.mainDirLight = new THREE.DirectionalLight(0xffffff, 0.95);
    this.mainDirLight.position.set(1.4, 2.55, 1.2);
    this.mainDirLight.castShadow = true;
    this.mainDirLight.shadow.mapSize.set(1024, 1024);
    this.mainDirLight.shadow.camera.near = 0.2;
    this.mainDirLight.shadow.camera.far = 7.5;
    const d = 2.6;
    this.mainDirLight.shadow.camera.left = -d;
    this.mainDirLight.shadow.camera.right = d;
    this.mainDirLight.shadow.camera.top = d;
    this.mainDirLight.shadow.camera.bottom = -d;
    this.mainDirLight.shadow.bias = -0.001;
    this.scene.add(this.mainDirLight);
  }

  _buildRoom() {
    const size = SPECS.ROOM_SIZE;
    const half = size / 2;
    const h = SPECS.CEILING_HEIGHT;

    // Piso
    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTextures.cte,
      roughness: 0.78,
      metalness: 0.04,
    });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), this.floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    // Delimitação visual da zona segura 3,0 × 3,0 m (fita verde-petróleo CTE)
    const safeHalf = SPECS.SAFE_ZONE / 2;
    const tapeMat = new THREE.MeshBasicMaterial({ color: 0x12876f });
    const tapeThick = 0.035;
    const borders = [
      { w: SPECS.SAFE_ZONE + tapeThick, d: tapeThick, x: 0, z: -safeHalf },
      { w: SPECS.SAFE_ZONE + tapeThick, d: tapeThick, x: 0, z: safeHalf },
      { w: tapeThick, d: SPECS.SAFE_ZONE, x: -safeHalf, z: 0 },
      { w: tapeThick, d: SPECS.SAFE_ZONE, x: safeHalf, z: 0 },
    ];
    for (const b of borders) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.d), tapeMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(b.x, 0.002, b.z);
      this.scene.add(strip);
    }

    // Ponto de descolagem central "H" subtil
    const homeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.165, 32),
      new THREE.MeshBasicMaterial({ color: 0x0f7560, transparent: true, opacity: 0.45 })
    );
    homeRing.rotation.x = -Math.PI / 2;
    homeRing.position.y = 0.0025;
    this.scene.add(homeRing);

    // Paredes (Front -Z, Back +Z, Left -X, Right +X)
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xeaf1ef,
      roughness: 0.9,
      metalness: 0.02,
    });
    const backWallMat = new THREE.MeshStandardMaterial({
      color: 0xe3ecea,
      roughness: 0.9,
      transparent: true,
      opacity: 0.25, // Parede traseira semitransparente para a câmara Piloto ver de fora
    });

    const wallSpecs = [
      { x: 0, z: -half, ry: 0, mat: wallMat },
      { x: 0, z: half, ry: Math.PI, mat: backWallMat },
      { x: -half, z: 0, ry: Math.PI / 2, mat: wallMat },
      { x: half, z: 0, ry: -Math.PI / 2, mat: wallMat },
    ];

    for (const w of wallSpecs) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, h), w.mat);
      mesh.position.set(w.x, h / 2, w.z);
      mesh.rotation.y = w.ry;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.wallMeshes.push(mesh);
    }

    // Rodapé verde escuro institucional
    const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x164a3f, roughness: 0.7 });
    const baseSpecs = [
      { w: size, d: 0.02, x: 0, z: -half + 0.01 },
      { w: 0.02, d: size, x: -half + 0.01, z: 0 },
      { w: 0.02, d: size, x: half - 0.01, z: 0 },
    ];
    for (const bs of baseSpecs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bs.w, 0.10, bs.d), baseboardMat);
      m.position.set(bs.x, 0.05, bs.z);
      this.scene.add(m);
    }

    // Teto com 2 painéis LED luminosos
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ color: 0xf4f8f7, roughness: 0.95 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = h;
    this.scene.add(ceiling);

    this.ceilingPanelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 1.0,
    });
    for (const lx of [-0.9, 0.9]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 1.8), this.ceilingPanelMat);
      panel.rotation.x = Math.PI / 2;
      panel.position.set(lx, h - 0.008, 0);
      this.scene.add(panel);
    }
  }

  _buildStudioDecor() {
    const half = SPECS.ROOM_SIZE / 2;

    // Painel informativo do CTE na parede frontal (-Z)
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.7),
      new THREE.MeshStandardMaterial({
        map: this._createWallSignTexture(),
        roughness: 0.45,
      })
    );
    sign.position.set(0, 1.18, -half + 0.015);
    this.scene.add(sign);

    // Painéis acústicos decorativos nas paredes laterais
    const acousticMat = new THREE.MeshStandardMaterial({ color: 0xc4e1db, roughness: 0.92 });
    for (const side of [-1, 1]) {
      for (const zPos of [-1.0, 0, 1.0]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.95, 0.55), acousticMat);
        p.position.set(side * (half - 0.02), 1.45, zPos);
        this.scene.add(p);
      }
    }

    // Régua de altura visual na parede esquerda (50 cm, 100 cm, 150 cm, 200 cm)
    const tickMat = new THREE.MeshBasicMaterial({ color: 0x10322b });
    for (const alt of [0.5, 1.0, 1.5, 2.0]) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.012, 0.25), tickMat);
      tick.position.set(-half + 0.02, alt, -1.55);
      this.scene.add(tick);
    }
  }

  setLightLevel(percent) {
    const p = Math.max(0, Math.min(100, Number(percent)));
    const f = 0.08 + (p / 100) * 0.92;
    this.ambientLight.intensity = 0.14 + f * 0.62;
    this.hemiLight.intensity = 0.10 + f * 0.58;
    this.mainDirLight.intensity = 0.08 + f * 0.92;
    this.ceilingPanelMat.emissiveIntensity = (p / 100) * 1.15;

    // Escurece ligeiramente o fundo em pouca luz
    const bgHex = p < 30 ? 0x11191d : 0xdbe6e3;
    this.scene.background = new THREE.Color(bgHex);
  }

  setFloorType(type) {
    const tex = this.floorTextures[type] || this.floorTextures.cte;
    this.floorMat.map = tex;
    this.floorMat.roughness = type === 'dark' ? 0.18 : 0.78;
    this.floorMat.metalness = type === 'dark' ? 0.35 : 0.04;
    this.floorMat.needsUpdate = true;
  }
}
