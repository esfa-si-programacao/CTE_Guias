// ============================================================================
// Painel Sala, Cenários e Simulador de Avarias Reais (Diagnóstico CTE)
// ============================================================================

import { SCENARIOS } from '../config.js';

export class FaultInjector {
  constructor(state, studioScene, droneModel, callbacks = {}) {
    this.state = state;
    this.studioScene = studioScene;
    this.droneModel = droneModel;
    this.callbacks = callbacks;

    this.scenarioSel = document.getElementById('scenario-select');
    this.lightSlider = document.getElementById('env-light-slider');
    this.lightValEl = document.getElementById('env-light-val');
    this.floorSel = document.getElementById('env-floor-select');
    this.scaleSel = document.getElementById('env-scale-select');
    this.drainSel = document.getElementById('env-drain-select');
    this.strictTimeoutChk = document.getElementById('chk-sdk-timeout');
    this.faultInfoEl = document.getElementById('fault-active-info');

    this._initControls();
    this.syncUI();
  }

  _initControls() {
    if (this.scenarioSel) {
      this.scenarioSel.innerHTML = '';
      for (const sc of Object.values(SCENARIOS)) {
        const o = document.createElement('option');
        o.value = sc.id;
        o.textContent = sc.name;
        this.scenarioSel.appendChild(o);
      }
      this.scenarioSel.addEventListener('change', () => {
        this.callbacks.onScenarioChange?.(this.scenarioSel.value);
      });
    }

    this.lightSlider?.addEventListener('input', () => {
      const v = Number(this.lightSlider.value);
      this.state.lightLevel = v;
      this.studioScene.setLightLevel(v);
      this.syncUI();
      this.callbacks.onStateChanged?.();
    });

    this.floorSel?.addEventListener('change', () => {
      this.state.floorType = this.floorSel.value;
      this.studioScene.setFloorType(this.state.floorType);
      this.syncUI();
      this.callbacks.onStateChanged?.();
    });

    this.scaleSel?.addEventListener('change', () => {
      const s = Number(this.scaleSel.value);
      this.state.visualScale = s;
      this.droneModel.setScale(s);
      if (!this.state.isAirborne) {
        this.state.position.y = 0.032 * s;
      }
    });

    this.drainSel?.addEventListener('change', () => {
      this.state.batteryDrainMultiplier = Number(this.drainSel.value) || 1;
    });

    this.strictTimeoutChk?.addEventListener('change', () => {
      this.state.sdkStrictTimeout = this.strictTimeoutChk.checked;
    });

    // Botões de Injeção de Avarias Reais
    document.getElementById('fault-atti')?.addEventListener('click', () => this.inject('atti'));
    document.getElementById('fault-battery')?.addEventListener('click', () => this.inject('battery'));
    document.getElementById('fault-props')?.addEventListener('click', () => this.inject('props'));
    document.getElementById('fault-heat')?.addEventListener('click', () => this.inject('heat'));
    document.getElementById('fault-esp32')?.addEventListener('click', () => this.inject('esp32'));
    document.getElementById('fault-clear-all')?.addEventListener('click', () => this.clearAll());
  }

  inject(faultId) {
    const s = this.state;
    if (faultId === 'atti') {
      s.lightLevel = 15;
      s.floorType = 'dark';
      this.studioScene.setLightLevel(15);
      this.studioScene.setFloorType('dark');
      s.emit('notify', {
        type: 'warn',
        text: 'Avaria injetada: Pouca luz (15%) + piso escuro → LED Amarelo Lento e deriva ATTI!',
      });
    } else if (faultId === 'battery') {
      s.battery = 18;
      s.emit('notify', {
        type: 'warn',
        text: 'Avaria injetada: Bateria a 18% → LED Vermelho Lento (descolagem bloqueada).',
      });
    } else if (faultId === 'props') {
      s.propsSwapped = true;
      s.preFlightDone = false;
      s.emit('notify', {
        type: 'warn',
        text: 'Avaria injetada: Hélices A/B trocadas! Ao descolar o drone irá capotar.',
      });
    } else if (faultId === 'heat') {
      s.temperature = 86;
      s.emit('notify', {
        type: 'danger',
        text: 'Avaria injetada: Sobreaquecimento (86 °C) por ficar ligado na mesa → LED Vermelho Fixo.',
      });
    } else if (faultId === 'esp32') {
      s.esp32Connected = false;
      s.emit('notify', {
        type: 'warn',
        text: 'Avaria injetada: Cabo micro-USB do módulo ESP32 solto (matriz 8×8 e EXT inativos).',
      });
    }
    this.syncUI();
    this.callbacks.onStateChanged?.();
  }

  clearAll() {
    const s = this.state;
    s.lightLevel = 85;
    s.floorType = 'cte';
    this.studioScene.setLightLevel(85);
    this.studioScene.setFloorType('cte');
    s.guardsMounted = true;
    s.propsSwapped = false;
    s.esp32Connected = true;
    s.wifiConnected = true;
    s.battery = 100;
    s.temperature = 30;
    if (s.flightState === 'CRASHED') {
      s.flightState = 'IDLE_GROUND';
      s.crashReason = '';
    }
    if (!s.poweredOn) s.setPower(true);
    s.emit('notify', { type: 'ok', text: 'Todas as avarias limpas — sala e drone em estado normal (Verde OK).' });
    this.syncUI();
    this.callbacks.onStateChanged?.();
  }

  syncUI() {
    const s = this.state;
    if (this.scenarioSel) this.scenarioSel.value = s.scenario;
    if (this.lightSlider) this.lightSlider.value = String(s.lightLevel);
    if (this.lightValEl) this.lightValEl.textContent = `${s.lightLevel}%`;
    if (this.floorSel) this.floorSel.value = s.floorType;
    if (this.scaleSel) this.scaleSel.value = String(s.visualScale);
    if (this.drainSel) this.drainSel.value = String(s.batteryDrainMultiplier);
    if (this.strictTimeoutChk) this.strictTimeoutChk.checked = s.sdkStrictTimeout;

    if (this.faultInfoEl) {
      const active = [];
      if (s.inAttiMode) active.push('Modo ATTI (luz fraca / piso sem contraste)');
      if (s.battery < 20) active.push(`Bateria baixa (${Math.round(s.battery)}%)`);
      if (s.propsSwapped) active.push('Hélices A/B trocadas');
      if (s.overheated) active.push(`Sobreaquecimento (${Math.round(s.temperature)} °C)`);
      if (!s.esp32Connected) active.push('Módulo ESP32 desligado');
      if (!s.guardsMounted) active.push('Sem protetores de hélices');

      if (active.length === 0) {
        this.faultInfoEl.className = 'audit-box audit-ok';
        this.faultInfoEl.innerHTML = '<strong>✓ Sem avarias ativas.</strong> Condições nominais do Estúdio 4C.';
      } else {
        this.faultInfoEl.className = 'audit-box audit-warn';
        this.faultInfoEl.innerHTML =
          '<strong>⚠ Avarias / Alertas ativos:</strong><ul>' +
          active.map((a) => `<li>${a}</li>`).join('') +
          '</ul>';
      }
    }
  }
}
