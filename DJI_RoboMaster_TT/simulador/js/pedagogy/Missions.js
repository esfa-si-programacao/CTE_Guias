// ============================================================================
// Sistema de 8 Missões Progressivas com Validação em Tempo Real e localStorage
// ============================================================================

import { MISSIONS, PYTHON_TEMPLATES } from '../config.js';

const STORAGE_KEY = 'cte_rmtt_sim_completed_missions_v1';

export class MissionsManager {
  constructor(state, obstacles, callbacks = {}) {
    this.state = state;
    this.obstacles = obstacles;
    this.callbacks = callbacks;

    this.completedIds = this._loadCompleted();
    this.activeMission = null;
    this.stepDone = {};

    // Flags auxiliares de tracking para missões 6, 7 e 8
    this._diagPhase = 0;
    this._blocksUsedMled = false;
    this._blocksUsedRgb = false;
    this._blocksRan = false;
    this._pyHadSafeTry = false;
    this._pyQueriedCloseTof = false;
    this._pySetRedLed = false;
    this._mission5VisitedM2 = false;

    this.listEl = document.getElementById('missions-list');
    this.summaryEl = document.getElementById('missions-progress');
    this.hudBannerEl = document.getElementById('hud-mission-banner');

    this._bindEvents();
    this.render();
  }

  _loadCompleted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  _saveCompleted() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(this.completedIds)));
    } catch {
      // Ignora limitações de privacidade do localStorage
    }
  }

  _bindEvents() {
    const s = this.state;

    s.on('preflight_completed', () => {
      if (this.activeMission?.id === 'm1_preflight') {
        this._markStep('preflight');
      }
    });

    s.on('takeoff_done', () => {
      if (this.activeMission?.id === 'm1_preflight') {
        this._markStep('takeoff');
      }
    });

    s.on('landed', () => {
      if (!this.activeMission) return;
      const id = this.activeMission.id;

      if (id === 'm1_preflight' && this.stepDone.hover) {
        this._markStep('land');
      }

      if (id === 'm2_axes' && this.stepDone.alt120 && this.stepDone.yaw360) {
        const distCenter = Math.hypot(s.position.x, s.position.z);
        if (distCenter <= 0.45) {
          this._markStep('land_center');
        } else {
          s.emit('notify', {
            type: 'warn',
            text: `Aterrou a ${Math.round(distCenter * 100)} cm do centro (objetivo ≤ 40 cm). Tente novamente!`,
          });
        }
      }

      if (id === 'm3_square' && this.stepDone.wp1 && this.stepDone.wp2 && this.stepDone.wp3) {
        if (this.obstacles.waypoints[3]?.visited) {
          this._markStep('wp4');
        }
      }

      if (id === 'm4_arches' && this.obstacles.arches[2]?.passed) {
        this._markStep('arch3');
      }

      if (id === 'm5_pads' && this._mission5VisitedM2 && s.detectedPadId === 3) {
        this._markStep('land_m3');
      }

      if (id === 'm7_blocks' && this._blocksRan && this._blocksUsedRgb) {
        this._markStep('blk_rgb');
      }

      if (id === 'm8_python_tof' && this._pySetRedLed) {
        this._markStep('py_red_land');
      }
    });

    s.on('mon_changed', (enabled) => {
      if (enabled && this.activeMission?.id === 'm5_pads') {
        this._markStep('mon');
      }
    });

    s.on('blocks_run_start', () => {
      if (this.activeMission?.id === 'm7_blocks') {
        this._blocksRan = true;
        this._markStep('blk_run');
      }
    });

    s.on('ext_mled', ({ source }) => {
      if (this.activeMission?.id === 'm7_blocks' && source === 'blocks') {
        this._blocksUsedMled = true;
        this._markStep('blk_mled');
      }
    });

    s.on('ext_led', ({ r, g, b, source }) => {
      if (this.activeMission?.id === 'm7_blocks' && source === 'blocks') {
        this._blocksUsedRgb = true;
      }
      if (this.activeMission?.id === 'm8_python_tof' && source === 'python' && r >= 180 && g < 100) {
        this._pySetRedLed = true;
      }
    });

    s.on('python_run_start', ({ audit }) => {
      if (this.activeMission?.id === 'm8_python_tof' && audit?.safeTryFinally) {
        this._pyHadSafeTry = true;
        this._markStep('py_try');
      }
    });

    s.on('tof_queried', ({ mm, source }) => {
      if (this.activeMission?.id === 'm8_python_tof' && source === 'python' && mm < 500) {
        this._pyQueriedCloseTof = true;
        this._markStep('py_tof');
      }
    });
  }

  startMission(missionId) {
    const def = MISSIONS.find((m) => m.id === missionId);
    if (!def) return;

    this.activeMission = def;
    this.stepDone = {};
    this._diagPhase = 0;
    this._blocksUsedMled = false;
    this._blocksUsedRgb = false;
    this._blocksRan = false;
    this._pyHadSafeTry = false;
    this._pyQueriedCloseTof = false;
    this._pySetRedLed = false;
    this._mission5VisitedM2 = false;

    // Preparar cenário e drone no ponto de partida certo
    this.callbacks.onPrepareScenario?.(def.scenario);
    this.obstacles.setMissionWaypoints([]);

    if (def.id === 'm1_preflight') {
      this.state.preFlightDone = false;
      this.state.guardsMounted = false; // Obriga o aluno a detetar e montar os protetores!
      this.callbacks.onSwitchTab?.('flight');
      this.state.emit('notify', {
        type: 'info',
        text: 'Missão 1: Verifique a Checklist Pré-Voo (há um item em falta!) antes de descolar.',
      });
    } else if (def.id === 'm3_square') {
      this.state.showTrail = true;
      this.obstacles.setMissionWaypoints([
        { id: 'wp1', x: -0.9, y: 0.9, z: -0.9 },
        { id: 'wp2', x: 0.9, y: 0.9, z: -0.9 },
        { id: 'wp3', x: 0.9, y: 0.9, z: 0.9 },
        { id: 'wp4', x: -0.9, y: 0.9, z: 0.9 },
      ]);
      this.callbacks.onSwitchTab?.('flight');
    } else if (def.id === 'm4_arches') {
      this.callbacks.onSwitchTab?.('flight');
    } else if (def.id === 'm5_pads') {
      this.state.missionPadEnabled = false;
      this.callbacks.onSwitchTab?.('flight');
    } else if (def.id === 'm6_diag') {
      // Injeta 3 falhas reais para o aluno diagnosticar pelos LEDs e resolver!
      this._diagPhase = 1;
      this.callbacks.onInjectDiagFault?.('atti');
      this.callbacks.onSwitchTab?.('faults');
      this.state.emit('notify', {
        type: 'warn',
        text: 'Missão 6 (1/3): LED Amarelo Lento (Modo ATTI)! Aumente a luz da sala e use piso com textura.',
      });
    } else if (def.id === 'm7_blocks') {
      this.callbacks.onSwitchTab?.('blocks');
      this.state.emit('notify', {
        type: 'info',
        text: 'Missão 7: Use o Editor de Blocos (ou o exemplo Coreografia) e clique em Executar Blocos.',
      });
    } else if (def.id === 'm8_python_tof') {
      this.callbacks.onLoadPythonTemplate?.(PYTHON_TEMPLATES.tof_obstacle.code);
      this.callbacks.onSwitchTab?.('python');
      this.state.emit('notify', {
        type: 'info',
        text: 'Missão 8: Analise o script Python com try/finally e EXT tof? e clique em Executar Python.',
      });
    }

    this.callbacks.onRefreshUI?.();
    this.render();
  }

  stopMission() {
    this.activeMission = null;
    this.stepDone = {};
    this.obstacles.setMissionWaypoints([]);
    this.render();
  }

  _markStep(stepId) {
    if (!this.activeMission || this.stepDone[stepId]) return;
    this.stepDone[stepId] = true;

    const allDone = this.activeMission.steps.every((st) => this.stepDone[st.id]);
    if (allDone) {
      const m = this.activeMission;
      this.completedIds.add(m.id);
      this._saveCompleted();
      this.callbacks.onMissionComplete?.(m);
      this.state.emit('notify', {
        type: 'ok',
        text: `🏆 Missão ${m.number} concluída: "${m.title}"!`,
      });
    }
    this.render();
  }

  update() {
    if (!this.activeMission) return;
    const s = this.state;
    const id = this.activeMission.id;

    if (id === 'm1_preflight') {
      if (this.stepDone.takeoff && s.hoverAccumulator >= 4.0) {
        this._markStep('hover');
      }
    } else if (id === 'm2_axes') {
      if (s.maxAltitudeReached >= 120) this._markStep('alt120');
      if (s.yawAccumulatedRad >= Math.PI * 1.92) this._markStep('yaw360');
    } else if (id === 'm3_square') {
      const wps = this.obstacles.waypoints;
      if (wps[0]?.visited) this._markStep('wp1');
      if (wps[1]?.visited) this._markStep('wp2');
      if (wps[2]?.visited) this._markStep('wp3');
    } else if (id === 'm4_arches') {
      const arcs = this.obstacles.arches;
      if (arcs[0]?.passed) this._markStep('arch1');
      if (arcs[1]?.passed) this._markStep('arch2');
    } else if (id === 'm5_pads') {
      if (s.missionPadEnabled) this._markStep('mon');
      if (s.isAirborne && s.detectedPadId === 2) {
        this._mission5VisitedM2 = true;
        this._markStep('over_m2');
      }
    } else if (id === 'm6_diag') {
      if (this._diagPhase === 1 && !s.inAttiMode) {
        this._markStep('fix_atti');
        this._diagPhase = 2;
        this.callbacks.onInjectDiagFault?.('battery');
        s.emit('notify', {
          type: 'warn',
          text: 'Missão 6 (2/3): LED Vermelho a piscar (Bateria 18%)! Troque por uma bateria carregada.',
        });
      } else if (this._diagPhase === 2 && s.battery >= 80) {
        this._markStep('fix_bat');
        this._diagPhase = 3;
        this.callbacks.onInjectDiagFault?.('heat');
        s.emit('notify', {
          type: 'warn',
          text: 'Missão 6 (3/3): Sobreaquecimento (86 °C · LED Vermelho fixo)! Arrefeça ou desligue o drone.',
        });
      } else if (this._diagPhase === 3 && s.temperature < 45) {
        this._markStep('fix_heat');
        this._diagPhase = 4;
      }
    }
  }

  render() {
    const doneCount = this.completedIds.size;
    if (this.summaryEl) {
      this.summaryEl.textContent = `${doneCount} / ${MISSIONS.length} concluídas`;
    }

    // Banner compacto no topo do viewport 3D quando uma missão está ativa
    if (this.hudBannerEl) {
      if (this.activeMission) {
        const nextStep = this.activeMission.steps.find((st) => !this.stepDone[st.id]);
        this.hudBannerEl.hidden = false;
        this.hudBannerEl.innerHTML = `
          <span class="hm-badge">Missão ${this.activeMission.number}</span>
          <span class="hm-text">${
            nextStep ? nextStep.text : '🏆 Missão concluída! Pode escolher a seguinte.'
          }</span>
          <button type="button" class="hm-close" title="Sair da missão">×</button>
        `;
        this.hudBannerEl.querySelector('.hm-close')?.addEventListener('click', () => this.stopMission());
      } else {
        this.hudBannerEl.hidden = true;
      }
    }

    if (!this.listEl) return;
    this.listEl.innerHTML = '';

    for (const m of MISSIONS) {
      const isDone = this.completedIds.has(m.id);
      const isActive = this.activeMission?.id === m.id;

      const card = document.createElement('div');
      card.className = `mission-card ${isActive ? 'active' : ''} ${isDone ? 'completed' : ''}`;

      const stepsHtml = isActive
        ? `<ul class="mission-steps">${m.steps
            .map(
              (st) =>
                `<li class="${this.stepDone[st.id] ? 'st-done' : ''}">${
                  this.stepDone[st.id] ? '✓' : '○'
                } ${st.text}</li>`
            )
            .join('')}</ul>`
        : '';

      card.innerHTML = `
        <div class="mc-head">
          <div>
            <span class="mc-num">M${m.number}</span>
            <strong>${m.title}</strong>
          </div>
          <span class="mc-tag">${isDone ? '🏆 Feita' : m.mode}</span>
        </div>
        <p class="mc-desc">${m.summary}</p>
        ${stepsHtml}
        <div class="mc-actions">
          <button type="button" class="btn-sm ${isActive ? 'btn-secondary' : 'btn-primary'}" data-mid="${m.id}">
            ${isActive ? 'Reiniciar Missão' : isDone ? 'Repetir Missão' : 'Iniciar Missão'}
          </button>
        </div>
      `;

      card.querySelector('button')?.addEventListener('click', () => this.startMission(m.id));
      this.listEl.appendChild(card);
    }
  }
}
