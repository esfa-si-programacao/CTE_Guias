// ============================================================================
// Executor Seguro de Python (djitellopy) + Auditor Pedagógico de Segurança CTE
// Suporta variáveis, for range, while, if/elif/else, try/finally, print, sleep
// e exportação direta de ficheiro .py para o drone físico.
// ============================================================================

import { PYTHON_TEMPLATES } from '../config.js';

class BreakSignal {}
class AbortSignalError {}

export class PythonRunner {
  constructor(state, sdkParser) {
    this.state = state;
    this.sdk = sdkParser;

    this.isRunning = false;
    this._abortFlag = false;

    this.codeEl = document.getElementById('python-code');
    this.templateSel = document.getElementById('python-template-select');
    this.auditBoxEl = document.getElementById('python-audit');
    this.outputEl = document.getElementById('python-output');
    this.runBtn = document.getElementById('btn-python-run');
    this.stopBtn = document.getElementById('btn-python-stop');
    this.exportBtn = document.getElementById('btn-python-export');

    this._initUI();
  }

  _initUI() {
    if (this.templateSel) {
      this.templateSel.innerHTML = '<option value="">Carregar exemplo Python...</option>';
      for (const [key, tpl] of Object.entries(PYTHON_TEMPLATES)) {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = tpl.name;
        this.templateSel.appendChild(opt);
      }
      this.templateSel.addEventListener('change', () => {
        const key = this.templateSel.value;
        if (key && PYTHON_TEMPLATES[key] && this.codeEl) {
          this.codeEl.value = PYTHON_TEMPLATES[key].code;
          this.refreshAudit();
        }
        this.templateSel.value = '';
      });
    }

    if (this.codeEl) {
      this.codeEl.value = PYTHON_TEMPLATES.safe_first.code;
      this.codeEl.addEventListener('input', () => this.refreshAudit());
      // Permitir Tab para inserir 4 espaços no editor
      this.codeEl.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          const start = this.codeEl.selectionStart;
          const end = this.codeEl.selectionEnd;
          this.codeEl.value =
            this.codeEl.value.slice(0, start) + '    ' + this.codeEl.value.slice(end);
          this.codeEl.selectionStart = this.codeEl.selectionEnd = start + 4;
        }
      });
    }

    this.runBtn?.addEventListener('click', () => this.run());
    this.stopBtn?.addEventListener('click', () => this.stop());
    this.exportBtn?.addEventListener('click', () => this.exportPyFile());

    this.refreshAudit();
  }

  setCode(code) {
    if (this.codeEl) {
      this.codeEl.value = code;
      this.refreshAudit();
    }
  }

  // ---- Auditor Pedagógico (Regra de Ouro n.º 6 do CTE) ----
  auditCode(code) {
    const hasTry = /\btry\s*:/.test(code);
    const hasFinally = /\bfinally\s*:/.test(code);
    const hasFinallyLand = /finally\s*:[\s\S]*?\.land\s*\(\s*\)/.test(code);
    const hasConnect = /\.connect\s*\(\s*\)/.test(code);

    const largeMoves = [];
    const moveRe = /move_(?:forward|back|left|right|up|down)\s*\(\s*(\d+)\s*\)/g;
    let m;
    while ((m = moveRe.exec(code)) !== null) {
      const dist = Number(m[1]);
      if (dist > 80) largeMoves.push(dist);
    }

    const warnings = [];
    if (!hasTry || !hasFinally || !hasFinallyLand) {
      warnings.push(
        'Falta envolver o voo em "try: ... finally: tello.land()" (Regra de Ouro n.º 6 do CTE).'
      );
    }
    if (largeMoves.length > 0) {
      warnings.push(
        `Movimento inicial > 80 cm detetado (${largeMoves.join(', ')} cm). Recomenda-se 30–80 cm em sala.`
      );
    }
    if (!hasConnect) {
      warnings.push('Adicione "tello.connect()" antes de enviar comandos ao drone.');
    }

    return {
      safeTryFinally: hasTry && hasFinally && hasFinallyLand,
      largeMoves,
      warnings,
    };
  }

  refreshAudit() {
    if (!this.auditBoxEl || !this.codeEl) return;
    const res = this.auditCode(this.codeEl.value);
    if (res.warnings.length === 0) {
      this.auditBoxEl.className = 'audit-box audit-ok';
      this.auditBoxEl.innerHTML =
        '<strong>✓ Código Seguro CTE:</strong> inclui <code>try / finally: tello.land()</code> e distâncias prudentes.';
    } else {
      this.auditBoxEl.className = 'audit-box audit-warn';
      this.auditBoxEl.innerHTML =
        '<strong>⚠ Auditor de Segurança CTE:</strong><ul>' +
        res.warnings.map((w) => `<li>${w}</li>`).join('') +
        '</ul>';
    }
  }

  _appendOut(text, cls = '') {
    if (!this.outputEl) return;
    const line = document.createElement('div');
    if (cls) line.className = cls;
    line.textContent = text;
    this.outputEl.appendChild(line);
    this.outputEl.scrollTop = this.outputEl.scrollHeight;
  }

  stop() {
    this._abortFlag = true;
    this.sdk.abort();
  }

  exportPyFile() {
    if (!this.codeEl) return;
    const blob = new Blob([this.codeEl.value], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voo_robomaster_tt_cte.py';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    this.state.emit('notify', {
      type: 'ok',
      text: 'Script "voo_robomaster_tt_cte.py" exportado! Pronto para executar com djitellopy no drone real.',
    });
  }

  async run() {
    if (this.isRunning || !this.codeEl) return;
    const code = this.codeEl.value;
    const audit = this.auditCode(code);

    this.isRunning = true;
    this._abortFlag = false;
    this.sdk.resetAbort();
    if (this.runBtn) this.runBtn.disabled = true;
    if (this.stopBtn) this.stopBtn.disabled = false;
    if (this.outputEl) this.outputEl.innerHTML = '';

    this._appendOut('▶ A executar script Python (djitellopy)...', 'out-sys');
    this.state.emit('python_run_start', { audit });

    try {
      const nodes = this._parseBlocks(code);
      const env = { vars: {}, telloVar: 'tello' };
      await this._execBlock(nodes, env);
      this._appendOut('✓ Script Python terminado com sucesso.', 'out-ok');
    } catch (err) {
      if (err instanceof AbortSignalError) {
        this._appendOut('■ Execução interrompida pelo utilizador.', 'out-warn');
      } else {
        this._appendOut(`✕ Erro Python: ${err.message || err}`, 'out-err');
      }
    } finally {
      this.isRunning = false;
      if (this.runBtn) this.runBtn.disabled = false;
      if (this.stopBtn) this.stopBtn.disabled = true;
      this.state.emit('python_run_end', { audit });
    }
  }

  // ---- Parser de Indentação Seguro ----

  _stripComment(line) {
    let inSingle = false;
    let inDouble = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === "'" && !inDouble) inSingle = !inSingle;
      else if (c === '"' && !inSingle) inDouble = !inDouble;
      else if (c === '#' && !inSingle && !inDouble) return line.slice(0, i);
    }
    return line;
  }

  _parseBlocks(source) {
    const rawLines = source.replace(/\r\n/g, '\n').split('\n');
    const tokens = [];

    rawLines.forEach((raw, idx) => {
      const cleaned = this._stripComment(raw).replace(/\t/g, '    ');
      const trimmed = cleaned.trim();
      if (!trimmed) return;
      const indent = cleaned.match(/^ */)[0].length;
      tokens.push({ lineNo: idx + 1, indent, text: trimmed });
    });

    let pos = 0;
    const parseSuite = (minIndent) => {
      const list = [];
      while (pos < tokens.length && tokens[pos].indent >= minIndent) {
        const tok = tokens[pos];
        if (tok.indent > minIndent) {
          throw new Error(`Indentação inesperada na linha ${tok.lineNo}.`);
        }

        if (/^try\s*:$/.test(tok.text)) {
          pos++;
          const body = pos < tokens.length && tokens[pos].indent > tok.indent
            ? parseSuite(tokens[pos].indent)
            : [];
          let exceptBody = null;
          let finallyBody = null;
          while (pos < tokens.length && tokens[pos].indent === tok.indent) {
            if (/^except\b.*:$/.test(tokens[pos].text)) {
              pos++;
              exceptBody = pos < tokens.length && tokens[pos].indent > tok.indent
                ? parseSuite(tokens[pos].indent)
                : [];
            } else if (/^finally\s*:$/.test(tokens[pos].text)) {
              pos++;
              finallyBody = pos < tokens.length && tokens[pos].indent > tok.indent
                ? parseSuite(tokens[pos].indent)
                : [];
            } else {
              break;
            }
          }
          list.push({ kind: 'try', body, exceptBody, finallyBody, lineNo: tok.lineNo });
          continue;
        }

        const forMatch = /^for\s+([a-zA-Z_]\w*)\s+in\s+range\s*\((.+)\)\s*:$/.exec(tok.text);
        if (forMatch) {
          pos++;
          const body = pos < tokens.length && tokens[pos].indent > tok.indent
            ? parseSuite(tokens[pos].indent)
            : [];
          list.push({
            kind: 'for',
            varName: forMatch[1],
            rangeArgs: forMatch[2],
            body,
            lineNo: tok.lineNo,
          });
          continue;
        }

        const whileMatch = /^while\s+(.+)\s*:$/.exec(tok.text);
        if (whileMatch) {
          pos++;
          const body = pos < tokens.length && tokens[pos].indent > tok.indent
            ? parseSuite(tokens[pos].indent)
            : [];
          list.push({ kind: 'while', cond: whileMatch[1], body, lineNo: tok.lineNo });
          continue;
        }

        const ifMatch = /^if\s+(.+)\s*:$/.exec(tok.text);
        if (ifMatch) {
          pos++;
          const branches = [];
          const firstBody = pos < tokens.length && tokens[pos].indent > tok.indent
            ? parseSuite(tokens[pos].indent)
            : [];
          branches.push({ cond: ifMatch[1], body: firstBody });

          while (pos < tokens.length && tokens[pos].indent === tok.indent) {
            const elifM = /^elif\s+(.+)\s*:$/.exec(tokens[pos].text);
            if (elifM) {
              pos++;
              const b = pos < tokens.length && tokens[pos].indent > tok.indent
                ? parseSuite(tokens[pos].indent)
                : [];
              branches.push({ cond: elifM[1], body: b });
            } else if (/^else\s*:$/.test(tokens[pos].text)) {
              pos++;
              const b = pos < tokens.length && tokens[pos].indent > tok.indent
                ? parseSuite(tokens[pos].indent)
                : [];
              branches.push({ cond: null, body: b });
              break;
            } else {
              break;
            }
          }
          list.push({ kind: 'if', branches, lineNo: tok.lineNo });
          continue;
        }

        pos++;
        list.push({ kind: 'stmt', text: tok.text, lineNo: tok.lineNo });
      }
      return list;
    };

    return parseSuite(0);
  }

  // ---- Execução Assíncrona ----

  async _execBlock(nodes, env) {
    for (const node of nodes) {
      if (this._abortFlag) throw new AbortSignalError();

      if (node.kind === 'try') {
        try {
          await this._execBlock(node.body, env);
        } catch (err) {
          if (err instanceof BreakSignal || err instanceof AbortSignalError) {
            throw err;
          }
          if (node.exceptBody) {
            await this._execBlock(node.exceptBody, env);
          } else {
            throw err;
          }
        } finally {
          if (node.finallyBody) {
            // Mesmo após paragem/erro, tenta aterrar com segurança no finally!
            const prevAbort = this._abortFlag;
            this._abortFlag = false;
            this.sdk.resetAbort();
            try {
              await this._execBlock(node.finallyBody, env);
            } catch {
              // Silencia falhas secundárias no finally
            }
            this._abortFlag = prevAbort;
          }
        }
        continue;
      }

      if (node.kind === 'for') {
        const args = await this._evalArgList(node.rangeArgs, env);
        let start = 0, stop = 0, step = 1;
        if (args.length === 1) stop = Number(args[0]) || 0;
        else if (args.length === 2) {
          start = Number(args[0]) || 0;
          stop = Number(args[1]) || 0;
        } else if (args.length >= 3) {
          start = Number(args[0]) || 0;
          stop = Number(args[1]) || 0;
          step = Number(args[2]) || 1;
        }
        if (step === 0) throw new Error(`range() com passo 0 na linha ${node.lineNo}`);
        let guard = 0;
        for (let v = start; step > 0 ? v < stop : v > stop; v += step) {
          if (++guard > 100) throw new Error('Limite de 100 iterações atingido.');
          env.vars[node.varName] = v;
          try {
            await this._execBlock(node.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            throw sig;
          }
        }
        continue;
      }

      if (node.kind === 'while') {
        let guard = 0;
        while (await this._evalCondition(node.cond, env)) {
          if (this._abortFlag) throw new AbortSignalError();
          if (++guard > 80) throw new Error('Limite de 80 iterações no ciclo while atingido.');
          try {
            await this._execBlock(node.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            throw sig;
          }
        }
        continue;
      }

      if (node.kind === 'if') {
        for (const br of node.branches) {
          if (br.cond === null || (await this._evalCondition(br.cond, env))) {
            await this._execBlock(br.body, env);
            break;
          }
        }
        continue;
      }

      if (node.kind === 'stmt') {
        await this._execStatement(node.text, node.lineNo, env);
      }
    }
  }

  async _execStatement(text, lineNo, env) {
    if (/^(?:from\s+|import\s+|pass\b)/.test(text)) return;
    if (text === 'break') throw new BreakSignal();

    // Instanciação Tello()
    const instM = /^([a-zA-Z_]\w*)\s*=\s*Tello\s*\(\s*\)$/.exec(text);
    if (instM) {
      env.telloVar = instM[1];
      return;
    }

    // Atribuição simples: var = expr
    const assignM = /^([a-zA-Z_]\w*)\s*=\s*(.+)$/.exec(text);
    if (assignM && !/^==/.test(assignM[2])) {
      env.vars[assignM[1]] = await this._evalExpr(assignM[2], env);
      return;
    }

    // Expressão direta (ex.: tello.takeoff(), print(...), time.sleep(...))
    await this._evalExpr(text, env, lineNo);
  }

  async _evalCondition(expr, env) {
    const s = expr.trim();
    if (s === 'True') return true;
    if (s === 'False') return false;

    const ops = ['<=', '>=', '==', '!=', '<', '>'];
    for (const op of ops) {
      const idx = s.indexOf(op);
      if (idx !== -1) {
        const left = await this._evalExpr(s.slice(0, idx), env);
        const right = await this._evalExpr(s.slice(idx + op.length), env);
        if (op === '<') return Number(left) < Number(right);
        if (op === '>') return Number(left) > Number(right);
        if (op === '<=') return Number(left) <= Number(right);
        if (op === '>=') return Number(left) >= Number(right);
        if (op === '==') return left == right;
        if (op === '!=') return left != right;
      }
    }
    return Boolean(await this._evalExpr(s, env));
  }

  _splitTopLevelArgs(str) {
    const args = [];
    let cur = '';
    let depth = 0;
    let inS = false;
    let inD = false;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c === "'" && !inD) inS = !inS;
      else if (c === '"' && !inS) inD = !inD;
      else if (!inS && !inD) {
        if (c === '(') depth++;
        else if (c === ')') depth--;
        else if (c === ',' && depth === 0) {
          args.push(cur.trim());
          cur = '';
          continue;
        }
      }
      cur += c;
    }
    if (cur.trim()) args.push(cur.trim());
    return args;
  }

  async _evalArgList(str, env) {
    const parts = this._splitTopLevelArgs(str);
    const out = [];
    for (const p of parts) {
      out.push(await this._evalExpr(p, env));
    }
    return out;
  }

  async _evalExpr(rawExpr, env, lineNo = 0) {
    const s = rawExpr.trim();
    if (!s) return null;

    // String literal
    if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
      return s.slice(1, -1);
    }

    // Número
    if (/^-?\d+(?:\.\d+)?$/.test(s)) {
      return Number(s);
    }

    // Variável
    if (/^[a-zA-Z_]\w*$/.test(s)) {
      if (s in env.vars) return env.vars[s];
      if (s === 'True') return true;
      if (s === 'False') return false;
      throw new Error(`Variável "${s}" não definida (linha ${lineNo}).`);
    }

    // Chamada print(...)
    const printM = /^print\s*\(([\s\S]*)\)$/.exec(s);
    if (printM) {
      const vals = await this._evalArgList(printM[1], env);
      this._appendOut(vals.join(' '), 'out-print');
      return null;
    }

    // int(...) — trata automaticamente strings como "tof 450" ou "80cm"
    const intM = /^int\s*\(([\s\S]*)\)$/.exec(s);
    if (intM) {
      const inner = await this._evalExpr(intM[1], env, lineNo);
      if (typeof inner === 'number') return Math.trunc(inner);
      const matchNum = /-?\d+/.exec(String(inner));
      if (!matchNum) throw new Error(`Não foi possível converter "${inner}" para inteiro.`);
      return parseInt(matchNum[0], 10);
    }

    // str(...)
    const strM = /^str\s*\(([\s\S]*)\)$/.exec(s);
    if (strM) {
      return String(await this._evalExpr(strM[1], env, lineNo));
    }

    // time.sleep(...)
    const sleepM = /^time\.sleep\s*\(([\s\S]*)\)$/.exec(s);
    if (sleepM) {
      const sec = Number(await this._evalExpr(sleepM[1], env, lineNo)) || 0.5;
      const ms = Math.min(10000, Math.max(20, sec * 1000));
      const start = performance.now();
      while (performance.now() - start < ms) {
        if (this._abortFlag) throw new AbortSignalError();
        await new Promise((r) => setTimeout(r, 40));
      }
      return null;
    }

    // Método do drone: tello.metodo(...)
    const callM = /^([a-zA-Z_]\w*)\.([a-zA-Z_]\w*)\s*\(([\s\S]*)\)$/.exec(s);
    if (callM && callM[1] === env.telloVar) {
      const method = callM[2];
      const args = await this._evalArgList(callM[3], env);
      return await this._callTelloMethod(method, args, lineNo);
    }

    // Aritmética simples: a + b, a - b, a * b, a / b
    const binM = /^(.+?)\s*([+\-*/])\s*(.+)$/.exec(s);
    if (binM) {
      const l = await this._evalExpr(binM[1], env, lineNo);
      const r = await this._evalExpr(binM[3], env, lineNo);
      if (binM[2] === '+') return typeof l === 'string' || typeof r === 'string' ? `${l}${r}` : Number(l) + Number(r);
      if (binM[2] === '-') return Number(l) - Number(r);
      if (binM[2] === '*') return Number(l) * Number(r);
      if (binM[2] === '/') return Number(l) / Number(r);
    }

    throw new Error(`Expressão não suportada na linha ${lineNo}: "${s}"`);
  }

  async _callTelloMethod(method, args, lineNo) {
    const runSdk = async (cmd) => {
      const res = await this.sdk.execute(cmd, 'python');
      if (res.startsWith('error:')) {
        throw new Error(`Comando "${cmd}" falhou: ${res}`);
      }
      return res;
    };

    switch (method) {
      case 'connect':
        return await runSdk('command');
      case 'takeoff':
        return await runSdk('takeoff');
      case 'land':
        return await runSdk('land');
      case 'emergency':
        return await runSdk('emergency');
      case 'move_forward':
        return await runSdk(`forward ${Math.round(args[0])}`);
      case 'move_back':
        return await runSdk(`back ${Math.round(args[0])}`);
      case 'move_left':
        return await runSdk(`left ${Math.round(args[0])}`);
      case 'move_right':
        return await runSdk(`right ${Math.round(args[0])}`);
      case 'move_up':
        return await runSdk(`up ${Math.round(args[0])}`);
      case 'move_down':
        return await runSdk(`down ${Math.round(args[0])}`);
      case 'rotate_clockwise':
        return await runSdk(`cw ${Math.round(args[0])}`);
      case 'rotate_counter_clockwise':
        return await runSdk(`ccw ${Math.round(args[0])}`);
      case 'flip':
        return await runSdk(`flip ${String(args[0] || 'f')[0].toLowerCase()}`);
      case 'flip_forward':
        return await runSdk('flip f');
      case 'flip_back':
        return await runSdk('flip b');
      case 'flip_left':
        return await runSdk('flip l');
      case 'flip_right':
        return await runSdk('flip r');
      case 'set_speed':
        return await runSdk(`speed ${Math.round(args[0])}`);
      case 'enable_mission_pads':
        return await runSdk('mon');
      case 'disable_mission_pads':
        return await runSdk('moff');
      case 'set_mission_pad_detection_direction':
        return await runSdk(`mdirection ${Math.round(args[0] || 0)}`);
      case 'go_xyz_speed_mid':
        return await runSdk(`go ${args[0]} ${args[1]} ${args[2]} ${args[3]} m${args[4]}`);
      case 'get_battery':
        return parseInt(await runSdk('battery?'), 10);
      case 'get_height':
        return parseInt(await runSdk('height?'), 10);
      case 'get_temperature':
        return parseInt(await runSdk('temp?'), 10);
      case 'get_distance_tof': {
        const resp = await runSdk('EXT tof?');
        return parseInt(resp.replace(/[^\d]/g, ''), 10) || 8190;
      }
      case 'send_command_with_return':
        return await runSdk(String(args[0] || ''));
      default:
        throw new Error(`Método "tello.${method}()" desconhecido (linha ${lineNo}).`);
    }
  }
}
