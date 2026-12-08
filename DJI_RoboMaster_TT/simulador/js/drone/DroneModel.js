// ============================================================================
// Modelo 3D Procedural Fiel — DJI RoboMaster TT (Tello Talent)
// Inclui corpo, 4 protetores removíveis, 4 hélices A/B animadas, módulo ESP32,
// matriz LED 8×8 funcional, LED RGB, LED frontal de diagnóstico, câmara e ToF.
// ============================================================================

import * as THREE from '../../vendor/three.module.js';
import { SPECS } from '../config.js';

export class DroneModel {
  constructor(ledMatrix) {
    this.ledMatrix = ledMatrix;
    this.root = new THREE.Group();        // Posição e yaw no mundo
    this.bodyPivot = new THREE.Group();   // Inclinação (pitch/roll) e flips
    this.modelGroup = new THREE.Group();  // Escala visual (1x / 1.6x / 2.2x)

    this.root.add(this.bodyPivot);
    this.bodyPivot.add(this.modelGroup);

    this.propellers = [];
    this.blurDiscs = [];
    this.guardsGroup = new THREE.Group();
    this.esp32Group = new THREE.Group();

    this._buildMaterials();
    this._buildChassis();
    this._buildArmsAndMotors();
    this._buildGuards();
    this._buildEsp32Module();
    this._buildGroundMarker();
    this._buildTrail();

    this.setScale(SPECS.DEFAULT_SCALE);
  }

  _buildMaterials() {
    this.darkMat = new THREE.MeshStandardMaterial({
      color: 0x1c2128,
      roughness: 0.48,
      metalness: 0.25,
    });
    this.bodyShellMat = new THREE.MeshStandardMaterial({
      color: 0xd93829, // Vermelho-laranja assinatura RoboMaster TT
      roughness: 0.32,
      metalness: 0.15,
    });
    this.accentGreyMat = new THREE.MeshStandardMaterial({
      color: 0x3b4452,
      roughness: 0.55,
      metalness: 0.2,
    });
    this.guardMat = new THREE.MeshStandardMaterial({
      color: 0x222831,
      roughness: 0.6,
      metalness: 0.1,
    });
    this.propAMat = new THREE.MeshStandardMaterial({
      color: 0x15181e,
      roughness: 0.35,
      metalness: 0.3,
    });
    this.propBMat = new THREE.MeshStandardMaterial({
      color: 0x262c36,
      roughness: 0.35,
      metalness: 0.3,
    });
    this.frontLedMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    this.rgbLedMat = new THREE.MeshStandardMaterial({
      color: 0x12876f,
      emissive: 0x12876f,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });

    this.matrixTexture = new THREE.CanvasTexture(this.ledMatrix.canvas);
    this.matrixTexture.colorSpace = THREE.SRGBColorSpace;
    this.matrixTexture.magFilter = THREE.LinearFilter;
    this.matrixMat = new THREE.MeshStandardMaterial({
      map: this.matrixTexture,
      emissiveMap: this.matrixTexture,
      emissive: 0xffffff,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.1,
    });
  }

  _buildChassis() {
    // Corpo principal (escala real em metros: ~0.098 × 0.0925 × 0.041)
    const coreGeo = new THREE.BoxGeometry(0.056, 0.022, 0.068);
    const core = new THREE.Mesh(coreGeo, this.darkMat);
    core.castShadow = true;
    core.receiveShadow = true;
    this.modelGroup.add(core);

    // Carcaça superior vermelha RoboMaster TT
    const shellGeo = new THREE.BoxGeometry(0.052, 0.008, 0.062);
    const shell = new THREE.Mesh(shellGeo, this.bodyShellMat);
    shell.position.y = 0.013;
    shell.castShadow = true;
    this.modelGroup.add(shell);

    // Módulo da câmara frontal (-Z é a frente do drone)
    const camHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.014, 0.010),
      this.accentGreyMat
    );
    camHousing.position.set(0, 0.001, -0.036);
    this.modelGroup.add(camHousing);

    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0052, 0.0052, 0.004, 16),
      new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.08, metalness: 0.85 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.001, -0.041);
    this.modelGroup.add(lens);

    // Anel metálico da lente
    const lensRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.0055, 0.001, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.8, roughness: 0.25 })
    );
    lensRing.position.set(0, 0.001, -0.0415);
    this.modelGroup.add(lensRing);

    // LED Frontal de Diagnóstico (logo abaixo da câmara, bem visível)
    const frontLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.0038, 12, 12),
      this.frontLedMat
    );
    frontLed.position.set(0, -0.007, -0.039);
    this.modelGroup.add(frontLed);

    // Sensores óticos inferiores (VPS + IR)
    const vpsPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.030, 0.004, 0.030),
      this.accentGreyMat
    );
    vpsPlate.position.y = -0.012;
    this.modelGroup.add(vpsPlate);

    for (const dx of [-0.007, 0.007]) {
      const eye = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 12),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1, metalness: 0.9 })
      );
      eye.position.set(dx, -0.014, 0);
      this.modelGroup.add(eye);
    }

    // Seta subtil de direção na frente para referência visual
    const noseBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.002, 0.004),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.4 })
    );
    noseBar.position.set(0, 0.0175, -0.029);
    this.modelGroup.add(noseBar);
  }

  _buildArmsAndMotors() {
    // 4 braços diagonais: FL (A), FR (B), BL (B), BR (A)
    const armConfigs = [
      { x: -0.044, z: -0.042, type: 'A', spin: 1 },
      { x: 0.044, z: -0.042, type: 'B', spin: -1 },
      { x: -0.044, z: 0.042, type: 'B', spin: -1 },
      { x: 0.044, z: 0.042, type: 'A', spin: 1 },
    ];

    for (const cfg of armConfigs) {
      // Braço ligando o centro ao motor
      const len = Math.hypot(cfg.x, cfg.z);
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.009, 0.008, len),
        this.darkMat
      );
      arm.position.set(cfg.x * 0.5, 0.001, cfg.z * 0.5);
      arm.rotation.y = Math.atan2(cfg.x, cfg.z);
      arm.castShadow = true;
      this.modelGroup.add(arm);

      // Copo do motor + pé de aterragem
      const motor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0075, 0.0065, 0.020, 14),
        this.accentGreyMat
      );
      motor.position.set(cfg.x, 0.001, cfg.z);
      motor.castShadow = true;
      this.modelGroup.add(motor);

      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045, 0.0035, 0.012, 10),
        this.darkMat
      );
      foot.position.set(cfg.x, -0.014, cfg.z);
      this.modelGroup.add(foot);

      // Conjunto da hélice
      const propGroup = new THREE.Group();
      propGroup.position.set(cfg.x, 0.013, cfg.z);

      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.068, 0.0018, 0.0075),
        cfg.type === 'A' ? this.propAMat : this.propBMat
      );
      propGroup.add(blade);

      // Marca visual A (branca) vs B (sem marca / cinza) no cubo para diagnóstico
      const hubMat = new THREE.MeshStandardMaterial({
        color: cfg.type === 'A' ? 0xf8fafc : 0x64748b,
        roughness: 0.4,
      });
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.004, 12), hubMat);
      propGroup.add(hub);

      // Disco translúcido de motion-blur quando em voo
      const blurMat = new THREE.MeshBasicMaterial({
        color: cfg.z < 0 ? 0x38bdf8 : 0xcbd5e1,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(0.035, 24), blurMat);
      blurDisc.rotation.x = -Math.PI / 2;
      blurDisc.position.y = 0.001;
      propGroup.add(blurDisc);

      this.propellers.push({ group: propGroup, spin: cfg.spin, type: cfg.type });
      this.blurDiscs.push(blurMat);
      this.modelGroup.add(propGroup);
    }
  }

  _buildGuards() {
    const corners = [
      { x: -0.044, z: -0.042 },
      { x: 0.044, z: -0.042 },
      { x: -0.044, z: 0.042 },
      { x: 0.044, z: 0.042 },
    ];

    for (const c of corners) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.039, 0.0026, 8, 28),
        this.guardMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(c.x, 0.011, c.z);
      ring.castShadow = true;
      this.guardsGroup.add(ring);

      // Suporte radial ligando o anel ao motor
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(0.003, 0.004, 0.039),
        this.guardMat
      );
      strut.position.set(c.x, 0.009, c.z + (c.z < 0 ? -0.0195 : 0.0195));
      this.guardsGroup.add(strut);
    }

    this.modelGroup.add(this.guardsGroup);
  }

  _buildEsp32Module() {
    // Base do módulo open-source ESP32 encaixado no topo do RoboMaster TT
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.046, 0.011, 0.048),
      this.darkMat
    );
    base.position.set(0, 0.022, 0.002);
    base.castShadow = true;
    this.esp32Group.add(base);

    // Barra difusora do LED RGB (à frente do módulo ESP32)
    const rgbBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.005, 0.006),
      this.rgbLedMat
    );
    rgbBar.position.set(0, 0.025, -0.022);
    this.esp32Group.add(rgbBar);

    // Painel Matriz LED 8×8 voltado para cima (visível em 3.ª pessoa e topo!)
    const matrixTop = new THREE.Mesh(
      new THREE.PlaneGeometry(0.038, 0.038),
      this.matrixMat
    );
    matrixTop.rotation.x = -Math.PI / 2;
    matrixTop.position.set(0, 0.0282, 0.003);
    this.esp32Group.add(matrixTop);

    // Mini painel inclinado à frente para a matriz ser também legível de frente/lado
    const matrixAngled = new THREE.Mesh(
      new THREE.PlaneGeometry(0.028, 0.016),
      this.matrixMat
    );
    matrixAngled.position.set(0, 0.0295, -0.0185);
    matrixAngled.rotation.x = -0.55;
    this.esp32Group.add(matrixAngled);

    // Janela do sensor infravermelho ToF (frente do módulo)
    const tofHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.007, 0.007),
      this.accentGreyMat
    );
    tofHousing.position.set(0, 0.021, -0.025);
    this.esp32Group.add(tofHousing);

    // Raio laser visual do sensor ToF (escalado em tempo real em unidades do mundo)
    const beamGeo = new THREE.CylinderGeometry(0.0022, 0.0055, 1, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, -0.5);
    this.tofBeamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.tofBeam = new THREE.Mesh(beamGeo, this.tofBeamMat);
    this.tofBeam.position.set(0, 0.021, -0.028);
    // Adicionar ao bodyPivot (escala 1:1 no mundo) para comprimento exato em metros!
    this.bodyPivot.add(this.tofBeam);

    // Ponto de impacto do raio ToF
    this.tofDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    this.tofDot.visible = false;
    this.bodyPivot.add(this.tofDot);

    this.modelGroup.add(this.esp32Group);
  }

  _buildGroundMarker() {
    // Indicador de projeção vertical no chão (dá excelente noção de profundidade)
    this.groundMarker = new THREE.Group();

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.09, 0.115, 32),
      new THREE.MeshBasicMaterial({
        color: 0x12876f,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    this.groundMarker.add(ring);

    const arrowGeo = new THREE.ConeGeometry(0.032, 0.07, 3);
    arrowGeo.rotateX(-Math.PI / 2);
    const arrow = new THREE.Mesh(
      arrowGeo,
      new THREE.MeshBasicMaterial({ color: 0x12876f, transparent: true, opacity: 0.7 })
    );
    arrow.position.set(0, 0.002, -0.14);
    this.groundMarker.add(arrow);

    this.groundMarker.position.y = 0.005;
  }

  _buildTrail() {
    this.maxTrailPoints = 900;
    this.trailPositions = new Float32Array(this.maxTrailPoints * 3);
    this.trailCount = 0;
    this.lastTrailPos = new THREE.Vector3(0, -10, 0);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    geo.setDrawRange(0, 0);

    this.trailLine = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({
        color: 0x12876f,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.trailLine.frustumCulled = false;
  }

  clearTrail() {
    this.trailCount = 0;
    this.lastTrailPos.set(0, -10, 0);
    this.trailLine.geometry.setDrawRange(0, 0);
  }

  setScale(factor) {
    const s = Math.max(0.8, Math.min(2.5, Number(factor) || SPECS.DEFAULT_SCALE));
    this.modelGroup.scale.setScalar(s);
    this.tofBeam.position.set(0, 0.021 * s, -0.028 * s);
  }

  // Ponto de montagem da câmara FPV no mundo (à frente da lente, livre dos protetores)
  getFpvPose(outPos, outQuat) {
    const s = this.modelGroup.scale.x;
    outPos.set(0, 0.002 * s, -0.086 * s);
    this.bodyPivot.localToWorld(outPos);
    this.bodyPivot.getWorldQuaternion(outQuat);
  }

  // Origem e direção do sensor ToF no mundo
  getTofRay(outOrigin, outDir) {
    const s = this.modelGroup.scale.x;
    outOrigin.set(0, 0.021 * s, -0.028 * s);
    this.bodyPivot.localToWorld(outOrigin);
    outDir.set(0, 0, -1).applyQuaternion(this.bodyPivot.getWorldQuaternion(new THREE.Quaternion())).normalize();
  }

  update(dt, timeSec, state) {
    // Posição e orientação
    this.root.position.set(state.position.x, state.position.y, state.position.z);
    this.root.rotation.y = state.yaw;

    // Inclinação normal + animação de flip
    let pitch = state.pitch;
    let roll = state.roll;
    if (state.flightState === 'FLIPPING' && state.flipAxis) {
      const angle = state.flipProgress * Math.PI * 2;
      if (state.flipAxis === 'f') pitch -= angle;
      else if (state.flipAxis === 'b') pitch += angle;
      else if (state.flipAxis === 'l') roll += angle;
      else if (state.flipAxis === 'r') roll -= angle;
    } else if (state.flightState === 'CRASHED') {
      roll = 0.55;
      pitch = 0.25;
    }
    this.bodyPivot.rotation.set(pitch, 0, roll, 'YXZ');

    // Protetores e módulo ESP32
    this.guardsGroup.visible = state.guardsMounted;
    this.esp32Group.visible = true;

    // Animação das 4 hélices
    const spinSpeed = state.propRpm * 52;
    for (let i = 0; i < this.propellers.length; i++) {
      const p = this.propellers[i];
      p.group.rotation.y += dt * spinSpeed * p.spin;
      this.blurDiscs[i].opacity = state.propRpm > 0.35 ? Math.min(0.28, (state.propRpm - 0.3) * 0.42) : 0;
    }

    // LED Frontal de Diagnóstico com padrões reais de piscar
    const ledInfo = state.getFrontLedStatus();
    let ledOn = false;
    if (ledInfo.pattern === 'solid') {
      ledOn = true;
    } else if (ledInfo.pattern === 'slow_blink') {
      ledOn = Math.sin(timeSec * 4.5) > 0;
    } else if (ledInfo.pattern === 'fast_blink') {
      ledOn = Math.sin(timeSec * 16.0) > 0;
    } else if (ledInfo.pattern === 'double_blink') {
      const phase = timeSec % 2.0;
      ledOn = (phase > 0.05 && phase < 0.22) || (phase > 0.36 && phase < 0.53);
    }

    if (ledOn) {
      this.frontLedMat.color.set(ledInfo.color);
      this.frontLedMat.emissive.set(ledInfo.color);
      this.frontLedMat.emissiveIntensity = 2.6;
    } else {
      this.frontLedMat.color.set('#1f2937');
      this.frontLedMat.emissive.set('#000000');
      this.frontLedMat.emissiveIntensity = 0;
    }

    // Módulo ESP32 — LED RGB e Matriz 8×8
    const espActive = state.poweredOn && state.esp32Connected;
    this.ledMatrix.setPowered(espActive);
    const matChanged = this.ledMatrix.update(dt);
    if (matChanged) {
      this.matrixTexture.needsUpdate = true;
    }

    if (espActive) {
      let mult = 1.0;
      if (state.ledRgb.breathing) {
        const period = Math.max(0.4, state.ledRgb.breathPeriod || 2.0);
        mult = 0.15 + 0.85 * (0.5 + 0.5 * Math.sin((timeSec * Math.PI * 2) / period));
      }
      const r = (state.ledRgb.r / 255) * mult;
      const g = (state.ledRgb.g / 255) * mult;
      const b = (state.ledRgb.b / 255) * mult;
      this.rgbLedMat.color.setRGB(r, g, b);
      this.rgbLedMat.emissive.setRGB(r, g, b);
      this.rgbLedMat.emissiveIntensity = 1.9;
    } else {
      this.rgbLedMat.color.set('#111827');
      this.rgbLedMat.emissive.set('#000000');
      this.rgbLedMat.emissiveIntensity = 0;
    }

    // Raio visual do sensor ToF
    const showRay = state.showTofBeam && espActive;
    this.tofBeam.visible = showRay;
    if (showRay) {
      const distM = Math.min(SPECS.TOF_MAX_RANGE_M, Math.max(0.05, state.tofMm / 1000));
      this.tofBeam.scale.set(1, 1, distM);
      const danger = !state.tofOutOfRange && state.tofMm < 500;
      this.tofBeamMat.color.set(danger ? 0xef4444 : 0x38bdf8);
      this.tofBeamMat.opacity = danger ? 0.52 : 0.30;

      this.tofDot.visible = !state.tofOutOfRange;
      if (this.tofDot.visible) {
        const s = this.modelGroup.scale.x;
        this.tofDot.position.set(0, 0.021 * s, -0.028 * s - distM);
      }
    } else {
      this.tofDot.visible = false;
    }

    // Marcador de projeção no chão
    this.groundMarker.position.set(state.position.x, 0.005, state.position.z);
    this.groundMarker.rotation.y = state.yaw;
    this.groundMarker.visible = state.isAirborne;

    // Rasto de trajetória 3D
    this.trailLine.visible = state.showTrail;
    if (state.showTrail && state.isAirborne) {
      const cur = new THREE.Vector3(state.position.x, state.position.y, state.position.z);
      if (cur.distanceTo(this.lastTrailPos) >= 0.03) {
        if (this.trailCount >= this.maxTrailPoints) {
          this.trailPositions.copyWithin(0, 3);
          this.trailCount = this.maxTrailPoints - 1;
        }
        const idx = this.trailCount * 3;
        this.trailPositions[idx] = cur.x;
        this.trailPositions[idx + 1] = cur.y;
        this.trailPositions[idx + 2] = cur.z;
        this.trailCount++;
        this.lastTrailPos.copy(cur);

        const attr = this.trailLine.geometry.attributes.position;
        attr.needsUpdate = true;
        this.trailLine.geometry.setDrawRange(0, this.trailCount);
      }
    }
  }
}
