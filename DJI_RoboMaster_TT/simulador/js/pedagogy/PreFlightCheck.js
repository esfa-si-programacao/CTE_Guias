// ============================================================================
// Checklist Interativa Pré-Voo (Regras de Ouro CTE Informático)
// ============================================================================

export class PreFlightCheck {
  constructor(state, studioScene, onRefreshExternal) {
    this.state = state;
    this.studioScene = studioScene;
    this.onRefreshExternal = onRefreshExternal;
    this.container = document.getElementById('preflight-list');
    this.statusBadge = document.getElementById('preflight-status');
    this.confirmBtn = document.getElementById('btn-preflight-confirm');

    this.confirmBtn?.addEventListener('click', () => this.confirmInspection());
    this.render();
  }

  getItems() {
    const s = this.state;
    return [
      {
        id: 'guards',
        ok: s.guardsMounted,
        title: '4 Protetores de hélices montados',
        detail: s.guardsMounted ? 'Montados no drone 3D' : 'Em falta — proibido descolar!',
        fixLabel: s.guardsMounted ? 'Retirar (testar)' : 'Montar protetores',
        fix: () => {
          s.guardsMounted = !s.guardsMounted;
          s.preFlightDone = false;
        },
      },
      {
        id: 'props',
        ok: !s.propsSwapped,
        title: 'Hélices A/B intactas nos braços diagonais',
        detail: !s.propsSwapped ? 'Pares A/B corretos' : 'A/B trocadas — vai capotar ao descolar!',
        fixLabel: 'Corrigir A/B',
        fix: () => {
          s.propsSwapped = false;
        },
      },
      {
        id: 'battery',
        ok: s.battery >= 20 && !s.overheated,
        title: 'Bateria ≥ 20% e temperatura normal',
        detail: `${Math.round(s.battery)}% · ${Math.round(s.temperature)} °C`,
        fixLabel: 'Trocar / Arrefecer',
        fix: () => {
          s.swapFreshBattery();
          s.coolDown();
        },
      },
      {
        id: 'area',
        ok: !s.inAttiMode,
        title: 'Sala 3×3 m iluminada e piso com textura',
        detail: !s.inAttiMode
          ? `Luz ${s.lightLevel}% · Piso adequado`
          : 'Sem visão inferior (ATTI) — aumente luz/contraste!',
        fixLabel: 'Repor luz e piso',
        fix: () => {
          s.lightLevel = 85;
          s.floorType = 'cte';
          this.studioScene.setLightLevel(85);
          this.studioScene.setFloorType('cte');
        },
      },
      {
        id: 'esp32',
        ok: s.poweredOn && s.wifiConnected && s.esp32Connected,
        title: 'Drone ligado, Wi-Fi AP e módulo ESP32 OK',
        detail:
          s.poweredOn && s.wifiConnected && s.esp32Connected
            ? 'Ligado a RMTT-CTE01 · ESP32 ativo'
            : 'Verifique energia, Wi-Fi ou cabo micro-USB',
        fixLabel: 'Ligar tudo',
        fix: () => {
          if (!s.poweredOn) s.setPower(true);
          s.wifiConnected = true;
          s.esp32Connected = true;
        },
      },
    ];
  }

  allChecksPass() {
    return this.getItems().every((item) => item.ok);
  }

  confirmInspection() {
    if (!this.allChecksPass()) {
      this.state.emit('notify', {
        type: 'warn',
        text: 'Corrija primeiro todos os pontos a vermelho/amarelo da Checklist Pré-Voo!',
      });
      return;
    }
    this.state.preFlightDone = true;
    this.state.emit('preflight_completed');
    this.state.emit('notify', {
      type: 'ok',
      text: 'Inspeção Pré-Voo confirmada! Pode descolar com segurança (tecla T).',
    });
    this.render();
  }

  render() {
    if (!this.container) return;
    const items = this.getItems();
    const allOk = items.every((i) => i.ok);

    if (this.statusBadge) {
      if (this.state.preFlightDone && allOk) {
        this.statusBadge.textContent = '✓ Aprovada';
        this.statusBadge.className = 'pill pill-ok';
      } else if (allOk) {
        this.statusBadge.textContent = 'Pronta a confirmar';
        this.statusBadge.className = 'pill pill-info';
      } else {
        this.statusBadge.textContent = 'Atenção necessária';
        this.statusBadge.className = 'pill pill-warn';
      }
    }

    this.container.innerHTML = '';
    for (const item of items) {
      const row = document.createElement('div');
      row.className = `pf-row ${item.ok ? 'pf-ok' : 'pf-fail'}`;

      const info = document.createElement('div');
      info.className = 'pf-info';
      info.innerHTML = `
        <div class="pf-title">${item.ok ? '✓' : '⚠'} ${item.title}</div>
        <div class="pf-detail">${item.detail}</div>
      `;
      row.appendChild(info);

      if (!item.ok || item.id === 'guards') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-xs';
        btn.textContent = item.fixLabel;
        btn.addEventListener('click', () => {
          item.fix();
          this.render();
          this.onRefreshExternal?.();
        });
        row.appendChild(btn);
      }

      this.container.appendChild(row);
    }

    if (this.confirmBtn) {
      this.confirmBtn.disabled = !allOk;
      this.confirmBtn.textContent =
        this.state.preFlightDone && allOk
          ? '✓ Inspeção Pré-Voo Confirmada'
          : 'Confirmar Inspeção Pré-Voo';
    }
  }
}
