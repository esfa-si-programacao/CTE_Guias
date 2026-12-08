// ============================================================================
// Máquina de Estados e Diagnóstico do DJI RoboMaster TT
// ============================================================================

import { SPECS, FRONT_LED_DEFS } from '../config.js';

export class DroneState {
  constructor() {
    this._listeners = new Map();
    this.reset(true);
  }

  reset(keepPrefs = true) {
    const prevScale = keepPrefs && this.visualScale ? this.visualScale : SPECS.DEFAULT_SCALE;
    const prevTrail = keepPrefs && typeof this.showTrail === 'boolean' ? this.showTrail : false;
    const prevTofRay = keepPrefs && typeof this.showTofBeam === 'boolean' ? this.showTofBeam : true;
    const prevStrict = keepPrefs && typeof this.sdkStrictTimeout === 'boolean' ? this.sdkStrictTimeout : true;
    const prevMult = keepPrefs && this.batteryDrainMultiplier ? this.batteryDrainMultiplier : 1;
    const prevPreFlight = keepPrefs && typeof this.preFlightDone === 'boolean' ? this.preFlightDone : false;

    // Alimentação e conectividade
    this.poweredOn = true;
    this.wifiConnected = true;
    this.sdkMode = false;
    this.sdkStrictTimeout = prevStrict;
    this.lastSdkCommandAt = performance.now();
    this.sdkInactiveSeconds = 0;

    // Estado de voo
    // OFF | IDLE_GROUND | TAKING_OFF | FLYING | FLIPPING | LANDING | EMERGENCY | CRASHED
    this.flightState = 'IDLE_GROUND';
    this.crashReason = '';

    // Cinemática (metros, radianos; yaw = 0 aponta para -Z)
    this.position = { x: 0, y: SPECS.GROUND_Y, z: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.flipProgress = 0;
    this.flipAxis = null; // 'f' | 'b' | 'l' | 'r'
    this.propRpm = 0;     // 0..1

    // Telemetria e limites
    this.speed = SPECS.SPEED_PRESETS.normal;
    this.speedPreset = 'normal';
    this.battery = 100;
    this.batteryDrainMultiplier = prevMult;
    this.temperature = 31;
    this.flightTime = 0;
    this.tofMm = 1200;
    this.tofOutOfRange = true;

    // Mission Pads
    this.missionPadEnabled = false;
    this.missionPadDirection = 0; // 0 = baixo, 1 = frente, 2 = ambos
    this.detectedPadId = -1;
    this.detectedPadOffset = { x: 0, y: 0, z: 0 };

    // Hardware & Pré-voo & Avarias
    this.guardsMounted = true;
    this.propsSwapped = false;
    this.esp32Connected = true;
    this.preFlightDone = prevPreFlight;
    this.preFlightChecks = {
      guards: true,
      props: true,
      battery: true,
      area: true,
      esp32: true,
    };

    // Ambiente
    this.lightLevel = 85;       // 0..100%
    this.floorType = 'cte';     // 'cte' | 'grid' | 'dark'
    this.scenario = 'free';     // 'free' | 'arches' | 'pads' | 'tof'

    // Visualizações
    this.visualScale = prevScale;
    this.showTrail = prevTrail;
    this.showTofBeam = prevTofRay;

    // Módulo ESP32 — LED RGB
    this.ledRgb = {
      r: 18,
      g: 135,
      b: 111,
      breathing: false,
      breathPeriod: 2.0,
    };

    // Métricas úteis para validação de missões
    this.hoverAccumulator = 0;
    this.maxAltitudeReached = 0;
    this.yawAccumulatedRad = 0;
    this.touchedBoundary = false;

    this.emit('reset', this);
  }

  on(event, callback) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(callback);
    return () => this._listeners.get(event)?.delete(callback);
  }

  emit(event, payload) {
    const set = this._listeners.get(event);
    if (!set) return;
    for (const cb of set) {
      try {
        cb(payload);
      } catch (err) {
        console.error(`[DroneState] Erro no listener "${event}":`, err);
      }
    }
  }

  // Modo ATTI quando há pouca luz (< 30%) ou piso escuro espelhado sem textura
  get inAttiMode() {
    return this.lightLevel < 30 || this.floorType === 'dark';
  }

  get overheated() {
    return this.temperature >= SPECS.TEMP_MAX;
  }

  get isAirborne() {
    return (
      this.flightState === 'TAKING_OFF' ||
      this.flightState === 'FLYING' ||
      this.flightState === 'FLIPPING' ||
      this.flightState === 'LANDING'
    );
  }

  get altitudeCm() {
    const groundY = SPECS.GROUND_Y * this.visualScale;
    return Math.max(0, Math.round((this.position.y - groundY) * 100));
  }

  // Determina o estado prioritário do LED Frontal oficial do RoboMaster TT
  getFrontLedStatus() {
    if (!this.poweredOn || this.flightState === 'OFF') {
      return FRONT_LED_DEFS.off;
    }
    if (this.flightState === 'CRASHED' || this.overheated) {
      return FRONT_LED_DEFS.red_error;
    }
    if (this.battery <= SPECS.BATTERY_CRITICAL) {
      return FRONT_LED_DEFS.red_crit_bat;
    }
    if (this.battery < SPECS.BATTERY_LOW) {
      return FRONT_LED_DEFS.red_low_bat;
    }
    if (!this.wifiConnected) {
      return FRONT_LED_DEFS.yellow_wifi;
    }
    if (this.inAttiMode) {
      return FRONT_LED_DEFS.yellow_atti;
    }
    if (this.sdkMode && this.sdkStrictTimeout && this.isAirborne && this.sdkInactiveSeconds >= SPECS.SDK_WARN_S) {
      return FRONT_LED_DEFS.purple_timeout;
    }
    if (this.sdkMode) {
      return FRONT_LED_DEFS.purple_sdk;
    }
    return FRONT_LED_DEFS.green_ok;
  }

  // Validação rigorosa de descolagem (alinhada com as Regras de Ouro CTE)
  canTakeoff() {
    if (!this.poweredOn) {
      return { ok: false, reason: 'O drone está desligado. Ligue-o primeiro.' };
    }
    if (!this.wifiConnected) {
      return { ok: false, reason: 'Sem ligação Wi-Fi (LED amarelo rápido). Ligue-se a RMTT-CTE01.' };
    }
    if (this.flightState === 'CRASHED') {
      return { ok: false, reason: 'Erro crítico (LED vermelho fixo). Reinicie o drone primeiro.' };
    }
    if (this.overheated) {
      return { ok: false, reason: 'Sobreaquecimento (>85 °C)! Desligue e deixe arrefecer o drone.' };
    }
    if (!this.guardsMounted) {
      return {
        ok: false,
        reason: 'Regra de Ouro CTE: monte os 4 protetores de hélices antes de descolar!',
      };
    }
    if (this.battery < SPECS.BATTERY_LOW) {
      return {
        ok: false,
        reason: `Bateria abaixo de ${SPECS.BATTERY_LOW}% (${Math.round(this.battery)}%). Troque a bateria antes de voar.`,
      };
    }
    if (this.isAirborne) {
      return { ok: false, reason: 'O drone já se encontra em voo.' };
    }
    return { ok: true, reason: '' };
  }

  touchSdkActivity() {
    this.lastSdkCommandAt = performance.now();
    this.sdkInactiveSeconds = 0;
  }

  setPower(on) {
    this.poweredOn = Boolean(on);
    if (!this.poweredOn) {
      this.flightState = 'OFF';
      this.sdkMode = false;
      this.propRpm = 0;
      this.velocity = { x: 0, y: 0, z: 0 };
      this.emit('notify', { type: 'info', text: 'Drone desligado. Boa prática entre testes de código!' });
    } else {
      this.flightState = 'IDLE_GROUND';
      this.crashReason = '';
      this.emit('notify', { type: 'ok', text: 'Drone ligado. A verificar sensores inferiores...' });
    }
    this.emit('power', this.poweredOn);
  }

  swapFreshBattery() {
    this.battery = 100;
    this.temperature = Math.min(this.temperature, 32);
    if (this.flightState === 'CRASHED' && this.crashReason.includes('Bateria')) {
      this.flightState = 'IDLE_GROUND';
      this.crashReason = '';
    }
    this.emit('battery_swapped', this.battery);
    this.emit('notify', { type: 'ok', text: 'Bateria LiPo 1100 mAh substituída (100%, fria).' });
  }

  coolDown() {
    this.temperature = 30;
    if (this.flightState === 'CRASHED' && this.crashReason.includes('Sobreaquecimento')) {
      this.flightState = 'IDLE_GROUND';
      this.crashReason = '';
    }
    this.emit('cooled', this.temperature);
    this.emit('notify', { type: 'ok', text: 'Drone arrefecido para 30 °C e pronto a operar.' });
  }
}
