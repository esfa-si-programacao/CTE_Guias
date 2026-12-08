// ============================================================================
// HUD de Telemetria, Legenda do LED Frontal, Consola SDK e Notificações
// ============================================================================

import { FRONT_LED_DEFS } from '../config.js';

const FLIGHT_LABELS = {
  OFF: 'Desligado',
  IDLE_GROUND: 'No Solo',
  TAKING_OFF: 'A Descolar...',
  FLYING: 'Em Voo',
  FLIPPING: 'Flip 360°',
  LANDING: 'A Aterrar...',
  EMERGENCY: 'EMERGÊNCIA',
  CRASHED: 'Erro / Colisão',
};

export class TelemetryHUD {
  constructor(state, ledMatrix, sdkParser, cameraRig) {
    this.state = state;
    this.ledMatrix = ledMatrix;
    this.sdk = sdkParser;
    this.cameraRig = cameraRig;

    this.els = {
      ledPill: document.getElementById('top-led-pill'),
      ledDot: document.getElementById('top-led-dot'),
      ledLabel: document.getElementById('top-led-label'),
      bat: document.getElementById('hud-battery'),
      alt: document.getElementById('hud-altitude'),
      temp: document.getElementById('hud-temp'),
      tof: document.getElementById('hud-tof'),
      pad: document.getElementById('hud-pad'),
      state: document.getElementById('hud-state'),
      matrixPreview: document.getElementById('hud-matrix-canvas'),
      pipFrame: document.getElementById('pip-frame'),
      fpvHud: document.getElementById('fpv-reticle'),
      toastBox: document.getElementById('toast-container'),
      sdkLog: document.getElementById('sdk-log'),
      sdkInput: document.getElementById('sdk-input'),
      ledModal: document.getElementById('led-modal'),
      ledModalList: document.getElementById('led-modal-list'),
      powerBtn: document.getElementById('btn-toggle-power'),
      wifiBtn: document.getElementById('btn-toggle-wifi'),
      monBtn: document.getElementById('btn-toggle-mon'),
    };

    this._lastUpdate = 0;
    this._bindEvents();
    this._buildLedLegend();
  }

  _bindEvents() {
    this.state.on('notify', (n) => this.showToast(n.text, n.type));

    // Consola SDK 3.0
    this.sdk.onLog((entry) => this._appendSdkLog(entry));

    const sendCmd = async () => {
      if (!this.els.sdkInput) return;
      const val = this.els.sdkInput.value.trim();
      if (!val) return;
      this.els.sdkInput.value = '';
      await this.sdk.execute(val, 'console');
    };

    document.getElementById('btn-sdk-send')?.addEventListener('click', sendCmd);
    this.els.sdkInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendCmd();
      }
    });

    document.querySelectorAll('[data-sdk-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sdk.execute(btn.dataset.sdkQuick, 'console');
      });
    });

    document.getElementById('btn-sdk-clear')?.addEventListener('click', () => {
      if (this.els.sdkLog) this.els.sdkLog.innerHTML = '';
    });

    // Modal de Diagnóstico LED Frontal
    this.els.ledPill?.addEventListener('click', () => this.openLedModal());
    document.getElementById('btn-close-led-modal')?.addEventListener('click', () => {
      if (this.els.ledModal) this.els.ledModal.hidden = true;
    });
    this.els.ledModal?.addEventListener('click', (e) => {
      if (e.target === this.els.ledModal) this.els.ledModal.hidden = true;
    });
  }

  _buildLedLegend() {
    if (!this.els.ledModalList) return;
    this.els.ledModalList.innerHTML = '';
    for (const def of Object.values(FRONT_LED_DEFS)) {
      if (def.id === 'off') continue;
      const row = document.createElement('div');
      row.className = 'led-legend-row';
      row.dataset.ledId = def.id;
      row.innerHTML = `
        <span class="led-dot ${def.cssClass}"></span>
        <div>
          <strong>${def.label}</strong> — ${def.meaning}
          <div class="led-action">Solução: ${def.action}</div>
        </div>
      `;
      this.els.ledModalList.appendChild(row);
    }
  }

  openLedModal() {
    if (!this.els.ledModal) return;
    const cur = this.state.getFrontLedStatus().id;
    this.els.ledModalList?.querySelectorAll('.led-legend-row').forEach((row) => {
      row.classList.toggle('current', row.dataset.ledId === cur);
    });
    this.els.ledModal.hidden = false;
  }

  _appendSdkLog(entry) {
    if (!this.els.sdkLog) return;
    const line = document.createElement('div');
    line.className = `sdk-line sdk-${entry.level}`;
    const arrow = entry.dir === 'TX' ? '→' : '←';
    line.textContent = `[${entry.ts}] ${arrow} ${entry.text}`;
    this.els.sdkLog.appendChild(line);
    this.els.sdkLog.scrollTop = this.els.sdkLog.scrollHeight;
  }

  showToast(text, type = 'info') {
    if (!this.els.toastBox) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = text;
    this.els.toastBox.appendChild(toast);

    while (this.els.toastBox.children.length > 3) {
      this.els.toastBox.firstChild.remove();
    }

    setTimeout(() => {
      toast.classList.add('fade');
      setTimeout(() => toast.remove(), 350);
    }, 4200);
  }

  update(nowMs, force = false) {
    // Atualiza DOM a ~10 Hz para manter 60 FPS no WebGL
    if (!force && nowMs - this._lastUpdate < 100) return;
    this._lastUpdate = nowMs;

    const s = this.state;
    const led = s.getFrontLedStatus();

    if (this.els.ledDot) this.els.ledDot.className = `led-dot ${led.cssClass}`;
    if (this.els.ledLabel) this.els.ledLabel.textContent = `LED: ${led.short}`;
    if (this.els.ledPill) this.els.ledPill.title = `${led.label} — ${led.meaning}`;

    if (this.els.bat) {
      const b = Math.round(s.battery);
      this.els.bat.textContent = `${b}%`;
      this.els.bat.parentElement.classList.toggle('warn', b < 30 && b >= 20);
      this.els.bat.parentElement.classList.toggle('danger', b < 20);
    }

    if (this.els.alt) {
      this.els.alt.textContent = `${s.altitudeCm} cm`;
    }

    if (this.els.temp) {
      const t = Math.round(s.temperature);
      this.els.temp.textContent = `${t} °C`;
      this.els.temp.parentElement.classList.toggle('warn', t >= 70 && t < 85);
      this.els.temp.parentElement.classList.toggle('danger', t >= 85);
    }

    if (this.els.tof) {
      if (!s.esp32Connected || !s.poweredOn) {
        this.els.tof.textContent = 'OFF';
      } else {
        this.els.tof.textContent = s.tofOutOfRange ? '>1200 mm' : `${s.tofMm} mm`;
      }
      this.els.tof.parentElement.classList.toggle('danger', !s.tofOutOfRange && s.tofMm < 450);
    }

    if (this.els.pad) {
      this.els.pad.textContent = s.detectedPadId > 0 ? `m${s.detectedPadId}` : '—';
    }

    if (this.els.state) {
      this.els.state.textContent = FLIGHT_LABELS[s.flightState] || s.flightState;
      this.els.state.parentElement.classList.toggle('danger', s.flightState === 'CRASHED' || s.flightState === 'EMERGENCY');
    }

    // Sincronizar moldura PiP e mira FPV
    if (this.els.pipFrame) {
      const showPip = this.cameraRig.pipEnabled && this.cameraRig.mode !== 'fpv';
      this.els.pipFrame.hidden = !showPip;
    }
    if (this.els.fpvHud) {
      this.els.fpvHud.hidden = this.cameraRig.mode !== 'fpv';
    }

    // Atualizar botões de estado no painel Voo
    if (this.els.powerBtn) {
      this.els.powerBtn.textContent = s.poweredOn ? '⏻ Desligar Drone' : '⏻ Ligar Drone';
      this.els.powerBtn.classList.toggle('btn-active', s.poweredOn);
    }
    if (this.els.wifiBtn) {
      this.els.wifiBtn.textContent = s.wifiConnected ? 'Wi-Fi: RMTT-CTE01 ✓' : 'Wi-Fi: Desligado';
      this.els.wifiBtn.classList.toggle('btn-active', s.wifiConnected);
    }
    if (this.els.monBtn) {
      this.els.monBtn.textContent = s.missionPadEnabled ? 'Mission Pads (mon): ON' : 'Mission Pads (mon): OFF';
      this.els.monBtn.classList.toggle('btn-active', s.missionPadEnabled);
    }

    // Pré-visualização da Matriz 8×8 no HUD
    this.ledMatrix.drawPreviewTo(this.els.matrixPreview);
  }
}
