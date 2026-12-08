// ============================================================================
// Controlo Manual Modo 2 — Teclado (WASD + Setas), Joysticks Virtuais e Gamepad
// ============================================================================

import { SPECS } from '../config.js';

export class ManualController {
  constructor(state, physics, callbacks = {}) {
    this.state = state;
    this.physics = physics;
    this.callbacks = callbacks;

    this.keys = new Set();
    this.stickLeft = { x: 0, y: 0 };   // x = yaw, y = throttle
    this.stickRight = { x: 0, y: 0 };  // x = roll, y = pitch
    this.gamepadConnected = false;
    this.prevGamepadButtons = [];

    this._bindKeyboard();
    this._bindVirtualSticks();
    this._bindGamepadEvents();
  }

  _isTypingInField(target) {
    if (!target) return false;
    const tag = target.tagName;
    return (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      target.isContentEditable
    );
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (this._isTypingInField(e.target)) return;

      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (!e.repeat) {
        if (code === 'KeyT') {
          this.physics.takeoff();
          return;
        }
        if (code === 'KeyL') {
          this.physics.land();
          return;
        }
        if (code === 'Space') {
          this.physics.emergency();
          return;
        }
        if (code === 'KeyC') {
          this.callbacks.onCycleCamera?.();
          return;
        }
        if (code === 'KeyF') {
          this.physics.flip('f');
          return;
        }
        if (code === 'Digit1') {
          this.setSpeedPreset('slow');
          return;
        }
        if (code === 'Digit2') {
          this.setSpeedPreset('normal');
          return;
        }
        if (code === 'Digit3') {
          this.setSpeedPreset('fast');
          return;
        }
      }

      this.keys.add(code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.stickLeft = { x: 0, y: 0 };
      this.stickRight = { x: 0, y: 0 };
    });
  }

  _bindVirtualSticks() {
    this._setupStick('stick-left', (nx, ny) => {
      this.stickLeft.x = nx;
      this.stickLeft.y = -ny; // cima no ecrã = subir (+1)
    });
    this._setupStick('stick-right', (nx, ny) => {
      this.stickRight.x = nx;
      this.stickRight.y = -ny; // cima no ecrã = avançar (+1)
    });
  }

  _setupStick(baseId, onChange) {
    const base = document.getElementById(baseId);
    if (!base) return;
    const knob = base.querySelector('.stick-knob');
    if (!knob) return;

    let activePointerId = null;

    const updateFromClient = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.38;

      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }

      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      onChange(dx / maxR, dy / maxR);
    };

    const resetStick = () => {
      activePointerId = null;
      base.classList.remove('active');
      knob.style.transform = 'translate(0px, 0px)';
      onChange(0, 0);
    };

    base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      activePointerId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      base.classList.add('active');
      updateFromClient(e.clientX, e.clientY);
    });

    base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId) return;
      updateFromClient(e.clientX, e.clientY);
    });

    base.addEventListener('pointerup', (e) => {
      if (e.pointerId === activePointerId) resetStick();
    });
    base.addEventListener('pointercancel', (e) => {
      if (e.pointerId === activePointerId) resetStick();
    });
  }

  _bindGamepadEvents() {
    window.addEventListener('gamepadconnected', (e) => {
      this.gamepadConnected = true;
      this.state.emit('notify', {
        type: 'ok',
        text: `Comando Gamepad detetado: ${e.gamepad.id.slice(0, 36)}`,
      });
      this.callbacks.onGamepadChange?.(true, e.gamepad.id);
    });
    window.addEventListener('gamepaddisconnected', () => {
      this.gamepadConnected = false;
      this.callbacks.onGamepadChange?.(false, '');
    });
  }

  setSpeedPreset(preset) {
    const val = SPECS.SPEED_PRESETS[preset];
    if (!val) return;
    this.state.speedPreset = preset;
    this.state.speed = val;
    this.callbacks.onSpeedChange?.(preset, val);
  }

  _readGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    const gp = pads && Array.from(pads).find((p) => p && p.connected);
    if (!gp) return null;

    const dz = (v) => (Math.abs(v) < 0.12 ? 0 : v);
    const lx = dz(gp.axes[0] || 0);
    const ly = dz(-(gp.axes[1] || 0));
    const rx = dz(gp.axes[2] || 0);
    const ry = dz(-(gp.axes[3] || 0));

    // Botões: 0 (A/X) Descolar, 1 (B/O) Aterrar, 2 (X) Câmara, 8/9 Emergência
    const pressed = gp.buttons.map((b) => Boolean(b && b.pressed));
    const justPressed = (i) => pressed[i] && !this.prevGamepadButtons[i];

    if (justPressed(0)) this.physics.takeoff();
    if (justPressed(1)) this.physics.land();
    if (justPressed(2)) this.callbacks.onCycleCamera?.();
    if (justPressed(3)) this.physics.flip('f');
    if (justPressed(8) || justPressed(9)) this.physics.emergency();

    this.prevGamepadButtons = pressed;
    return { yaw: lx, throttle: ly, roll: rx, pitch: ry };
  }

  update() {
    let throttle = 0;
    let yaw = 0;
    let pitch = 0;
    let roll = 0;

    // 1. Teclado (Modo 2)
    if (this.keys.has('KeyW')) throttle += 1;
    if (this.keys.has('KeyS')) throttle -= 1;
    if (this.keys.has('KeyD')) yaw += 1;
    if (this.keys.has('KeyA')) yaw -= 1;
    if (this.keys.has('ArrowUp')) pitch += 1;
    if (this.keys.has('ArrowDown')) pitch -= 1;
    if (this.keys.has('ArrowRight')) roll += 1;
    if (this.keys.has('ArrowLeft')) roll -= 1;

    // 2. Joysticks virtuais no ecrã
    throttle += this.stickLeft.y;
    yaw += this.stickLeft.x;
    pitch += this.stickRight.y;
    roll += this.stickRight.x;

    // 3. Gamepad USB / Bluetooth
    const gp = this._readGamepad();
    if (gp) {
      throttle += gp.throttle;
      yaw += gp.yaw;
      pitch += gp.pitch;
      roll += gp.roll;
    }

    // Se o piloto mexer manualmente durante uma ação move/rotate, devolve controlo
    const hasManualInput =
      Math.abs(throttle) > 0.1 ||
      Math.abs(yaw) > 0.1 ||
      Math.abs(pitch) > 0.1 ||
      Math.abs(roll) > 0.1;

    if (
      hasManualInput &&
      this.physics.activeAction &&
      (this.physics.activeAction.type === 'move' || this.physics.activeAction.type === 'rotate')
    ) {
      this.physics.cancelActiveAction('Controlo manual assumido');
    }

    this.physics.setRcInput({ throttle, yaw, pitch, roll });
  }
}
