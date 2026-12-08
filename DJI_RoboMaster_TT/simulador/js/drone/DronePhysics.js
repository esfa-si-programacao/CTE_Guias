// ============================================================================
// Motor de Física 6-DOF, Bateria, Gestão Térmica, Colisões e Ações Autónomas
// ============================================================================

import { SPECS } from '../config.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(rad) {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class DronePhysics {
  constructor(state, obstacles) {
    this.state = state;
    this.obstacles = obstacles;

    // Ação autónoma em curso (takeoff, land, move, rotate, flip)
    this.activeAction = null;
    this.takeoffTimer = 0;
    this.lastWallWarnAt = 0;
    this.lastLowBatWarn = false;
    this.lastHeatWarn = false;

    // Entrada RC contínua (manual ou comando SDK rc)
    this.rcInput = { throttle: 0, yaw: 0, pitch: 0, roll: 0 };
  }

  get groundY() {
    return SPECS.GROUND_Y * this.state.visualScale;
  }

  get droneRadius() {
    return 0.082 * this.state.visualScale;
  }

  setRcInput(rc) {
    this.rcInput.throttle = clamp(rc.throttle || 0, -1, 1);
    this.rcInput.yaw = clamp(rc.yaw || 0, -1, 1);
    this.rcInput.pitch = clamp(rc.pitch || 0, -1, 1);
    this.rcInput.roll = clamp(rc.roll || 0, -1, 1);
  }

  cancelActiveAction(reason = 'cancelled') {
    if (this.activeAction) {
      const resolve = this.activeAction.resolve;
      this.activeAction = null;
      if (resolve) resolve({ ok: false, error: reason });
    }
  }

  // ---- Ações de Alto Nível (devolvem Promise para SDK / Blocos / Python) ----

  takeoff() {
    const check = this.state.canTakeoff();
    if (!check.ok) {
      this.state.emit('notify', { type: 'warn', text: check.reason });
      return Promise.resolve({ ok: false, error: check.reason });
    }

    this.cancelActiveAction('override');
    this.state.flightState = 'TAKING_OFF';
    this.takeoffTimer = 0;
    this.state.emit('takeoff_start');

    const targetY = this.groundY + SPECS.TAKEOFF_HEIGHT;
    return new Promise((resolve) => {
      this.activeAction = { type: 'takeoff', targetY, resolve };
    });
  }

  land() {
    if (!this.state.isAirborne) {
      return Promise.resolve({ ok: true });
    }
    this.cancelActiveAction('override');
    this.state.flightState = 'LANDING';
    this.state.emit('land_start');
    return new Promise((resolve) => {
      this.activeAction = { type: 'land', resolve };
    });
  }

  emergency() {
    this.cancelActiveAction('emergency');
    this.state.propRpm = 0;
    if (this.state.isAirborne) {
      this.state.flightState = 'EMERGENCY';
      this.state.emit('notify', {
        type: 'danger',
        text: 'EMERGÊNCIA! Motores cortados no ar — queda livre. Em voo normal use sempre "land".',
      });
    } else if (this.state.poweredOn) {
      this.state.flightState = 'IDLE_GROUND';
      this.state.emit('notify', { type: 'warn', text: 'Paragem de emergência acionada no solo.' });
    }
    this.state.emit('emergency');
    return Promise.resolve({ ok: true });
  }

  // Movimento relativo no referencial local do drone (cm)
  moveRelative(forwardCm, rightCm, upCm, speedCms = null) {
    if (this.state.flightState !== 'FLYING') {
      return Promise.resolve({ ok: false, error: 'O drone precisa de estar em voo (takeoff).' });
    }
    const f = (forwardCm || 0) / 100;
    const r = (rightCm || 0) / 100;
    const u = (upCm || 0) / 100;

    const sinY = Math.sin(this.state.yaw);
    const cosY = Math.cos(this.state.yaw);

    // Frente = (-sinY, 0, -cosY) | Direita = (cosY, 0, -sinY)
    const dx = -sinY * f + cosY * r;
    const dz = -cosY * f - sinY * r;
    const dy = u;

    const target = {
      x: this.state.position.x + dx,
      y: clamp(this.state.position.y + dy, this.groundY + SPECS.MIN_FLIGHT_H, SPECS.MAX_FLIGHT_H),
      z: this.state.position.z + dz,
    };

    const spd = speedCms ? clamp(speedCms / 100, 0.1, 1.0) : this.state.speed;
    return this.moveToWorld(target, spd);
  }

  moveToWorld(target, speedMs = null) {
    if (this.state.flightState !== 'FLYING') {
      return Promise.resolve({ ok: false, error: 'O drone precisa de estar em voo.' });
    }
    this.cancelActiveAction('override');
    const spd = clamp(speedMs || this.state.speed, 0.12, 1.0);
    return new Promise((resolve) => {
      this.activeAction = {
        type: 'move',
        target: {
          x: clamp(target.x, -(SPECS.ROOM_SIZE / 2 - 0.2), SPECS.ROOM_SIZE / 2 - 0.2),
          y: clamp(target.y, this.groundY + SPECS.MIN_FLIGHT_H, SPECS.MAX_FLIGHT_H),
          z: clamp(target.z, -(SPECS.ROOM_SIZE / 2 - 0.2), SPECS.ROOM_SIZE / 2 - 0.2),
        },
        speed: spd,
        resolve,
      };
    });
  }

  rotateDegrees(deg) {
    if (this.state.flightState !== 'FLYING') {
      return Promise.resolve({ ok: false, error: 'O drone precisa de estar em voo.' });
    }
    this.cancelActiveAction('override');
    // deg > 0 significa CW (diminui yaw); deg < 0 significa CCW (aumenta yaw)
    const totalRad = -(deg * Math.PI) / 180;
    return new Promise((resolve) => {
      this.activeAction = {
        type: 'rotate',
        remainingRad: totalRad,
        resolve,
      };
    });
  }

  flip(dir) {
    if (this.state.flightState !== 'FLYING') {
      return Promise.resolve({ ok: false, error: 'O drone precisa de estar em voo.' });
    }
    const altM = this.state.altitudeCm / 100;
    if (altM < SPECS.FLIP_MIN_HEIGHT) {
      const msg = `Altura insuficiente para flip (${this.state.altitudeCm} cm < 72 cm). Suba primeiro!`;
      this.state.emit('notify', { type: 'warn', text: msg });
      return Promise.resolve({ ok: false, error: msg });
    }
    if (this.state.battery < SPECS.FLIP_MIN_BATTERY) {
      const msg = `Bateria insuficiente para flip (${Math.round(this.state.battery)}% < 50%).`;
      this.state.emit('notify', { type: 'warn', text: msg });
      return Promise.resolve({ ok: false, error: msg });
    }

    const axis = ['f', 'b', 'l', 'r'].includes(dir) ? dir : 'f';
    this.cancelActiveAction('override');
    this.state.flightState = 'FLIPPING';
    this.state.flipAxis = axis;
    this.state.flipProgress = 0;

    return new Promise((resolve) => {
      this.activeAction = {
        type: 'flip',
        axis,
        duration: 0.78,
        elapsed: 0,
        startY: this.state.position.y,
        resolve,
      };
    });
  }

  crash(reason) {
    this.cancelActiveAction(reason);
    this.state.flightState = 'CRASHED';
    this.state.crashReason = reason;
    this.state.propRpm = 0;
    this.state.velocity = { x: 0, y: 0, z: 0 };
    this.state.position.y = this.groundY;
    this.state.emit('crashed', reason);
    this.state.emit('notify', { type: 'danger', text: `Colisão / Erro crítico: ${reason}` });
  }

  // ---- Ciclo de Simulação Física (chamado a cada frame) ----

  update(dt, timeSec) {
    const s = this.state;
    const gY = this.groundY;

    // 1. Gestão de bateria e temperatura
    this._updateBatteryAndThermal(dt);

    // 2. Timeout SDK 3.0 (15 s sem comandos em voo)
    if (s.sdkMode && s.isAirborne) {
      s.sdkInactiveSeconds = (performance.now() - s.lastSdkCommandAt) / 1000;
      if (s.sdkStrictTimeout && s.sdkInactiveSeconds >= SPECS.SDK_TIMEOUT_S && !this.activeAction) {
        s.emit('notify', {
          type: 'warn',
          text: 'Timeout SDK 3.0 (> 15 s sem comandos): aterragem automática de segurança!',
        });
        this.land();
      }
    } else {
      s.sdkInactiveSeconds = 0;
    }

    // 3. Estados desligado / parado / colidido
    if (!s.poweredOn || s.flightState === 'OFF' || s.flightState === 'CRASHED') {
      s.propRpm = Math.max(0, s.propRpm - dt * 3.5);
      s.position.y = Math.max(gY, s.position.y);
      return;
    }

    if (s.flightState === 'IDLE_GROUND') {
      s.position.y = gY;
      s.velocity.x = s.velocity.y = s.velocity.z = 0;
      s.pitch *= Math.max(0, 1 - dt * 10);
      s.roll *= Math.max(0, 1 - dt * 10);
      s.propRpm = Math.max(0, s.propRpm - dt * 2.5);
      return;
    }

    // 4. Queda livre de emergência
    if (s.flightState === 'EMERGENCY') {
      s.velocity.y -= 9.81 * dt;
      s.position.y += s.velocity.y * dt;
      s.position.x += s.velocity.x * dt * 0.5;
      s.position.z += s.velocity.z * dt * 0.5;
      s.roll += dt * 4.5;
      if (s.position.y <= gY) {
        this.crash('Paragem de emergência acionada em voo (queda livre).');
      }
      return;
    }

    // Em voo: acumular tempo e RPM
    s.flightTime += dt;
    s.propRpm = Math.min(1, s.propRpm + dt * 3.5);

    // 5. Descolagem
    if (s.flightState === 'TAKING_OFF') {
      this.takeoffTimer += dt;
      if (s.propsSwapped) {
        s.position.y += 0.16 * dt;
        s.roll += dt * 4.2;
        s.pitch += dt * 2.4;
        if (this.takeoffTimer >= 0.34) {
          this.crash('Hélices A/B trocadas nos braços diagonais! O drone capotou ao descolar.');
        }
        return;
      }

      const targetY = this.activeAction?.targetY || (gY + SPECS.TAKEOFF_HEIGHT);
      const diff = targetY - s.position.y;
      const step = Math.min(diff, 0.85 * dt);
      s.position.y += step;
      if (diff <= 0.015) {
        s.position.y = targetY;
        s.flightState = 'FLYING';
        const act = this.activeAction;
        this.activeAction = null;
        s.emit('takeoff_done');
        act?.resolve?.({ ok: true });
      }
      return;
    }

    // 6. Aterragem suave
    if (s.flightState === 'LANDING') {
      s.velocity.x *= Math.max(0, 1 - dt * 6);
      s.velocity.z *= Math.max(0, 1 - dt * 6);
      s.position.x += s.velocity.x * dt;
      s.position.z += s.velocity.z * dt;
      s.position.y -= 0.52 * dt;
      s.pitch *= Math.max(0, 1 - dt * 8);
      s.roll *= Math.max(0, 1 - dt * 8);

      if (s.position.y <= gY) {
        s.position.y = gY;
        s.velocity = { x: 0, y: 0, z: 0 };
        s.flightState = 'IDLE_GROUND';
        const act = this.activeAction;
        this.activeAction = null;
        s.emit('landed');
        act?.resolve?.({ ok: true });
      }
      return;
    }

    // 7. Flip acrobático 360°
    if (s.flightState === 'FLIPPING' && this.activeAction?.type === 'flip') {
      const act = this.activeAction;
      act.elapsed += dt;
      const t = clamp(act.elapsed / act.duration, 0, 1);
      s.flipProgress = t;
      // Ligeiro salto vertical parabólico durante o flip
      s.position.y = act.startY + Math.sin(t * Math.PI) * 0.16;
      if (t >= 1) {
        s.position.y = act.startY;
        s.flipProgress = 0;
        s.flipAxis = null;
        s.flightState = 'FLYING';
        this.activeAction = null;
        s.emit('flip_done', act.axis);
        act.resolve?.({ ok: true });
      }
      return;
    }

    // 8. Voo Normal (`FLYING`): Ação Autónoma ou Controlo Manual (RC)
    let desiredVx = 0;
    let desiredVy = 0;
    let desiredVz = 0;
    let yawDelta = 0;

    if (this.activeAction && this.activeAction.type === 'move') {
      const t = this.activeAction.target;
      const dx = t.x - s.position.x;
      const dy = t.y - s.position.y;
      const dz = t.z - s.position.z;
      const dist = Math.hypot(dx, dy, dz);

      if (dist <= 0.025) {
        s.position.x = t.x;
        s.position.y = t.y;
        s.position.z = t.z;
        s.velocity = { x: 0, y: 0, z: 0 };
        const act = this.activeAction;
        this.activeAction = null;
        act.resolve?.({ ok: true });
      } else {
        const spd = Math.min(this.activeAction.speed, Math.max(0.18, dist * 3.5));
        desiredVx = (dx / dist) * spd;
        desiredVy = (dy / dist) * spd;
        desiredVz = (dz / dist) * spd;
      }
    } else if (this.activeAction && this.activeAction.type === 'rotate') {
      const rem = this.activeAction.remainingRad;
      const maxStep = SPECS.YAW_RATE_RAD * dt;
      if (Math.abs(rem) <= maxStep) {
        yawDelta = rem;
        const act = this.activeAction;
        this.activeAction = null;
        act.resolve?.({ ok: true });
      } else {
        yawDelta = Math.sign(rem) * maxStep;
        this.activeAction.remainingRad -= yawDelta;
      }
    } else {
      // Controlo manual Modo 2
      const sinY = Math.sin(s.yaw);
      const cosY = Math.cos(s.yaw);
      const spd = s.speed;

      // pitch > 0 = frente (-Z local); roll > 0 = direita (+X local)
      desiredVx = (-sinY * this.rcInput.pitch + cosY * this.rcInput.roll) * spd;
      desiredVz = (-cosY * this.rcInput.pitch - sinY * this.rcInput.roll) * spd;
      desiredVy = this.rcInput.throttle * Math.min(0.75, spd * 1.15);
      yawDelta = -this.rcInput.yaw * SPECS.YAW_RATE_RAD * dt;
    }

    // Aplicar deriva realista se estiver em Modo ATTI (sem posicionamento ótico)
    if (s.inAttiMode) {
      const driftX = Math.sin(timeSec * 0.75) * 0.24 + 0.09;
      const driftZ = Math.cos(timeSec * 0.62) * 0.24 - 0.07;
      desiredVx += driftX;
      desiredVz += driftZ;
    }

    // Amortecimento / Inércia (mais responsivo com VPS ativo, mais escorregadio em ATTI)
    const response = s.inAttiMode ? 2.4 : 7.5;
    const lerp = clamp(dt * response, 0, 1);
    s.velocity.x += (desiredVx - s.velocity.x) * lerp;
    s.velocity.y += (desiredVy - s.velocity.y) * clamp(dt * 8.0, 0, 1);
    s.velocity.z += (desiredVz - s.velocity.z) * lerp;

    s.yaw = normalizeAngle(s.yaw + yawDelta);
    s.yawAccumulatedRad += Math.abs(yawDelta);

    // Integrar posição
    const prevX = s.position.x;
    const prevY = s.position.y;
    const prevZ = s.position.z;

    s.position.x += s.velocity.x * dt;
    s.position.y += s.velocity.y * dt;
    s.position.z += s.velocity.z * dt;

    // Limites verticais (chão e teto)
    if (s.position.y < gY + SPECS.MIN_FLIGHT_H) {
      s.position.y = gY + SPECS.MIN_FLIGHT_H;
      s.velocity.y = Math.max(0, s.velocity.y);
    } else if (s.position.y > SPECS.MAX_FLIGHT_H) {
      s.position.y = SPECS.MAX_FLIGHT_H;
      s.velocity.y = Math.min(0, s.velocity.y);
    }

    // Colisões com paredes e obstáculos
    this._resolveCollisions(prevX, prevY, prevZ);

    // Inclinação visual (pitch/roll) no referencial local do drone
    const sinY = Math.sin(s.yaw);
    const cosY = Math.cos(s.yaw);
    const localForwardV = -sinY * s.velocity.x - cosY * s.velocity.z;
    const localRightV = cosY * s.velocity.x - sinY * s.velocity.z;

    const targetPitch = clamp(-localForwardV * 0.22, -SPECS.MAX_TILT_RAD, SPECS.MAX_TILT_RAD);
    const targetRoll = clamp(-localRightV * 0.22, -SPECS.MAX_TILT_RAD, SPECS.MAX_TILT_RAD);
    s.pitch += (targetPitch - s.pitch) * clamp(dt * 9, 0, 1);
    s.roll += (targetRoll - s.roll) * clamp(dt * 9, 0, 1);

    // Métricas para missões
    s.maxAltitudeReached = Math.max(s.maxAltitudeReached, s.altitudeCm);
    const totalSpeed = Math.hypot(s.velocity.x, s.velocity.y, s.velocity.z);
    if (totalSpeed < 0.14 && s.altitudeCm >= 45) {
      s.hoverAccumulator += dt;
    }
    const safeHalf = SPECS.SAFE_ZONE / 2;
    if (Math.abs(s.position.x) > safeHalf || Math.abs(s.position.z) > safeHalf) {
      s.touchedBoundary = true;
    }
  }

  _resolveCollisions(prevX, prevY, prevZ) {
    const s = this.state;
    const r = this.droneRadius;
    const limit = SPECS.ROOM_SIZE / 2 - r;
    let collided = false;
    const impactSpeed = Math.hypot(s.velocity.x, s.velocity.y, s.velocity.z);

    // Paredes da sala
    if (Math.abs(s.position.x) > limit) {
      s.position.x = Math.sign(s.position.x) * limit;
      s.velocity.x = -s.velocity.x * 0.35;
      collided = true;
    }
    if (Math.abs(s.position.z) > limit) {
      s.position.z = Math.sign(s.position.z) * limit;
      s.velocity.z = -s.velocity.z * 0.35;
      collided = true;
    }

    // Obstáculos AABB do cenário
    for (const box of this.obstacles.colliders) {
      const hitX = s.position.x + r > box.minX && s.position.x - r < box.maxX;
      const hitY = s.position.y + 0.05 > box.minY && s.position.y - 0.04 < box.maxY;
      const hitZ = s.position.z + r > box.minZ && s.position.z - r < box.maxZ;
      if (hitX && hitY && hitZ) {
        s.position.x = prevX;
        s.position.y = prevY;
        s.position.z = prevZ;
        s.velocity.x = -s.velocity.x * 0.3;
        s.velocity.z = -s.velocity.z * 0.3;
        collided = true;
        break;
      }
    }

    if (collided) {
      if (!s.guardsMounted || impactSpeed > 1.35) {
        this.crash(
          !s.guardsMounted
            ? 'Impacto sem protetores de hélices montados!'
            : 'Colisão a alta velocidade contra parede/obstáculo.'
        );
      } else {
        if (this.activeAction?.type === 'move') {
          this.cancelActiveAction('Obstáculo no trajeto');
        }
        const now = performance.now();
        if (now - this.lastWallWarnAt > 2000) {
          this.lastWallWarnAt = now;
          s.emit('notify', {
            type: 'warn',
            text: 'Contacto amortecido pelos protetores de hélices! Mantenha o drone dentro da zona 3×3 m.',
          });
        }
      }
    }
  }

  _updateBatteryAndThermal(dt) {
    const s = this.state;
    const mult = s.batteryDrainMultiplier || 1;

    if (!s.poweredOn) {
      // Desligado arrefece rapidamente
      s.temperature = Math.max(SPECS.TEMP_AMBIENT, s.temperature - 3.2 * dt);
      this.lastHeatWarn = false;
      return;
    }

    if (s.isAirborne) {
      const drain = (100 / SPECS.BATTERY_FLIGHT_SECONDS) * mult * dt;
      s.battery = Math.max(0, s.battery - drain);

      // Hélices em voo arrefecem/estabilizam a temperatura em ~56 °C
      const diff = SPECS.TEMP_FLIGHT_TARGET - s.temperature;
      s.temperature += diff * Math.min(1, dt * 0.35);
    } else if (s.flightState === 'IDLE_GROUND') {
      const drain = (100 / SPECS.BATTERY_IDLE_SECONDS) * mult * dt;
      s.battery = Math.max(0, s.battery - drain);

      // Parado na mesa ligado aquece lentamente (ensina a desligar entre testes!)
      s.temperature = Math.min(90, s.temperature + 0.16 * mult * dt);
    }

    // Alertas de bateria
    if (s.battery < SPECS.BATTERY_LOW && !this.lastLowBatWarn) {
      this.lastLowBatWarn = true;
      s.emit('notify', {
        type: 'warn',
        text: 'Bateria baixa (< 20%, LED vermelho lento)! Aterre e troque a bateria.',
      });
    } else if (s.battery >= SPECS.BATTERY_LOW + 5) {
      this.lastLowBatWarn = false;
    }

    if (s.battery <= SPECS.BATTERY_CRITICAL && s.isAirborne && s.flightState !== 'LANDING') {
      s.emit('notify', {
        type: 'danger',
        text: 'Bateria crítica (≤ 10%)! Aterragem de segurança automática iniciada.',
      });
      this.land();
    }

    // Alertas térmicos
    if (s.temperature >= SPECS.TEMP_WARN && !this.lastHeatWarn) {
      this.lastHeatWarn = true;
      s.emit('notify', {
        type: 'warn',
        text: `Temperatura elevada (${Math.round(s.temperature)} °C)! Regra CTE: desligue o drone entre testes.`,
      });
    } else if (s.temperature < SPECS.TEMP_WARN - 5) {
      this.lastHeatWarn = false;
    }

    if (s.temperature >= SPECS.TEMP_MAX && s.flightState !== 'CRASHED') {
      if (s.isAirborne) {
        this.land();
      }
      s.emit('notify', {
        type: 'danger',
        text: 'Sobreaquecimento (>85 °C · LED vermelho fixo)! Desligue ou arrefeça o drone.',
      });
    }
  }
}
