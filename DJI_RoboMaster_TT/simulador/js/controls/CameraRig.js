// ============================================================================
// Sistema de 4 Câmaras + Mini-Janela FPV (Picture-in-Picture via WebGL Scissor)
// ============================================================================

import * as THREE from '../../vendor/three.module.js';
import { SPECS } from '../config.js';

export const CAMERA_MODES = [
  { id: 'follow', label: '3.ª Pessoa' },
  { id: 'pilot', label: 'Piloto Fixo' },
  { id: 'fpv', label: 'FPV (82,6°)' },
  { id: 'top', label: 'Vista Topo' },
];

export class CameraRig {
  constructor(canvas, droneModel) {
    this.canvas = canvas;
    this.droneModel = droneModel;
    this.mode = 'follow';
    this.pipEnabled = true;

    this.mainCamera = new THREE.PerspectiveCamera(56, 16 / 9, 0.04, 30);
    this.fpvCamera = new THREE.PerspectiveCamera(SPECS.CAMERA_FOV, 16 / 9, 0.02, 20);

    // Controlo de órbita suave por arrasto do rato na câmara 3.ª Pessoa
    this.orbitYawOffset = 0;
    this.orbitPitchOffset = 0.36;
    this.orbitDistance = 1.65;

    this._smoothPos = new THREE.Vector3(0, 1.1, 1.8);
    this._smoothLook = new THREE.Vector3(0, 0.4, 0);
    this._tmpPos = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();

    this._bindMouseOrbit();
  }

  _bindMouseOrbit() {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.mode !== 'follow') return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      this.orbitYawOffset -= dx * 0.007;
      this.orbitPitchOffset = Math.max(0.08, Math.min(1.15, this.orbitPitchOffset + dy * 0.006));
    });

    window.addEventListener('pointerup', () => {
      dragging = false;
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'follow') return;
        e.preventDefault();
        this.orbitDistance = Math.max(0.75, Math.min(3.1, this.orbitDistance + e.deltaY * 0.0014));
      },
      { passive: false }
    );
  }

  setMode(modeId) {
    if (!CAMERA_MODES.some((m) => m.id === modeId)) return;
    this.mode = modeId;
    if (modeId === 'follow') {
      this.orbitYawOffset = 0;
      this.orbitPitchOffset = 0.36;
    }
  }

  cycleMode() {
    const idx = CAMERA_MODES.findIndex((m) => m.id === this.mode);
    const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
    this.setMode(next.id);
    return next.id;
  }

  update(dt, state) {
    // 1. Atualizar câmara FPV montada na frente do drone
    this.droneModel.getFpvPose(this._tmpPos, this._tmpQuat);
    this.fpvCamera.position.copy(this._tmpPos);
    this.fpvCamera.quaternion.copy(this._tmpQuat);

    // 2. Atualizar câmara principal segundo o modo ativo
    const dp = state.position;
    const lerp = Math.min(1, dt * 7.5);

    if (this.mode === 'follow') {
      const totalYaw = state.yaw + this.orbitYawOffset;
      const horiz = Math.cos(this.orbitPitchOffset) * this.orbitDistance;
      const vert = Math.sin(this.orbitPitchOffset) * this.orbitDistance;

      const targetPos = new THREE.Vector3(
        dp.x + Math.sin(totalYaw) * horiz,
        Math.max(0.22, dp.y + vert),
        dp.z + Math.cos(totalYaw) * horiz
      );
      // Manter câmara dentro da sala (exceto parede traseira +Z translúcida)
      const lim = SPECS.ROOM_SIZE / 2 - 0.14;
      targetPos.x = Math.max(-lim, Math.min(lim, targetPos.x));
      targetPos.z = Math.max(-lim, Math.min(lim + 0.55, targetPos.z));
      targetPos.y = Math.min(SPECS.CEILING_HEIGHT - 0.15, targetPos.y);

      const targetLook = new THREE.Vector3(dp.x, dp.y + 0.08, dp.z);
      this._smoothPos.lerp(targetPos, lerp);
      this._smoothLook.lerp(targetLook, lerp);
      this.mainCamera.position.copy(this._smoothPos);
      this.mainCamera.lookAt(this._smoothLook);
    } else if (this.mode === 'pilot') {
      // Posição realista do aluno de pé atrás da linha de segurança
      const pilotPos = new THREE.Vector3(0, 1.55, 2.38);
      const look = new THREE.Vector3(dp.x * 0.78, Math.max(0.35, dp.y), dp.z * 0.78);
      this._smoothPos.lerp(pilotPos, lerp);
      this._smoothLook.lerp(look, lerp);
      this.mainCamera.position.copy(this._smoothPos);
      this.mainCamera.lookAt(this._smoothLook);
    } else if (this.mode === 'top') {
      const topPos = new THREE.Vector3(0, 2.52, 0.02);
      const topLook = new THREE.Vector3(0, 0, 0);
      this._smoothPos.lerp(topPos, lerp);
      this._smoothLook.lerp(topLook, lerp);
      this.mainCamera.position.copy(this._smoothPos);
      this.mainCamera.lookAt(this._smoothLook);
    } else if (this.mode === 'fpv') {
      this.mainCamera.position.copy(this.fpvCamera.position);
      this.mainCamera.quaternion.copy(this.fpvCamera.quaternion);
    }
  }

  render(renderer, scene, width, height) {
    // 1. Vista Principal
    const activeCam = this.mode === 'fpv' ? this.fpvCamera : this.mainCamera;
    activeCam.aspect = width / Math.max(1, height);
    activeCam.updateProjectionMatrix();

    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    renderer.render(scene, activeCam);

    // 2. Mini-janela FPV (Picture-in-Picture) no canto superior direito quando não estamos em FPV
    if (this.pipEnabled && this.mode !== 'fpv' && width >= 460 && height >= 300) {
      const pipW = Math.round(Math.min(220, Math.max(150, width * 0.25)));
      const pipH = Math.round(pipW * (9 / 16));
      const padX = 12;
      const padTop = 58; // Abaixo da barra HUD superior
      const x = width - pipW - padX;
      const y = height - pipH - padTop; // Coordenadas WebGL têm origem em baixo-esquerda

      this.fpvCamera.aspect = pipW / pipH;
      this.fpvCamera.updateProjectionMatrix();

      renderer.setScissorTest(true);
      renderer.setScissor(x, y, pipW, pipH);
      renderer.setViewport(x, y, pipW, pipH);
      renderer.clearDepth();
      renderer.render(scene, this.fpvCamera);
      renderer.setScissorTest(false);
    }
  }
}
