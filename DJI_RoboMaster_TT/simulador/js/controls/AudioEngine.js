// ============================================================================
// Motor de Áudio Sintetizado (Web Audio API) — Som das Hélices e Alertas
// Sem ficheiros MP3 externos; respeita políticas de autoplay e permite mute.
// ============================================================================

export class AudioEngine {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this.oscMain = null;
    this.oscHarm = null;
    this.rotorGain = null;
  }

  _initContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();

    // Zumbido suave proporcional à velocidade das hélices
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.6;

    this.rotorGain = this.ctx.createGain();
    this.rotorGain.gain.value = 0;

    this.oscMain = this.ctx.createOscillator();
    this.oscMain.type = 'sawtooth';
    this.oscMain.frequency.value = 140;

    this.oscHarm = this.ctx.createOscillator();
    this.oscHarm.type = 'triangle';
    this.oscHarm.frequency.value = 285;

    this.oscMain.connect(filter);
    this.oscHarm.connect(filter);
    filter.connect(this.rotorGain);
    this.rotorGain.connect(this.ctx.destination);

    this.oscMain.start();
    this.oscHarm.start();
    return true;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      if (this._initContext() && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.playTone(660, 0.08, 0.06);
    } else if (this.rotorGain && this.ctx) {
      this.rotorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    return this.enabled;
  }

  update(state) {
    if (!this.enabled || !this.ctx || !this.rotorGain) return;
    const now = this.ctx.currentTime;
    const rpm = state.poweredOn ? state.propRpm : 0;

    if (rpm > 0.05) {
      const speedMag = Math.hypot(state.velocity.x, state.velocity.y, state.velocity.z);
      const baseFreq = 125 + rpm * 105 + speedMag * 28;
      this.oscMain.frequency.setTargetAtTime(baseFreq, now, 0.06);
      this.oscHarm.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.06);
      this.rotorGain.gain.setTargetAtTime(0.032 * rpm, now, 0.08);
    } else {
      this.rotorGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  playTone(freq = 520, duration = 0.12, volume = 0.07) {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = volume;
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      const now = this.ctx.currentTime;
      osc.start(now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignora erros caso o contexto esteja suspenso
    }
  }

  playSuccess() {
    if (!this.enabled) return;
    this.playTone(587, 0.1, 0.07);
    setTimeout(() => this.playTone(880, 0.16, 0.07), 110);
  }

  playWarn() {
    if (!this.enabled) return;
    this.playTone(320, 0.14, 0.07);
  }
}
