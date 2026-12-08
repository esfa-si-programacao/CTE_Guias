// ============================================================================
// Ponto de Entrada — Simulador Web DJI RoboMaster TT (Tello Talent · CTE)
// ============================================================================

import * as THREE from '../vendor/three.module.js';
import { SPECS } from './config.js';
import { DroneState } from './drone/DroneState.js';
import { DroneModel } from './drone/DroneModel.js';
import { DronePhysics } from './drone/DronePhysics.js';
import { StudioScene } from './environment/StudioScene.js';
import { MissionPads } from './environment/MissionPads.js';
import { Obstacles } from './environment/Obstacles.js';
import { ManualController } from './controls/ManualController.js';
import { CameraRig, CAMERA_MODES } from './controls/CameraRig.js';
import { AudioEngine } from './controls/AudioEngine.js';
import { LedMatrix8x8 } from './sdk/LedMatrix8x8.js';
import { TelloSDKParser } from './sdk/TelloSDKParser.js';
import { BlockEditor } from './sdk/BlockEditor.js';
import { PythonRunner } from './sdk/PythonRunner.js';
import { PreFlightCheck } from './pedagogy/PreFlightCheck.js';
import { MissionsManager } from './pedagogy/Missions.js';
import { FaultInjector } from './pedagogy/FaultInjector.js';
import { TelemetryHUD } from './pedagogy/TelemetryHUD.js';

function initSimulator() {
  const viewportEl = document.getElementById('viewport-3d');
  const canvas = document.getElementById('sim-canvas');
  if (!viewportEl || !canvas) return;

  // ---- Motor WebGL (Three.js) ----
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdbe6e3);

  // ---- Núcleo e Ambiente 3D ----
  const state = new DroneState();
  const ledMatrix = new LedMatrix8x8();
  const studioScene = new StudioScene(scene);
  const missionPads = new MissionPads(scene);
  const obstacles = new Obstacles(scene, studioScene);
  const droneModel = new DroneModel(ledMatrix);

  scene.add(droneModel.root);
  scene.add(droneModel.groundMarker);
  scene.add(droneModel.trailLine);

  const physics = new DronePhysics(state, obstacles);
  const cameraRig = new CameraRig(canvas, droneModel);
  const audio = new AudioEngine();
  const sdk = new TelloSDKParser(state, physics, ledMatrix, missionPads);

  // ---- Funções Auxiliares de UI ----
  const switchTab = (tabId) => {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const active = b.dataset.tab === tabId;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.hidden = p.id !== `panel-${tabId}`;
    });
  };

  const syncCameraButtons = () => {
    document.querySelectorAll('[data-cam]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cam === cameraRig.mode);
    });
  };

  const syncSpeedButtons = (preset) => {
    document.querySelectorAll('[data-speed]').forEach((b) => {
      b.classList.toggle('active', b.dataset.speed === preset);
    });
  };

  const applyScenario = (scenarioId) => {
    state.scenario = scenarioId;
    missionPads.setScenario(scenarioId);
    obstacles.setScenario(scenarioId);
    resetDroneToStart(false);
  };

  const resetDroneToStart = (clearMissions = false) => {
    blockEditor.stop();
    pythonRunner.stop();
    physics.cancelActiveAction('reset');

    const prevScenario = state.scenario;
    const prevLight = state.lightLevel;
    const prevFloor = state.floorType;
    state.reset(true);
    state.scenario = prevScenario;
    state.lightLevel = prevLight;
    state.floorType = prevFloor;

    const startPos = missionPads.getStartPosition(prevScenario);
    state.position.x = startPos.x;
    state.position.z = startPos.z;
    state.position.y = physics.groundY;
    state.yaw = 0;

    droneModel.clearTrail();
    obstacles.resetTriggers();
    ledMatrix.setIcon('drone');

    if (clearMissions) {
      missions.stopMission();
    }
    preFlight.render();
    faults.syncUI();
    syncSpeedButtons(state.speedPreset);
    syncToggleButtons();
  };

  // ---- Controlos, Programação e Pedagogia ----
  const manual = new ManualController(state, physics, {
    onCycleCamera: () => {
      const next = cameraRig.cycleMode();
      syncCameraButtons();
      const label = CAMERA_MODES.find((m) => m.id === next)?.label || next;
      state.emit('notify', { type: 'info', text: `Câmara alterada para: ${label}` });
    },
    onSpeedChange: (preset) => {
      syncSpeedButtons(preset);
    },
    onGamepadChange: (connected, name) => {
      const el = document.getElementById('gamepad-status');
      if (el) {
        el.textContent = connected ? `Gamepad: ${name.slice(0, 22)}` : 'Gamepad: Nenhum detetado';
      }
    },
  });

  const pythonRunner = new PythonRunner(state, sdk);

  const blockEditor = new BlockEditor(state, sdk, {
    onSendToPython: (pyCode) => {
      pythonRunner.setCode(pyCode);
      switchTab('python');
      state.emit('notify', {
        type: 'ok',
        text: 'Código Python gerado a partir dos blocos e aberto no separador Python!',
      });
    },
  });

  const hud = new TelemetryHUD(state, ledMatrix, sdk, cameraRig);

  let faults;
  const preFlight = new PreFlightCheck(state, studioScene, () => faults?.syncUI());

  faults = new FaultInjector(state, studioScene, droneModel, {
    onScenarioChange: (sc) => {
      applyScenario(sc);
      missions.stopMission();
      state.emit('notify', { type: 'info', text: `Cenário carregado: ${sc}` });
    },
    onStateChanged: () => {
      preFlight.render();
      hud.update(performance.now(), true);
    },
  });

  const missions = new MissionsManager(state, obstacles, {
    onPrepareScenario: (sc) => applyScenario(sc),
    onSwitchTab: (tab) => switchTab(tab),
    onInjectDiagFault: (f) => faults.inject(f),
    onLoadPythonTemplate: (code) => pythonRunner.setCode(code),
    onMissionComplete: () => audio.playSuccess(),
    onRefreshUI: () => {
      preFlight.render();
      faults.syncUI();
      syncToggleButtons();
    },
  });

  // ---- Ligações de Botões Globais ----
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cameraRig.setMode(btn.dataset.cam);
      syncCameraButtons();
    });
  });

  document.querySelectorAll('[data-speed]').forEach((btn) => {
    btn.addEventListener('click', () => manual.setSpeedPreset(btn.dataset.speed));
  });

  // Ações de voo rápidas
  document.getElementById('btn-takeoff')?.addEventListener('click', () => physics.takeoff());
  document.getElementById('btn-land')?.addEventListener('click', () => physics.land());
  document.getElementById('btn-emergency')?.addEventListener('click', () => {
    blockEditor.stop();
    pythonRunner.stop();
    physics.emergency();
  });
  document.getElementById('btn-reset')?.addEventListener('click', () => {
    resetDroneToStart(false);
    state.emit('notify', { type: 'info', text: 'Drone reposto no ponto de descolagem.' });
  });

  // Flips rápidos no separador Voo
  document.querySelectorAll('[data-flip]').forEach((btn) => {
    btn.addEventListener('click', () => physics.flip(btn.dataset.flip));
  });

  // Botões de estado do drone
  document.getElementById('btn-toggle-power')?.addEventListener('click', () => {
    if (state.isAirborne) {
      state.emit('notify', { type: 'warn', text: 'Aterre o drone antes de o desligar!' });
      return;
    }
    state.setPower(!state.poweredOn);
    preFlight.render();
  });

  document.getElementById('btn-toggle-wifi')?.addEventListener('click', () => {
    state.wifiConnected = !state.wifiConnected;
    state.emit('notify', {
      type: state.wifiConnected ? 'ok' : 'warn',
      text: state.wifiConnected
        ? 'Ligado à rede Wi-Fi RMTT-CTE01 (192.168.10.1).'
        : 'Wi-Fi desligado (LED Amarelo Rápido).',
    });
    preFlight.render();
  });

  document.getElementById('btn-toggle-mon')?.addEventListener('click', () => {
    state.missionPadEnabled = !state.missionPadEnabled;
    state.emit('mon_changed', state.missionPadEnabled);
  });

  document.getElementById('btn-swap-battery')?.addEventListener('click', () => {
    state.swapFreshBattery();
    preFlight.render();
    faults.syncUI();
  });

  document.getElementById('btn-cool-drone')?.addEventListener('click', () => {
    state.coolDown();
    preFlight.render();
    faults.syncUI();
  });

  // Toggles visuais (Rasto 3D, Raio ToF, PiP FPV, Joysticks, Som)
  const trailBtn = document.getElementById('btn-toggle-trail');
  const tofBtn = document.getElementById('btn-toggle-tof');
  const pipBtn = document.getElementById('btn-toggle-pip');
  const sticksBtn = document.getElementById('btn-toggle-sticks');
  const audioBtn = document.getElementById('btn-toggle-audio');
  const sticksLayer = document.getElementById('virtual-sticks');

  function syncToggleButtons() {
    trailBtn?.classList.toggle('active', state.showTrail);
    tofBtn?.classList.toggle('active', state.showTofBeam);
    pipBtn?.classList.toggle('active', cameraRig.pipEnabled);
    if (sticksLayer && sticksBtn) {
      sticksBtn.classList.toggle('active', !sticksLayer.hidden);
    }
  }

  trailBtn?.addEventListener('click', () => {
    state.showTrail = !state.showTrail;
    if (!state.showTrail) droneModel.clearTrail();
    syncToggleButtons();
  });

  tofBtn?.addEventListener('click', () => {
    state.showTofBeam = !state.showTofBeam;
    syncToggleButtons();
  });

  pipBtn?.addEventListener('click', () => {
    cameraRig.pipEnabled = !cameraRig.pipEnabled;
    syncToggleButtons();
  });

  sticksBtn?.addEventListener('click', () => {
    if (!sticksLayer) return;
    sticksLayer.hidden = !sticksLayer.hidden;
    syncToggleButtons();
  });

  audioBtn?.addEventListener('click', () => {
    const on = audio.toggle();
    audioBtn.textContent = on ? '🔊 Som: ON' : '🔇 Som: OFF';
    audioBtn.classList.toggle('active', on);
  });

  // Modal de Ajuda / Atalhos
  const helpModal = document.getElementById('help-modal');
  document.getElementById('btn-open-help')?.addEventListener('click', () => {
    if (helpModal) helpModal.hidden = false;
  });
  document.getElementById('btn-close-help')?.addEventListener('click', () => {
    if (helpModal) helpModal.hidden = true;
  });
  helpModal?.addEventListener('click', (e) => {
    if (e.target === helpModal) helpModal.hidden = true;
  });

  // Som subtil em eventos importantes
  state.on('crashed', () => audio.playWarn());
  state.on('takeoff_done', () => audio.playTone(540, 0.1, 0.05));
  state.on('landed', () => {
    audio.playTone(420, 0.12, 0.05);
    preFlight.render();
  });

  // ---- Redimensionamento Responsivo do Viewport 3D e Moldura PiP ----
  let viewW = 800;
  let viewH = 500;
  const pipFrame = document.getElementById('pip-frame');

  const handleResize = () => {
    const rect = viewportEl.getBoundingClientRect();
    viewW = Math.max(200, Math.floor(rect.width));
    viewH = Math.max(200, Math.floor(rect.height));
    renderer.setSize(viewW, viewH, false);

    if (pipFrame) {
      if (viewW >= 460 && viewH >= 300) {
        const pipW = Math.round(Math.min(220, Math.max(150, viewW * 0.25)));
        const pipH = Math.round(pipW * (9 / 16));
        pipFrame.style.width = `${pipW}px`;
        pipFrame.style.height = `${pipH}px`;
        pipFrame.style.right = '12px';
        pipFrame.style.top = '58px';
      } else {
        pipFrame.hidden = true;
      }
    }
  };

  let resizeRaf = 0;
  new ResizeObserver(() => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(handleResize);
  }).observe(viewportEl);
  handleResize();

  // ---- Posicionamento Inicial ----
  resetDroneToStart(false);
  syncCameraButtons();
  syncSpeedButtons('normal');
  syncToggleButtons();

  // ---- Ciclo Principal (60 FPS) ----
  const tofOrigin = new THREE.Vector3();
  const tofDir = new THREE.Vector3();
  let lastTime = performance.now();
  let lastPreFlightSync = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const timeSec = now / 1000;

    // 1. Ler entradas manuais (teclado, joysticks virtuais, gamepad)
    manual.update();

    // 2. Atualizar física 6-DOF, bateria, temperatura e colisões
    physics.update(dt, timeSec);

    // 3. Atualizar modelo 3D, hélices, LEDs e matriz 8×8
    droneModel.update(dt, timeSec, state);

    // 4. Medir sensor ToF por raycast real no mundo 3D
    if (state.poweredOn && state.esp32Connected) {
      droneModel.getTofRay(tofOrigin, tofDir);
      const reading = obstacles.measureToF(tofOrigin, tofDir);
      state.tofMm = reading.mm;
      state.tofOutOfRange = reading.outOfRange;
    }

    // 5. Detetar Mission Pads e atualizar balizadores/arcos
    missionPads.updateDetection(state);
    obstacles.update(dt, timeSec, state.position);
    missions.update();

    // 6. Atualizar câmaras, renderizar vista principal + PiP FPV
    cameraRig.update(dt, state);
    cameraRig.render(renderer, scene, viewW, viewH);

    // 7. Atualizar som e HUD (throttled)
    audio.update(state);
    hud.update(now);

    // Sincronização leve da checklist/avarias a 1 Hz (bateria/temp)
    if (now - lastPreFlightSync > 1000) {
      lastPreFlightSync = now;
      preFlight.render();
      faults.syncUI();
    }
  }

  requestAnimationFrame(animate);
}

window.addEventListener('DOMContentLoaded', initSimulator);
