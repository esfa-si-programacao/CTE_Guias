// ============================================================================
// Interpretador Oficial SDK 3.0 + Extensão ESP32 (DJI RoboMaster TT)
// Simula a porta UDP 8889 (192.168.10.1), devolvendo ok / error / telemetria.
// ============================================================================

import { SPECS } from '../config.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class TelloSDKParser {
  constructor(state, physics, ledMatrix, missionPads) {
    this.state = state;
    this.physics = physics;
    this.ledMatrix = ledMatrix;
    this.missionPads = missionPads;
    this._aborted = false;
    this._logListeners = new Set();
  }

  onLog(cb) {
    this._logListeners.add(cb);
    return () => this._logListeners.delete(cb);
  }

  _log(dir, text, level = 'info') {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    const entry = { ts, dir, text, level };
    for (const cb of this._logListeners) {
      cb(entry);
    }
  }

  abort() {
    this._aborted = true;
    this.physics.cancelActiveAction('Parado pelo utilizador');
  }

  resetAbort() {
    this._aborted = false;
  }

  // Executa um comando SDK 3.0 individual (assíncrono) e devolve resposta textual
  async execute(rawCommand, source = 'sdk') {
    const cmdLine = String(rawCommand || '').trim();
    if (!cmdLine) return 'error: comando vazio';

    this._log('TX', cmdLine, 'tx');

    if (!this.state.poweredOn) {
      const resp = 'error: drone desligado';
      this._log('RX', resp, 'err');
      return resp;
    }

    if (!this.state.wifiConnected) {
      const resp = 'error: sem ligação Wi-Fi (192.168.10.1 inacessível)';
      this._log('RX', resp, 'err');
      return resp;
    }

    const parts = cmdLine.split(/\s+/);
    const cmd = parts[0].toLowerCase();

    // Regra oficial do Tello SDK: enviar "command" primeiro!
    if (cmd === 'command') {
      this.state.sdkMode = true;
      this.state.touchSdkActivity();
      this.state.emit('sdk_command', { cmd, raw: cmdLine, source });
      this._log('RX', 'ok (SDK 3.0 ativo · 192.168.10.1:8889)', 'ok');
      return 'ok';
    }

    if (!this.state.sdkMode) {
      const resp = 'error: envie "command" primeiro para ativar o modo SDK 3.0';
      this._log('RX', resp, 'err');
      this.state.emit('notify', { type: 'warn', text: resp });
      return resp;
    }

    this.state.touchSdkActivity();

    // ---- Comandos de Voo ----
    if (cmd === 'takeoff') {
      const res = await this.physics.takeoff();
      return this._finish(cmd, cmdLine, source, res.ok ? 'ok' : `error: ${res.error}`, res.ok);
    }

    if (cmd === 'land') {
      const res = await this.physics.land();
      return this._finish(cmd, cmdLine, source, res.ok ? 'ok' : `error: ${res.error}`, res.ok);
    }

    if (cmd === 'emergency') {
      await this.physics.emergency();
      return this._finish(cmd, cmdLine, source, 'ok', true);
    }

    if (['forward', 'back', 'left', 'right', 'up', 'down'].includes(cmd)) {
      const dist = Number(parts[1]);
      if (!Number.isFinite(dist) || dist < 20 || dist > 500) {
        return this._finish(
          cmd,
          cmdLine,
          source,
          'error: distância válida entre 20 e 500 cm',
          false
        );
      }
      let f = 0, r = 0, u = 0;
      if (cmd === 'forward') f = dist;
      else if (cmd === 'back') f = -dist;
      else if (cmd === 'right') r = dist;
      else if (cmd === 'left') r = -dist;
      else if (cmd === 'up') u = dist;
      else if (cmd === 'down') u = -dist;

      const res = await this.physics.moveRelative(f, r, u);
      return this._finish(cmd, cmdLine, source, res.ok ? 'ok' : `error: ${res.error}`, res.ok);
    }

    if (cmd === 'cw' || cmd === 'ccw') {
      const deg = Number(parts[1]);
      if (!Number.isFinite(deg) || deg < 1 || deg > 360) {
        return this._finish(cmd, cmdLine, source, 'error: ângulo válido entre 1 e 360°', false);
      }
      const res = await this.physics.rotateDegrees(cmd === 'cw' ? deg : -deg);
      return this._finish(cmd, cmdLine, source, res.ok ? 'ok' : `error: ${res.error}`, res.ok);
    }

    if (cmd === 'flip') {
      const dir = (parts[1] || 'f').toLowerCase();
      if (!['l', 'r', 'f', 'b'].includes(dir)) {
        return this._finish(cmd, cmdLine, source, 'error: direção válida l, r, f ou b', false);
      }
      const res = await this.physics.flip(dir);
      return this._finish(cmd, cmdLine, source, res.ok ? 'ok' : `error: ${res.error}`, res.ok);
    }

    if (cmd === 'speed') {
      const sp = Number(parts[1]);
      if (!Number.isFinite(sp) || sp < 10 || sp > 100) {
        return this._finish(cmd, cmdLine, source, 'error: velocidade válida entre 10 e 100 cm/s', false);
      }
      this.state.speed = sp / 100;
      return this._finish(cmd, cmdLine, source, 'ok', true);
    }

    if (cmd === 'rc') {
      const a = clamp(Number(parts[1]) || 0, -100, 100) / 100;
      const b = clamp(Number(parts[2]) || 0, -100, 100) / 100;
      const c = clamp(Number(parts[3]) || 0, -100, 100) / 100;
      const d = clamp(Number(parts[4]) || 0, -100, 100) / 100;
      this.physics.setRcInput({ roll: a, pitch: b, throttle: c, yaw: d });
      return this._finish(cmd, cmdLine, source, 'ok', true);
    }

    // ---- Mission Pads ----
    if (cmd === 'mon') {
      this.state.missionPadEnabled = true;
      this.state.emit('mon_changed', true);
      return this._finish(cmd, cmdLine, source, 'ok', true);
    }

    if (cmd === 'moff') {
      this.state.missionPadEnabled = false;
      this.state.emit('mon_changed', false);
      return this._finish(cmd, cmdLine, source, 'ok', true);
    }

    if (cmd === 'mdirection') {
      const dir = Number(parts[1]);
      if (![0, 1, 2].includes(dir)) {
        return this._finish(cmd, cmdLine, source, 'error: mdirection aceita 0, 1 ou 2', false);
      }
      this.state.missionPadDirection = dir;
      return this._finish(cmd, cmdLine, source, 'ok', true);
    }

    if (cmd === 'go') {
      // go x y z speed [mN]
      const xCm = Number(parts[1]);
      const yCm = Number(parts[2]);
      const zCm = Number(parts[3]);
      const speedCms = Number(parts[4]) || 50;
      const padArg = parts[5] ? parts[5].toLowerCase() : null;

      if (![xCm, yCm, zCm].every(Number.isFinite)) {
        return this._finish(cmd, cmdLine, source, 'error: sintaxe go x y z speed [m1..m4]', false);
      }

      if (padArg && /^m\d+$/.test(padArg)) {
        if (!this.state.missionPadEnabled) {
          return this._finish(cmd, cmdLine, source, 'error: ative primeiro os Mission Pads com "mon"', false);
        }
        const padId = Number(padArg.slice(1));
        const pad = this.missionPads.getPadById(padId);
        if (!pad) {
          return this._finish(cmd, cmdLine, source, `error: Mission Pad ${padArg} não encontrado no cenário`, false);
        }
        const target = {
          x: pad.x - yCm / 100,
          y: this.physics.groundY + Math.max(0.2, zCm / 100),
          z: pad.z - xCm / 100,
        };
        const res = await this.physics.moveToWorld(target, clamp(speedCms / 100, 0.15, 1.0));
        return this._finish(cmd, cmdLine, source, res.ok ? 'ok' : `error: ${res.error}`, res.ok);
      } else {
        const res = await this.physics.moveRelative(xCm, -yCm, zCm, speedCms);
        return this._finish(cmd, cmdLine, source, res.ok ? 'ok' : `error: ${res.error}`, res.ok);
      }
    }

    if (cmd === 'jump') {
      // jump x y z speed yaw m1 m2
      const xCm = Number(parts[1]);
      const yCm = Number(parts[2]);
      const zCm = Number(parts[3]);
      const speedCms = Number(parts[4]) || 50;
      const yawDeg = Number(parts[5]) || 0;
      const pad2Arg = (parts[7] || '').toLowerCase();

      if (!this.state.missionPadEnabled) {
        return this._finish(cmd, cmdLine, source, 'error: ative primeiro os Mission Pads com "mon"', false);
      }
      if (!/^m\d+$/.test(pad2Arg)) {
        return this._finish(cmd, cmdLine, source, 'error: sintaxe jump x y z speed yaw m1 m2', false);
      }
      const pad2 = this.missionPads.getPadById(Number(pad2Arg.slice(1)));
      if (!pad2) {
        return this._finish(cmd, cmdLine, source, `error: Mission Pad ${pad2Arg} não existe neste cenário`, false);
      }
      const target = {
        x: pad2.x - (yCm || 0) / 100,
        y: this.physics.groundY + Math.max(0.3, (zCm || 80) / 100),
        z: pad2.z - (xCm || 0) / 100,
      };
      const res = await this.physics.moveToWorld(target, clamp(speedCms / 100, 0.15, 1.0));
      if (res.ok && yawDeg !== 0) {
        await this.physics.rotateDegrees(yawDeg);
      }
      return this._finish(cmd, cmdLine, source, res.ok ? 'ok' : `error: ${res.error}`, res.ok);
    }

    // ---- Consultas de Telemetria ----
    if (cmd === 'battery?') {
      return this._finish(cmd, cmdLine, source, `${Math.round(this.state.battery)}`, true);
    }
    if (cmd === 'height?') {
      return this._finish(cmd, cmdLine, source, `${this.state.altitudeCm}cm`, true);
    }
    if (cmd === 'time?') {
      return this._finish(cmd, cmdLine, source, `${Math.round(this.state.flightTime)}s`, true);
    }
    if (cmd === 'temp?') {
      const t = Math.round(this.state.temperature);
      return this._finish(cmd, cmdLine, source, `${t}~${t + 2}C`, true);
    }
    if (cmd === 'speed?') {
      return this._finish(cmd, cmdLine, source, `${Math.round(this.state.speed * 100)}`, true);
    }
    if (cmd === 'tof?') {
      return this._finish(cmd, cmdLine, source, `${this.state.tofMm}mm`, true);
    }
    if (cmd === 'sdk?') {
      return this._finish(cmd, cmdLine, source, '30', true);
    }

    // ---- Extensão Open-Source ESP32 (EXT ...) ----
    if (cmd === 'ext') {
      return this._handleExt(parts.slice(1), cmdLine, source);
    }

    return this._finish(cmd, cmdLine, source, `error: comando desconhecido "${cmd}"`, false);
  }

  _handleExt(args, raw, source) {
    if (!this.state.esp32Connected) {
      const resp = 'error: módulo ESP32 desligado ou cabo micro-USB solto';
      this.state.emit('notify', { type: 'warn', text: resp });
      return this._finish('ext', raw, source, resp, false);
    }

    const sub = (args[0] || '').toLowerCase();

    // EXT tof?
    if (sub === 'tof?') {
      const val = this.state.tofOutOfRange ? 8190 : this.state.tofMm;
      this.state.emit('tof_queried', { mm: val, source });
      return this._finish('ext_tof', raw, source, `tof ${val}`, true);
    }

    // EXT led r g b | EXT led br t r g b
    if (sub === 'led') {
      if ((args[1] || '').toLowerCase() === 'br') {
        const period = clamp(Number(args[2]) || 2, 0.4, 10);
        const r = clamp(Number(args[3]) || 0, 0, 255);
        const g = clamp(Number(args[4]) || 0, 0, 255);
        const b = clamp(Number(args[5]) || 0, 0, 255);
        this.state.ledRgb = { r, g, b, breathing: true, breathPeriod: period };
        this.state.emit('ext_led', { r, g, b, breathing: true, source });
        return this._finish('ext_led', raw, source, 'led ok', true);
      }

      const r = Number(args[1]);
      const g = Number(args[2]);
      const b = Number(args[3]);
      if (![r, g, b].every(Number.isFinite)) {
        return this._finish('ext_led', raw, source, 'error: sintaxe EXT led r g b (0–255)', false);
      }
      this.state.ledRgb = {
        r: clamp(r, 0, 255),
        g: clamp(g, 0, 255),
        b: clamp(b, 0, 255),
        breathing: false,
        breathPeriod: 2,
      };
      this.state.emit('ext_led', { ...this.state.ledRgb, source });
      return this._finish('ext_led', raw, source, 'led ok', true);
    }

    // EXT mled ...
    if (sub === 'mled') {
      const mode = (args[1] || '').toLowerCase();
      if (mode === 'clear' || mode === 'off') {
        this.ledMatrix.clear();
        this.state.emit('ext_mled', { mode: 'clear', source });
        return this._finish('ext_mled', raw, source, 'matrix ok', true);
      }

      if (mode === 'g') {
        const pattern = args[2] || '';
        this.ledMatrix.setGrid(pattern);
        this.state.emit('ext_mled', { mode: 'g', pattern, source });
        return this._finish('ext_mled', raw, source, 'matrix ok', true);
      }

      if (mode === 's') {
        const color = (args[2] || 'b').toLowerCase();
        const ch = args[3] || ' ';
        this.ledMatrix.setChar(color, ch[0]);
        this.state.emit('ext_mled', { mode: 's', color, ch, source });
        return this._finish('ext_mled', raw, source, 'matrix ok', true);
      }

      if (['l', 'r', 'u', 'd'].includes(mode)) {
        const color = (args[2] || 'b').toLowerCase();
        const speed = Number(args[3]) || 1.5;
        const text = args.slice(4).join(' ') || 'CTE';
        this.ledMatrix.scrollText(mode, color, speed, text);
        this.state.emit('ext_mled', { mode, color, speed, text, source });
        return this._finish('ext_mled', raw, source, 'matrix ok', true);
      }

      return this._finish(
        'ext_mled',
        raw,
        source,
        'error: use EXT mled l|r|u|d r|b|p vel texto · ou g <64chars> · ou s r|b|p char',
        false
      );
    }

    return this._finish('ext', raw, source, `error: subcomando EXT desconhecido "${sub}"`, false);
  }

  _finish(cmd, raw, source, response, ok) {
    this._log('RX', response, ok ? 'ok' : 'err');
    if (ok) {
      this.state.emit('sdk_command', { cmd, raw, source, response });
    }
    return response;
  }
}
