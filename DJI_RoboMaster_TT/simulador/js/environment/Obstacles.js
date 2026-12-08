// ============================================================================
// Obstáculos, Arcos de Voo, Balizadores de Missão e Raycast ToF
// ============================================================================

import * as THREE from '../../vendor/three.module.js';
import { SPECS } from '../config.js';

export class Obstacles {
  constructor(scene, studioScene) {
    this.scene = scene;
    this.studioScene = studioScene;
    this.group = new THREE.Group();
    this.missionGroup = new THREE.Group();
    this.scene.add(this.group);
    this.scene.add(this.missionGroup);

    this.colliders = [];    // { minX, maxX, minY, maxY, minZ, maxZ }
    this.tofTargets = [];   // Meshes detetáveis pelo sensor ToF
    this.arches = [];       // { id, x, y, z, radius, passed, ringMat }
    this.waypoints = [];    // { id, x, y, z, radius, visited, mesh }
    this.raycaster = new THREE.Raycaster();

    this.setScenario('free');
  }

  _clearGroup(grp) {
    while (grp.children.length > 0) {
      const obj = grp.children.pop();
      obj.traverse((child) => {
        child.geometry?.dispose?.();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material?.dispose?.();
        }
      });
    }
  }

  setScenario(scenarioId) {
    this._clearGroup(this.group);
    this.colliders = [];
    this.tofTargets = [];
    this.arches = [];

    if (scenarioId === 'arches') {
      this._buildArchCourse();
    } else if (scenarioId === 'tof') {
      this._buildTofCourse();
    }
  }

  _buildArchCourse() {
    const configs = [
      { id: 'arch1', x: 0.0, y: 0.78, z: 0.35, radius: 0.42, label: 'Arco 1' },
      { id: 'arch2', x: 0.45, y: 1.32, z: -0.25, radius: 0.42, label: 'Arco 2' },
      { id: 'arch3', x: -0.25, y: 0.96, z: -0.82, radius: 0.42, label: 'Arco 3' },
    ];

    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });

    for (const cfg of configs) {
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xe8711c,
        emissive: 0xe8711c,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.radius, 0.032, 12, 32),
        ringMat
      );
      ring.position.set(cfg.x, cfg.y, cfg.z);
      ring.castShadow = true;
      this.group.add(ring);
      this.tofTargets.push(ring);

      // Suporte vertical fino de um lado para ancorar o arco ao chão
      const postH = Math.max(0.1, cfg.y - cfg.radius);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.025, postH, 10),
        postMat
      );
      post.position.set(cfg.x, postH / 2, cfg.z);
      this.group.add(post);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.12, 0.025, 16),
        postMat
      );
      base.position.set(cfg.x, 0.0125, cfg.z);
      this.group.add(base);

      this.arches.push({ ...cfg, passed: false, ringMat });
    }
  }

  _buildTofCourse() {
    // Parede obstáculo frontal com faixas de aviso a 1,15 m à frente do ponto inicial (z = 0.75 -> parede em z = -0.45)
    const tex = this._createHazardWallTexture();
    const wallMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.55,
    });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.55, 0.10), wallMat);
    wall.position.set(0, 0.775, -0.45);
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.group.add(wall);
    this.tofTargets.push(wall);
    this.colliders.push({
      minX: -0.725,
      maxX: 0.725,
      minY: 0,
      maxY: 1.55,
      minZ: -0.50,
      maxZ: -0.40,
    });

    // Dois pilares laterais para dar contexto espacial
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x164a3f, roughness: 0.65 });
    for (const px of [-1.1, 1.1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.4, 0.24), pillarMat);
      p.position.set(px, 0.7, 0.05);
      p.castShadow = true;
      this.group.add(p);
      this.tofTargets.push(p);
      this.colliders.push({
        minX: px - 0.12,
        maxX: px + 0.12,
        minY: 0,
        maxY: 1.4,
        minZ: 0.05 - 0.12,
        maxZ: 0.05 + 0.12,
      });
    }
  }

  _createHazardWallTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 512);

    // Faixa superior amarela/preta de segurança
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#111827';
    for (let x = -64; x < 560; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 0);
      ctx.lineTo(x + 8, 64);
      ctx.lineTo(x - 24, 64);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ALVO SENSOR ToF', 256, 220);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('Parar antes de 50 cm', 256, 285);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 130, 416, 210);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Balizadores luminosos para a Missão 3 (Perímetro Quadrado)
  setMissionWaypoints(points) {
    this._clearGroup(this.missionGroup);
    this.waypoints = [];
    if (!points || !points.length) return;

    for (const pt of points) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.75,
      });
      const sphere = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat);
      sphere.position.set(pt.x, pt.y, pt.z);
      this.missionGroup.add(sphere);

      // Linha vertical até ao chão para referência espacial
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, pt.y, 6),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.35 })
      );
      stem.position.set(pt.x, pt.y / 2, pt.z);
      this.missionGroup.add(stem);

      this.waypoints.push({ ...pt, radius: 0.32, visited: false, mesh: sphere, mat });
    }
  }

  resetTriggers() {
    for (const a of this.arches) {
      a.passed = false;
      a.ringMat.color.set(0xe8711c);
      a.ringMat.emissive.set(0xe8711c);
    }
    for (const w of this.waypoints) {
      w.visited = false;
      w.mat.color.set(0x0ea5e9);
      w.mat.emissive.set(0x0ea5e9);
    }
  }

  update(dt, timeSec, dronePos) {
    // Animação subtil dos balizadores e verificação de passagem
    for (const w of this.waypoints) {
      w.mesh.rotation.y += dt * 1.8;
      w.mesh.position.y = w.y + Math.sin(timeSec * 3.0) * 0.03;
      if (!w.visited) {
        const d = Math.hypot(dronePos.x - w.x, dronePos.y - w.y, dronePos.z - w.z);
        if (d <= w.radius) {
          w.visited = true;
          w.mat.color.set(0x22c55e);
          w.mat.emissive.set(0x22c55e);
        }
      }
    }

    // Verificação de passagem pelos arcos
    for (const a of this.arches) {
      if (!a.passed) {
        const radial = Math.hypot(dronePos.x - a.x, dronePos.y - a.y);
        const depth = Math.abs(dronePos.z - a.z);
        if (radial < a.radius * 0.88 && depth < 0.18) {
          a.passed = true;
          a.ringMat.color.set(0x22c55e);
          a.ringMat.emissive.set(0x22c55e);
        }
      }
    }
  }

  // Medição real do sensor infravermelho ToF (devolve { mm, outOfRange })
  measureToF(origin, dir) {
    this.raycaster.set(origin, dir);
    this.raycaster.near = SPECS.TOF_MIN_RANGE_M;
    this.raycaster.far = SPECS.TOF_MAX_RANGE_M;

    const targets = [...this.tofTargets, ...this.studioScene.wallMeshes];
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const mm = Math.max(40, Math.round(hits[0].distance * 1000));
      return { mm, outOfRange: false };
    }
    return { mm: 1200, outOfRange: true };
  }
}
