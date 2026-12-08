// ============================================================================
// Editor Visual de Blocos (Estilo Mind+) — Com Desenhador 8×8 e Gerador Python
// ============================================================================

import { BLOCK_TEMPLATES } from '../config.js';
import { MATRIX_ICONS } from './LedMatrix8x8.js';

const PALETTE_ITEMS = [
  { cat: 'ctrl', type: 'command', label: 'Ativar SDK', defaults: {} },
  { cat: 'ctrl', type: 'repeat_start', label: 'Repetir N×', defaults: { times: 4 } },
  { cat: 'ctrl', type: 'repeat_end', label: 'Fim Repetir', defaults: {} },
  { cat: 'ctrl', type: 'wait', label: 'Esperar (s)', defaults: { seconds: 1 } },
  { cat: 'ctrl', type: 'if_tof_lt', label: 'Se ToF < cm', defaults: { cm: 50, action: 'warn_land' } },

  { cat: 'flight', type: 'takeoff', label: 'Descolar', defaults: {} },
  { cat: 'flight', type: 'land', label: 'Aterrar', defaults: {} },
  { cat: 'flight', type: 'move', label: 'Mover (cm)', defaults: { dir: 'forward', dist: 50 } },
  { cat: 'flight', type: 'rotate', label: 'Rodar (°)', defaults: { dir: 'cw', deg: 90 } },
  { cat: 'flight', type: 'flip', label: 'Flip 360°', defaults: { dir: 'f' } },

  { cat: 'esp', type: 'ext_led', label: 'LED RGB', defaults: { r: 18, g: 135, b: 111 } },
  { cat: 'esp', type: 'ext_mled_text', label: '8×8 Texto', defaults: { dir: 'l', color: 'b', speed: 2, text: 'CTE' } },
  { cat: 'esp', type: 'ext_mled_icon', label: '8×8 Ícone', defaults: { icon: 'smile' } },
  { cat: 'esp', type: 'ext_mled_grid', label: '8×8 Desenhar', defaults: { grid: MATRIX_ICONS.heart } },

  { cat: 'pads', type: 'mon', label: 'Ativar Pads', defaults: {} },
  { cat: 'pads', type: 'go_pad', label: 'Ir para Pad', defaults: { pad: 'm2', height: 80, speed: 45 } },
];

const DIR_LABELS = {
  forward: 'Avançar',
  back: 'Recuar',
  left: 'Esquerda',
  right: 'Direita',
  up: 'Subir',
  down: 'Descer',
};

const ICON_LABELS = {
  smile: 'Sorriso',
  heart: 'Coração',
  arrow_up: 'Seta Cima',
  check: 'Certo ✓',
  cross: 'Cruz ✕',
  drone: 'Drone TT',
};

function rgbToHex(r, g, b) {
  const h = (n) => Math.max(0, Math.min(255, Number(n) || 0)).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
  if (!m) return { r: 18, g: 135, b: 111 };
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

export class BlockEditor {
  constructor(state, sdkParser, callbacks = {}) {
    this.state = state;
    this.sdk = sdkParser;
    this.callbacks = callbacks;

    this.blocks = structuredClone(BLOCK_TEMPLATES.choreography.blocks);
    this.isRunning = false;
    this._abortFlag = false;
    this.activeIndex = -1;
    this.openGridEditorIndex = -1;

    this.paletteEl = document.getElementById('block-palette');
    this.workspaceEl = document.getElementById('block-workspace');
    this.templateSel = document.getElementById('block-template-select');
    this.pythonPreviewEl = document.getElementById('block-python-preview');
    this.runBtn = document.getElementById('btn-blocks-run');
    this.stopBtn = document.getElementById('btn-blocks-stop');

    this._initUI();
    this.render();
  }

  _initUI() {
    if (this.paletteEl) {
      this.paletteEl.innerHTML = '';
      for (const item of PALETTE_ITEMS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `palette-chip cat-${item.cat}`;
        btn.textContent = `+ ${item.label}`;
        btn.addEventListener('click', () => this.addBlock(item.type));
        this.paletteEl.appendChild(btn);
      }
    }

    if (this.templateSel) {
      this.templateSel.innerHTML = '<option value="">Carregar exemplo...</option>';
      for (const [key, tpl] of Object.entries(BLOCK_TEMPLATES)) {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = tpl.name;
        this.templateSel.appendChild(opt);
      }
      this.templateSel.addEventListener('change', () => {
        const key = this.templateSel.value;
        if (key && BLOCK_TEMPLATES[key]) {
          this.blocks = structuredClone(BLOCK_TEMPLATES[key].blocks);
          this.openGridEditorIndex = -1;
          this.render();
        }
        this.templateSel.value = '';
      });
    }

    this.runBtn?.addEventListener('click', () => this.run());
    this.stopBtn?.addEventListener('click', () => this.stop());

    document.getElementById('btn-blocks-clear')?.addEventListener('click', () => {
      if (this.isRunning) return;
      this.blocks = [];
      this.openGridEditorIndex = -1;
      this.render();
    });

    document.getElementById('btn-blocks-to-python')?.addEventListener('click', () => {
      const pyCode = this.generatePython();
      this.callbacks.onSendToPython?.(pyCode);
    });
  }

  addBlock(type) {
    const def = PALETTE_ITEMS.find((p) => p.type === type);
    if (!def) return;
    const newBlock = { type, ...structuredClone(def.defaults) };
    this.blocks.push(newBlock);
    if (type === 'repeat_start') {
      this.blocks.push({ type: 'repeat_end' });
    }
    this.render();
  }

  _categoryFor(type) {
    const def = PALETTE_ITEMS.find((p) => p.type === type);
    return def ? def.cat : 'ctrl';
  }

  render() {
    if (!this.workspaceEl) return;
    this.workspaceEl.innerHTML = '';

    if (this.blocks.length === 0) {
      this.workspaceEl.innerHTML =
        '<div class="empty-hint">Clique nos blocos acima para construir o programa de voo.</div>';
      this._updatePythonPreview();
      return;
    }

    let indent = 0;
    this.blocks.forEach((blk, idx) => {
      if (blk.type === 'repeat_end') {
        indent = Math.max(0, indent - 1);
      }

      const row = document.createElement('div');
      row.className = `blk-item cat-${this._categoryFor(blk.type)}`;
      if (idx === this.activeIndex) row.classList.add('running');
      row.style.marginLeft = `${indent * 16}px`;

      const content = document.createElement('div');
      content.className = 'blk-body';
      content.appendChild(this._buildBlockInputs(blk, idx));
      row.appendChild(content);

      const actions = document.createElement('div');
      actions.className = 'blk-actions';
      actions.innerHTML = `
        <button type="button" title="Mover para cima" data-act="up">↑</button>
        <button type="button" title="Mover para baixo" data-act="down">↓</button>
        <button type="button" title="Remover bloco" data-act="del">×</button>
      `;
      actions.addEventListener('click', (e) => {
        const act = e.target?.dataset?.act;
        if (!act || this.isRunning) return;
        if (act === 'up' && idx > 0) {
          [this.blocks[idx - 1], this.blocks[idx]] = [this.blocks[idx], this.blocks[idx - 1]];
        } else if (act === 'down' && idx < this.blocks.length - 1) {
          [this.blocks[idx + 1], this.blocks[idx]] = [this.blocks[idx], this.blocks[idx + 1]];
        } else if (act === 'del') {
          this.blocks.splice(idx, 1);
          if (this.openGridEditorIndex === idx) this.openGridEditorIndex = -1;
        }
        this.render();
      });
      row.appendChild(actions);

      this.workspaceEl.appendChild(row);

      // Editor visual clicável 8×8 aberto inline abaixo do bloco
      if (blk.type === 'ext_mled_grid' && this.openGridEditorIndex === idx) {
        this.workspaceEl.appendChild(this._buildGridPainter(blk, indent));
      }

      if (blk.type === 'repeat_start') {
        indent++;
      }
    });

    this._updatePythonPreview();
  }

  _buildBlockInputs(blk, idx) {
    const wrap = document.createElement('div');
    wrap.className = 'blk-fields';

    const span = (txt) => {
      const s = document.createElement('span');
      s.textContent = txt;
      return s;
    };

    const numInput = (val, min, max, step, onChange) => {
      const i = document.createElement('input');
      i.type = 'number';
      i.value = val;
      i.min = min;
      i.max = max;
      i.step = step;
      i.className = 'blk-num';
      i.addEventListener('change', () => {
        onChange(Number(i.value));
        this._updatePythonPreview();
      });
      return i;
    };

    const selInput = (options, current, onChange) => {
      const s = document.createElement('select');
      s.className = 'blk-sel';
      for (const [v, label] of options) {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = label;
        if (v === current) o.selected = true;
        s.appendChild(o);
      }
      s.addEventListener('change', () => {
        onChange(s.value);
        this._updatePythonPreview();
      });
      return s;
    };

    switch (blk.type) {
      case 'command':
        wrap.append(span('Ativar SDK 3.0 (command)'));
        break;
      case 'takeoff':
        wrap.append(span('Descolar (takeoff)'));
        break;
      case 'land':
        wrap.append(span('Aterrar suavemente (land)'));
        break;
      case 'mon':
        wrap.append(span('Ativar Mission Pads (mon)'));
        break;
      case 'repeat_start':
        wrap.append(
          span('Repetir'),
          numInput(blk.times, 1, 20, 1, (v) => (blk.times = Math.max(1, Math.min(20, Math.round(v))))),
          span('vezes {')
        );
        break;
      case 'repeat_end':
        wrap.append(span('} Fim de Repetir'));
        break;
      case 'wait':
        wrap.append(
          span('Esperar'),
          numInput(blk.seconds, 0.2, 10, 0.2, (v) => (blk.seconds = Math.max(0.1, Math.min(10, v)))),
          span('s')
        );
        break;
      case 'move':
        wrap.append(
          selInput(Object.entries(DIR_LABELS), blk.dir, (v) => (blk.dir = v)),
          numInput(blk.dist, 20, 200, 10, (v) => (blk.dist = Math.max(20, Math.min(200, Math.round(v))))),
          span('cm')
        );
        break;
      case 'rotate':
        wrap.append(
          span('Rodar'),
          selInput([['cw', 'Direita ↻'], ['ccw', 'Esquerda ↺']], blk.dir, (v) => (blk.dir = v)),
          numInput(blk.deg, 15, 360, 15, (v) => (blk.deg = Math.max(1, Math.min(360, Math.round(v))))),
          span('°')
        );
        break;
      case 'flip':
        wrap.append(
          span('Flip'),
          selInput(
            [['f', 'Frente'], ['b', 'Trás'], ['l', 'Esquerda'], ['r', 'Direita']],
            blk.dir,
            (v) => (blk.dir = v)
          )
        );
        break;
      case 'ext_led': {
        const picker = document.createElement('input');
        picker.type = 'color';
        picker.className = 'blk-color';
        picker.value = rgbToHex(blk.r, blk.g, blk.b);
        picker.addEventListener('input', () => {
          const rgb = hexToRgb(picker.value);
          blk.r = rgb.r;
          blk.g = rgb.g;
          blk.b = rgb.b;
          this._updatePythonPreview();
        });
        wrap.append(span('LED RGB'), picker);
        break;
      }
      case 'ext_mled_text': {
        const txt = document.createElement('input');
        txt.type = 'text';
        txt.maxLength = 12;
        txt.value = blk.text || 'CTE';
        txt.className = 'blk-txt';
        txt.addEventListener('input', () => {
          blk.text = txt.value.toUpperCase();
          this._updatePythonPreview();
        });
        wrap.append(
          span('8×8 Texto'),
          txt,
          selInput([['b', 'Azul'], ['r', 'Verm.'], ['p', 'Roxo']], blk.color, (v) => (blk.color = v)),
          selInput([['l', '←'], ['r', '→'], ['u', '↑'], ['d', '↓']], blk.dir, (v) => (blk.dir = v))
        );
        break;
      }
      case 'ext_mled_icon':
        wrap.append(
          span('8×8 Ícone'),
          selInput(Object.entries(ICON_LABELS), blk.icon, (v) => (blk.icon = v))
        );
        break;
      case 'ext_mled_grid': {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'blk-inline-btn';
        btn.textContent = this.openGridEditorIndex === idx ? 'Fechar grelha 8×8' : 'Desenhar 8×8';
        btn.addEventListener('click', () => {
          this.openGridEditorIndex = this.openGridEditorIndex === idx ? -1 : idx;
          this.render();
        });
        wrap.append(span('8×8 Personalizado'), btn);
        break;
      }
      case 'if_tof_lt':
        wrap.append(
          span('Se ToF <'),
          numInput(blk.cm, 15, 115, 5, (v) => (blk.cm = Math.max(15, Math.min(115, Math.round(v))))),
          span('cm → LED Verm. + Aterrar')
        );
        break;
      case 'go_pad':
        wrap.append(
          span('Ir para'),
          selInput([['m1', 'm1'], ['m2', 'm2'], ['m3', 'm3'], ['m4', 'm4']], blk.pad, (v) => (blk.pad = v)),
          span('alt.'),
          numInput(blk.height, 40, 150, 10, (v) => (blk.height = Math.max(40, Math.min(150, Math.round(v))))),
          span('cm')
        );
        break;
      default:
        wrap.append(span(blk.type));
    }

    return wrap;
  }

  _buildGridPainter(blk, indent) {
    const panel = document.createElement('div');
    panel.className = 'matrix-painter';
    panel.style.marginLeft = `${indent * 16}px`;

    const chars = Array.from((blk.grid || '').padEnd(64, '0').slice(0, 64));
    const cycle = ['0', 'r', 'b', 'p'];

    const info = document.createElement('div');
    info.className = 'matrix-painter-head';
    info.innerHTML = '<span>Clique nos LEDs (Apagado → Verm. → Azul → Roxo)</span>';

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.textContent = 'Limpar';
    clearBtn.addEventListener('click', () => {
      blk.grid = '0'.repeat(64);
      this.render();
    });
    info.appendChild(clearBtn);
    panel.appendChild(info);

    const gridEl = document.createElement('div');
    gridEl.className = 'matrix-painter-grid';
    chars.forEach((ch, i) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `mp-cell mp-${ch}`;
      cell.addEventListener('click', () => {
        const next = cycle[(cycle.indexOf(chars[i]) + 1) % cycle.length];
        chars[i] = next;
        blk.grid = chars.join('');
        cell.className = `mp-cell mp-${next}`;
        this._updatePythonPreview();
      });
      gridEl.appendChild(cell);
    });
    panel.appendChild(gridEl);
    return panel;
  }

  generatePython() {
    const lines = [
      'from djitellopy import Tello',
      'import time',
      '',
      'tello = Tello()',
      'tello.connect()',
      '',
      'try:',
    ];

    let ind = 1;
    const pad = () => '    '.repeat(ind);

    for (const blk of this.blocks) {
      if (blk.type === 'repeat_end') {
        ind = Math.max(1, ind - 1);
        continue;
      }
      switch (blk.type) {
        case 'command':
          lines.push(`${pad()}# SDK 3.0 ativado via tello.connect()`);
          break;
        case 'takeoff':
          lines.push(`${pad()}tello.takeoff()`);
          break;
        case 'land':
          lines.push(`${pad()}tello.land()`);
          break;
        case 'move':
          lines.push(`${pad()}tello.move_${blk.dir}(${blk.dist})`);
          break;
        case 'rotate':
          lines.push(
            `${pad()}tello.${blk.dir === 'cw' ? 'rotate_clockwise' : 'rotate_counter_clockwise'}(${blk.deg})`
          );
          break;
        case 'flip':
          lines.push(`${pad()}tello.flip("${blk.dir}")`);
          break;
        case 'wait':
          lines.push(`${pad()}time.sleep(${blk.seconds})`);
          break;
        case 'repeat_start':
          lines.push(`${pad()}for _ in range(${blk.times}):`);
          ind++;
          break;
        case 'ext_led':
          lines.push(`${pad()}tello.send_command_with_return("EXT led ${blk.r} ${blk.g} ${blk.b}")`);
          break;
        case 'ext_mled_text':
          lines.push(
            `${pad()}tello.send_command_with_return("EXT mled ${blk.dir} ${blk.color} ${blk.speed || 2} ${blk.text || 'CTE'}")`
          );
          break;
        case 'ext_mled_icon': {
          const pat = MATRIX_ICONS[blk.icon] || MATRIX_ICONS.smile;
          lines.push(`${pad()}tello.send_command_with_return("EXT mled g ${pat}")`);
          break;
        }
        case 'ext_mled_grid':
          lines.push(`${pad()}tello.send_command_with_return("EXT mled g ${blk.grid || '0'.repeat(64)}")`);
          break;
        case 'mon':
          lines.push(`${pad()}tello.send_command_with_return("mon")`);
          break;
        case 'go_pad':
          lines.push(
            `${pad()}tello.send_command_with_return("go 0 0 ${blk.height} ${blk.speed || 45} ${blk.pad}")`
          );
          break;
        case 'if_tof_lt':
          lines.push(`${pad()}dist = int(tello.send_command_with_return("EXT tof?"))`);
          lines.push(`${pad()}if dist < ${blk.cm * 10}:`);
          lines.push(`${pad()}    tello.send_command_with_return("EXT led 255 30 30")`);
          lines.push(`${pad()}    tello.land()`);
          lines.push(`${pad()}    break`);
          break;
      }
    }

    lines.push('finally:');
    lines.push('    tello.land()');
    return lines.join('\n');
  }

  _updatePythonPreview() {
    if (this.pythonPreviewEl) {
      this.pythonPreviewEl.textContent = this.generatePython();
    }
  }

  stop() {
    this._abortFlag = true;
    this.sdk.abort();
  }

  async _sleep(seconds) {
    const ms = Math.max(50, seconds * 1000);
    const start = performance.now();
    while (performance.now() - start < ms) {
      if (this._abortFlag) return;
      await new Promise((r) => setTimeout(r, 40));
    }
  }

  async run() {
    if (this.isRunning || this.blocks.length === 0) return;
    this.isRunning = true;
    this._abortFlag = false;
    this.sdk.resetAbort();
    this._setRunningUI(true);

    this.state.emit('blocks_run_start');

    // Construir mapa de saltos repeat_start <-> repeat_end
    const loopStack = [];
    const endToStart = new Map();
    const startToEnd = new Map();
    this.blocks.forEach((b, i) => {
      if (b.type === 'repeat_start') loopStack.push(i);
      else if (b.type === 'repeat_end' && loopStack.length > 0) {
        const sIdx = loopStack.pop();
        endToStart.set(i, sIdx);
        startToEnd.set(sIdx, i);
      }
    });

    const loopCounters = new Map();

    try {
      let i = 0;
      while (i < this.blocks.length && !this._abortFlag) {
        const blk = this.blocks[i];
        this.activeIndex = i;
        this.render();

        if (blk.type === 'repeat_start') {
          const remaining = Math.max(1, Number(blk.times) || 1);
          loopCounters.set(i, remaining);
          i++;
          continue;
        }

        if (blk.type === 'repeat_end') {
          const startIdx = endToStart.get(i);
          if (startIdx !== undefined) {
            const left = (loopCounters.get(startIdx) || 1) - 1;
            if (left > 0) {
              loopCounters.set(startIdx, left);
              i = startIdx + 1;
              continue;
            }
          }
          i++;
          continue;
        }

        if (blk.type === 'wait') {
          await this._sleep(blk.seconds || 1);
          i++;
          continue;
        }

        if (blk.type === 'if_tof_lt') {
          const resp = await this.sdk.execute('EXT tof?', 'blocks');
          const mm = parseInt(resp.replace(/[^\d]/g, ''), 10) || 8190;
          if (mm < (blk.cm || 50) * 10) {
            await this.sdk.execute('EXT led 255 30 30', 'blocks');
            await this.sdk.execute('EXT mled s r X', 'blocks');
            await this.sdk.execute('land', 'blocks');
            this.state.emit('notify', {
              type: 'warn',
              text: `Sensor ToF (${mm} mm) detetou obstáculo! Aterragem de proteção concluída.`,
            });
            break;
          }
          i++;
          continue;
        }

        const cmd = this._blockToSdk(blk);
        if (cmd) {
          const resp = await this.sdk.execute(cmd, 'blocks');
          if (resp.startsWith('error:')) {
            this.state.emit('notify', { type: 'danger', text: `Bloco #${i + 1}: ${resp}` });
            break;
          }
        }
        i++;
      }
    } finally {
      this.activeIndex = -1;
      this.isRunning = false;
      this._setRunningUI(false);
      this.render();
      this.state.emit('blocks_run_end');
    }
  }

  _blockToSdk(blk) {
    switch (blk.type) {
      case 'command':
        return 'command';
      case 'takeoff':
        return 'takeoff';
      case 'land':
        return 'land';
      case 'mon':
        return 'mon';
      case 'move':
        return `${blk.dir} ${blk.dist}`;
      case 'rotate':
        return `${blk.dir} ${blk.deg}`;
      case 'flip':
        return `flip ${blk.dir}`;
      case 'ext_led':
        return `EXT led ${blk.r} ${blk.g} ${blk.b}`;
      case 'ext_mled_text':
        return `EXT mled ${blk.dir} ${blk.color} ${blk.speed || 2} ${blk.text || 'CTE'}`;
      case 'ext_mled_icon':
        return `EXT mled g ${MATRIX_ICONS[blk.icon] || MATRIX_ICONS.smile}`;
      case 'ext_mled_grid':
        return `EXT mled g ${blk.grid || '0'.repeat(64)}`;
      case 'go_pad':
        return `go 0 0 ${blk.height} ${blk.speed || 45} ${blk.pad}`;
      default:
        return null;
    }
  }

  _setRunningUI(running) {
    if (this.runBtn) this.runBtn.disabled = running;
    if (this.stopBtn) this.stopBtn.disabled = !running;
  }
}
