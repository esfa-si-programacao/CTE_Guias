// ============================================================================
// Mission Pads (IDs 1–4) — Tapetes de Missão Oficiais do RoboMaster TT
// ============================================================================

import * as THREE from '../../vendor/three.module.js';
import { SPECS } from '../config.js';

const PAD_COLORS = {
  1: { bg: '#1e3a5f', accent: '#38bdf8', label: 'm1' },
  2: { bg: '#14532d', accent: '#4ade80', label: 'm2' },
  3: { bg: '#4c1d95', accent: '#c084fc', label: 'm3' },
  4: { bg: '#7c2d12', accent: '#fb923c', label: 'm4' },
};

const SCENARIO_LAYOUTS = {
  free: [
    { id: 1, x: 0.0, z: 0.0 },
    { id: 2, x: 0.0, z: -0.95 },
  ],
  arches: [
    { id: 1, x: 0.0, z: 1.05 },
    { id: 2, x: 0.0, z: -1.15 },
  ],
  pads: [
    { id: 1, x: -0.75, z: 0.75 },
    { id: 2, x: -0.75, z: -0.75 },
    { id: 3, x: 0.75, z: -0.75 },
    { id: 4, x: 0.75, z: 0.75 },
  ],
  tof: [
    { id: 1, x: 0.0, z: 0.75 },
  ],
};

export class MissionPads {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.pads = []; // { id, x, z, mesh, ringMat }
    this.setScenario('free');
  }

  _createPadTexture(id) {
    const style = PAD_COLORS[id] || PAD_COLORS[1];
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = style.bg;
    ctx.fillRect(0, 0, 256, 256);

    // Moldura dupla
    ctx.strokeStyle = style.accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);

    // Padrão geométrico estilo planeta/alvo dos Mission Pads DJI
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 86, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(128, 26);
    ctx.lineTo(128, 60);
    ctx.moveTo(128, 196);
    ctx.lineTo(128, 230);
    ctx.moveTo(26, 128);
    ctx.lineTo(60, 128);
    ctx.moveTo(196, 128);
    ctx.lineTo(230, 128);
    ctx.stroke();

    // Seta de eixo +X do pad (aponta para frente -Z)
    ctx.fillStyle = style.accent;
    ctx.beginPath();
    ctx.moveTo(128, 20);
    ctx.lineTo(140, 42);
    ctx.lineTo(116, 42);
    ctx.closePath();
    ctx.fill();

    // Identificador legível (m1..m4)
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 78px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.label, 128, 134);

    // Pontos de código ótico nos cantos
    ctx.fillStyle = '#FFFFFF';
    for (const [cx, cy] of [[34, 34], [222, 34], [34, 222], [222, 222]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  setScenario(scenarioId) {
    // Limpar pads antigos
    while (this.group.children.length > 0) {
      const child = this.group.children.pop();
      child.geometry?.dispose?.();
      if (child.material?.map) child.material.map.dispose();
      child.material?.dispose?.();
    }
    this.pads = [];

    const layout = SCENARIO_LAYOUTS[scenarioId] || SCENARIO_LAYOUTS.free;
    for (const item of layout) {
      const mat = new THREE.MeshStandardMaterial({
        map: this._createPadTexture(item.id),
        roughness: 0.75,
        metalness: 0.05,
      });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(SPECS.PAD_SIZE, 0.005, SPECS.PAD_SIZE),
        mat
      );
      mesh.position.set(item.x, 0.003, item.z);
      mesh.receiveShadow = true;
      this.group.add(mesh);

      // Anel de destaque quando detetado pelo drone
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.32, 32), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(item.x, 0.007, item.z);
      this.group.add(ring);

      this.pads.push({ id: item.id, x: item.x, z: item.z, mesh, ringMat });
    }
  }

  getPadById(id) {
    return this.pads.find((p) => p.id === Number(id)) || null;
  }

  getStartPosition(scenarioId) {
    const layout = SCENARIO_LAYOUTS[scenarioId] || SCENARIO_LAYOUTS.free;
    const m1 = layout.find((p) => p.id === 1);
    return m1 ? { x: m1.x, z: m1.z } : { x: 0, z: 0 };
  }

  // Atualiza deteção ótica inferior de Mission Pads
  updateDetection(state) {
    let found = null;
    const h = state.altitudeCm / 100;

    for (const p of this.pads) {
      p.ringMat.opacity = 0;
    }

    if (!state.poweredOn) {
      state.detectedPadId = -1;
      return;
    }

    // Em voo com 'mon' ativo (0,30–1,25 m) ou pousado diretamente sobre um pad
    const canDetectOptical =
      state.missionPadEnabled &&
      !state.inAttiMode &&
      h >= SPECS.PAD_DETECT_MIN_H &&
      h <= SPECS.PAD_DETECT_MAX_H;

    const landedOnPad = !state.isAirborne && h < 0.08;

    if (canDetectOptical || landedOnPad) {
      let bestDist = Infinity;
      for (const p of this.pads) {
        const dx = state.position.x - p.x;
        const dz = state.position.z - p.z;
        const dist = Math.hypot(dx, dz);
        const radius = landedOnPad ? SPECS.PAD_SIZE * 0.45 : SPECS.PAD_DETECT_RADIUS;
        if (dist <= radius && dist < bestDist) {
          bestDist = dist;
          found = { pad: p, dx, dz };
        }
      }
    }

    if (found) {
      state.detectedPadId = found.pad.id;
      state.detectedPadOffset = {
        x: Math.round(-found.dz * 100), // Eixo X do Mission Pad aponta para -Z
        y: Math.round(-found.dx * 100),
        z: Math.round(state.altitudeCm),
      };
      if (state.missionPadEnabled) {
        found.pad.ringMat.opacity = 0.85;
      }
    } else {
      state.detectedPadId = -1;
      state.detectedPadOffset = { x: 0, y: 0, z: 0 };
    }
  }
}
