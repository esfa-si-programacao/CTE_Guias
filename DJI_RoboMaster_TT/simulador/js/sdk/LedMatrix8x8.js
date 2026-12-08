// ============================================================================
// Renderizador da Matriz LED 8×8 do Módulo ESP32 (DJI RoboMaster TT)
// Suporta cores Vermelho (r), Azul (b), Roxo (p), Apagado (0),
// texto em deslocação (l/r/u/d), caractere estático (s) e grelha 64 chars (g).
// ============================================================================

const COLOR_MAP = {
  '0': null,
  '.': null,
  'r': { fill: '#FF3333', glow: 'rgba(255, 51, 51, 0.72)' },
  'b': { fill: '#3B9EFF', glow: 'rgba(59, 158, 255, 0.72)' },
  'p': { fill: '#C056FF', glow: 'rgba(192, 86, 255, 0.72)' },
};

// Fonte bitmap 5×7 compacta (cada linha tem 5 bits)
const FONT_5X7 = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00010', '00100', '00100', '00000', '00100'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
};

export const MATRIX_ICONS = {
  smile:
    '00bbbb00' +
    '0b0000b0' +
    'b0r00r0b' +
    'b000000b' +
    'b0p00p0b' +
    'b00pp00b' +
    '0b0000b0' +
    '00bbbb00',
  heart:
    '00000000' +
    '0rr00rr0' +
    'rrrrrrrr' +
    'rrrrrrrr' +
    '0rrrrrr0' +
    '00rrrr00' +
    '000rr000' +
    '00000000',
  arrow_up:
    '000bb000' +
    '00bbbb00' +
    '0bb00bb0' +
    'bb0bb0bb' +
    '000bb000' +
    '000bb000' +
    '000bb000' +
    '000bb000',
  check:
    '00000000' +
    '0000000b' +
    '000000bb' +
    '00000bb0' +
    'b000bb00' +
    'bb0bb000' +
    '0bbb0000' +
    '00b00000',
  cross:
    'r000000r' +
    '0r0000r0' +
    '00r00r00' +
    '000rr000' +
    '000rr000' +
    '00r00r00' +
    '0r0000r0' +
    'r000000r',
  drone:
    'bb0000bb' +
    'bb0pp0bb' +
    '00pppp00' +
    '0pprrpp0' +
    '0pprrpp0' +
    '00pppp00' +
    'bb0pp0bb' +
    'bb0000bb',
};

function normalizeChar(ch) {
  const upper = ch
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  return FONT_5X7[upper] ? upper : ' ';
}

export class LedMatrix8x8 {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 128;
    this.canvas.height = 128;
    this.ctx = this.canvas.getContext('2d');

    this.grid = new Array(64).fill('0');
    this.powered = true;
    this.dirty = true;

    // Estado de animação scroll
    this.scroll = null;

    // Mostrar ícone inicial subtil "drone" ao arrancar
    this.setGrid(MATRIX_ICONS.drone);
  }

  setPowered(on) {
    if (this.powered !== on) {
      this.powered = on;
      this.dirty = true;
      this._renderCanvas();
    }
  }

  clear() {
    this.scroll = null;
    this.grid.fill('0');
    this.dirty = true;
    this._renderCanvas();
  }

  setGrid(str64) {
    this.scroll = null;
    const clean = String(str64 || '').toLowerCase().replace(/[^rbp0.]/g, '');
    for (let i = 0; i < 64; i++) {
      const ch = clean[i] || '0';
      this.grid[i] = ch === '.' ? '0' : ch;
    }
    this.dirty = true;
    this._renderCanvas();
  }

  setIcon(iconKey) {
    const pattern = MATRIX_ICONS[iconKey] || MATRIX_ICONS.smile;
    this.setGrid(pattern);
  }

  setChar(color, ch) {
    this.scroll = null;
    const col = COLOR_MAP[color] ? color : 'b';
    const glyph = FONT_5X7[normalizeChar(ch || ' ')] || FONT_5X7[' '];
    this.grid.fill('0');
    for (let row = 0; row < 7; row++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[row][c] === '1') {
          this.grid[(row + 1) * 8 + (c + 1)] = col;
        }
      }
    }
    this.dirty = true;
    this._renderCanvas();
  }

  scrollText(dir = 'l', color = 'b', speed = 1.5, text = 'CTE') {
    const col = COLOR_MAP[color] ? color : 'b';
    const cleanText = String(text || 'CTE').trim() || 'CTE';
    const chars = Array.from(cleanText).map(normalizeChar);

    if (dir === 'u' || dir === 'd') {
      // Construir faixa vertical (8 colunas × N linhas)
      const rows = [];
      for (let i = 0; i < 8; i++) rows.push('00000000');
      for (const ch of chars) {
        const glyph = FONT_5X7[ch] || FONT_5X7[' '];
        for (let r = 0; r < 7; r++) {
          rows.push('0' + glyph[r].replace(/1/g, col).replace(/0/g, '0') + '00');
        }
        rows.push('00000000');
      }
      this.scroll = {
        mode: 'vertical',
        dir,
        color: col,
        speed: Math.max(0.5, Math.min(3.5, Number(speed) || 1.5)),
        strip: rows,
        offset: dir === 'u' ? 0 : Math.max(0, rows.length - 8),
        acc: 0,
      };
    } else {
      // Construir faixa horizontal (8 linhas × N colunas)
      const cols = [];
      for (let i = 0; i < 8; i++) cols.push('00000000');
      for (const ch of chars) {
        const glyph = FONT_5X7[ch] || FONT_5X7[' '];
        for (let c = 0; c < 5; c++) {
          let colStr = '0';
          for (let r = 0; r < 7; r++) {
            colStr += glyph[r][c] === '1' ? col : '0';
          }
          cols.push(colStr);
        }
        cols.push('00000000');
      }
      this.scroll = {
        mode: 'horizontal',
        dir: dir === 'r' ? 'r' : 'l',
        color: col,
        speed: Math.max(0.5, Math.min(3.5, Number(speed) || 1.5)),
        strip: cols,
        offset: dir === 'r' ? Math.max(0, cols.length - 8) : 0,
        acc: 0,
      };
    }

    this._sampleScroll();
    this.dirty = true;
    this._renderCanvas();
  }

  _sampleScroll() {
    const s = this.scroll;
    if (!s) return;
    const len = s.strip.length;
    this.grid.fill('0');

    if (s.mode === 'horizontal') {
      for (let x = 0; x < 8; x++) {
        const idx = ((Math.floor(s.offset) + x) % len + len) % len;
        const colStr = s.strip[idx];
        for (let y = 0; y < 8; y++) {
          this.grid[y * 8 + x] = colStr[y] || '0';
        }
      }
    } else {
      for (let y = 0; y < 8; y++) {
        const idx = ((Math.floor(s.offset) + y) % len + len) % len;
        const rowStr = s.strip[idx];
        for (let x = 0; x < 8; x++) {
          this.grid[y * 8 + x] = rowStr[x] || '0';
        }
      }
    }
  }

  update(dt) {
    let changed = this.dirty;
    if (this.scroll && this.powered) {
      const stepsPerSec = this.scroll.speed * 4.5;
      this.scroll.acc += dt * stepsPerSec;
      if (this.scroll.acc >= 1) {
        const steps = Math.floor(this.scroll.acc);
        this.scroll.acc -= steps;
        const delta = this.scroll.dir === 'r' || this.scroll.dir === 'd' ? -steps : steps;
        const len = this.scroll.strip.length;
        this.scroll.offset = ((this.scroll.offset + delta) % len + len) % len;
        this._sampleScroll();
        changed = true;
      }
    }

    if (changed) {
      this._renderCanvas();
      this.dirty = false;
      return true;
    }
    return false;
  }

  _renderCanvas() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.fillStyle = '#0B0F14';
    ctx.fillRect(0, 0, w, h);

    // Moldura subtil da placa ESP32
    ctx.strokeStyle = '#1F2937';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    const pad = 10;
    const cell = (w - pad * 2) / 8;

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const cx = pad + col * cell + cell * 0.5;
        const cy = pad + row * cell + cell * 0.5;
        const key = this.powered ? this.grid[row * 8 + col] : '0';
        const style = COLOR_MAP[key];

        if (style) {
          ctx.save();
          ctx.shadowColor = style.glow;
          ctx.shadowBlur = 10;
          ctx.fillStyle = style.fill;
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Ponto central brilhante
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.arc(cx - 1, cy - 1, cell * 0.11, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = '#1E2530';
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Copia o estado atual para uma pré-visualização HUD (<canvas>)
  drawPreviewTo(targetCanvas) {
    if (!targetCanvas) return;
    const tctx = targetCanvas.getContext('2d');
    tctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    tctx.drawImage(this.canvas, 0, 0, targetCanvas.width, targetCanvas.height);
  }
}
