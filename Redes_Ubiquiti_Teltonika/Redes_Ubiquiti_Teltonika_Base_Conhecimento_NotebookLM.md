# Base de Conhecimento — Equipamentos de Rede Profissional: Ubiquiti & Teltonika (CTE Informático)

> **Documento-fonte mestre para o Google NotebookLM**
> Conjunto: **Laboratório de Redes Profissionais — Ubiquiti UniFi / airMAX & Teltonika 5G**
> Inventário CTE: **INV-161** (2× Ubiquiti UniFi Express) · **INV-162** (2× Ubiquiti PowerBeam 2AC-400) · **INV-163** (2× Ubiquiti Camera AI 360) · **INV-164** (2× Ubiquiti Switch Flex USW-Flex) · **INV-165** (2× Teltonika RUTX50) — **10 unidades no total**
> Localização: **Estúdio 4C** — Armário **`D1.4C-MF-A03`** (e antenas `PowerBeam 2AC-400` *em cima do armário de parede*)
> Versão: 1.0 (dezembro de 2026) · Língua: Português Europeu (PT-PT)

---

## 1. Inventário e Especificações Oficiais dos 5 Equipamentos

| Código CTE | Equipamento | Qtd. | Alimentação / PoE | IP / Gestão Padrão | Papel no Laboratório |
|---|---|---|---|---|---|
| `INV-161` | **Ubiquiti UniFi Express (UX)** | 2 un. | **USB-C 5 V / 3 A** *(NÃO usa PoE!)* | `192.168.1.1` · UniFi Network | Cloud Gateway + Router + Wi-Fi 6 (AX3000) + ecrã LCM 0,96"; gere até 4 dispositivos UniFi adicionais (VLANs, Firewall, VPN). |
| `INV-162` | **Ubiquiti PowerBeam 2AC-400 (`PBE-2AC-400`)** | 2 un. | **PoE PASSIVO 24 V / 0,5 A** *(NUNCA 48 V ativo!)* | `192.168.1.20` · airOS 8 | Antena parabólica direcional 2,4 GHz airMAX ac (18 dBi, 400 mm) para ligações ponto-a-ponto (PtP) de longo alcance. |
| `INV-163` | **Ubiquiti Camera AI 360 (`UVC-AI-360`)** | 2 un. | **PoE ATIVO 802.3af (48 V)** · máx. 8,6 W | DHCP / UniFi Protect | Câmara dome 360° olho-de-peixe (1920×1920 · IR noturno · IA pessoas/veículos · IPX4/IK08). *Nota: requer consola UniFi Protect/NVR para gravação/IA completa.* |
| `INV-164` | **Ubiquiti Switch Flex (`USW-Flex`)** | 2 un. | **Porta 1 PoE In** (802.3af/at/**bt PoE++**) → **Portas 2–5 PoE Out 802.3af (48 V)** | Adotado em UniFi Network | Switch Layer 2 gerido Gigabit (5 portas) com VLANs 802.1Q e distribuição PoE (orçamento total: 8 W c/ af · 20 W c/ at · **46 W c/ 802.3bt PoE++**). |
| `INV-165` | **Teltonika RUTX50** | 2 un. | **9–50 V DC (ficha 4 pinos)** ou **PoE Passivo Mode B (LAN1)** *(NÃO 802.3af/at!)* | `192.168.1.1` · **RutOS** (OpenWrt) | Router industrial 5G SA/NSA (até 3,3 Gbps), 5× GbE (1 WAN + 4 LAN), Wi-Fi 5 dual-band, **Dual-SIM** com *failover*, GNSS/GPS, VLANs, VPN e RMS. |

---

## 2. 6 Regras de Ouro de Segurança Elétrica, PoE, RF e Rede Escolar

1. **PROIBIDO MISTURAR PoE PASSIVO 24 V COM PoE ATIVO 48 V (REGRA N.º 1 DE HARDWARE):**
   - A **PowerBeam 2AC-400 (`INV-162`)** usa **APENAS PoE passivo 24 V** (injetor original 24 V/0,5 A) — **NUNCA** ligar diretamente às portas PoE 48 V do `USW-Flex` sem conversor *Instant 802.3af* (`INS-3AF-O-G`)!
   - O **Teltonika RUTX50 (`INV-165`)** usa a fonte DC de 4 pinos (9–50 V DC) e **NÃO é compatível com PoE ativo IEEE 802.3af/at/bt** (risco de dano elétrico!).
   - O **UniFi Express (`INV-161`)** alimenta-se **exclusivamente pela fonte USB-C 5 V / 3 A** (nunca por PoE).
   - A **Camera AI 360 (`INV-163`)** liga diretamente às portas 2–5 do **Switch Flex (`INV-164`)** em PoE ativo 802.3af (48 V).
2. **ISOLAMENTO TOTAL DA REDE DA ESCOLA (ZERO SERVIDORES DHCP EM PRODUÇÃO!):** Nunca ligar portas **LAN** do UniFi Express ou do Teltonika RUTX50 diretamente às tomadas de parede da rede escolar — um servidor DHCP de laboratório derruba a rede da escola! Montar sempre topologias **em bancada isolada** ou ligar **exclusivamente a porta WAN** quando expressamente autorizado pelo docente.
3. **NUNCA LIGAR O RUTX50 OU POWERBEAM SEM ANTENAS ENROSCADAS:** Ligar transmissores RF (5G/LTE/Wi-Fi no RUTX50 ou rádio airMAX na PowerBeam) sem as antenas montadas provoca reflexão de potência (VSWR) que pode queimar permanentemente o amplificador de rádio! Na PowerBeam em bancada interior, **reduzir sempre a potência de emissão (TX Power) para o mínimo** (~ -4 a 0 dBm) para não saturar o recetor a curta distância.
4. **ATENÇÃO AO ORÇAMENTO PoE DO SWITCH FLEX (`USW-Flex`):** Alimentado apenas por 802.3af (8 W), o switch mal alimenta 1 câmara; para alimentar 2 câmaras AI 360 + periféricos usar **injetor 802.3bt PoE++ / 50 V 60 W** na Porta 1 (orçamento até 46 W).
5. **PRIVACIDADE (RGPD) NA CAMERA AI 360 (`INV-163`):** Qualquer teste de videovigilância em sala de aula deve limitar-se à bancada de laboratório com conhecimento dos participantes, **sem gravar nem exportar imagens de alunos** para fora do projeto didático.
6. **FACTORY RESET OBRIGATÓRIO NO FIM DO PROJETO:** Antes de devolver qualquer equipamento ao armário `D1.4C-MF-A03`, **exportar/guardar o ficheiro de configuração (backup)** do grupo e repor **SEMPRE as definições de fábrica (*Factory Reset*)** para a turma seguinte não encontrar palavras-passe bloqueadas nem IPs desconhecidos!

---

## 3. Procedimentos de Factory Reset e Acesso Inicial

| Equipamento | Acesso Inicial / IP | Como Fazer Factory Reset (Com Equipamento Ligado) |
|---|---|---|
| **Teltonika RUTX50** (`INV-165`) | `https://192.168.1.1` (utilizador `admin` + palavra-passe da etiqueta inferior do chassis) | Premir o botão **RESET** com clipe durante **12 segundos** até todos os LEDs de sinal móvel piscarem juntos, depois largar (≤ 4 s faz apenas *reboot*). |
| **Ubiquiti UniFi Express** (`INV-161`) | `https://192.168.1.1` ou app UniFi Network (Bluetooth/cabo na porta LAN) | Premir o orifício **Reset** durante **5–10 segundos** até o ecrã LCM / LED indicar reposição de fábrica e reiniciar. |
| **Ubiquiti Switch Flex** (`INV-164`) | Adotado via UniFi Express / UniFi Network (SSH/DHCP) | Premir o botão **Reset** durante **5–10 segundos** até o LED de estado ficar **branco fixo** (pronto para adoção). |
| **Ubiquiti PowerBeam 2AC-400** (`INV-162`) | `https://192.168.1.20` (colocar PC com IP estático `192.168.1.10/24` na primeira ligação!) | Premir o botão **Reset** (na corneta ou no injetor PoE 24 V) durante **> 10 segundos** até os LEDs de sinal piscarem alternadamente. |
| **Ubiquiti Camera AI 360** (`INV-163`) | Adotada via consola **UniFi Protect** (DHCP + PoE 802.3af) | Premir o botão **Reset** junto à porta RJ45 durante **10 segundos** até o anel LED piscar branco e reiniciar. |

---

## 4. Indicadores LED e Diagnóstico Rápido (12 Casos)

### 4.1 Guia de LEDs dos Equipamentos
- **UniFi (Switch Flex / AI 360) — Branco fixo:** Reposto de fábrica, **pronto para adoção** no UniFi Network / Protect.
- **UniFi (Switch Flex / AI 360) — Azul fixo:** Adotado e em operação normal.
- **UniFi — Branco/Azul a piscar alternadamente:** A iniciar, a adotar ou a atualizar firmware — **NUNCA desligar a energia durante atualização!**
- **Switch Flex (`USW-Flex`) — LED Laranja na porta 2–5:** PoE ativo 48 V (802.3af) a fornecer energia nessa porta; **LED Verde** = ligação Ethernet 1000/100 Mbps.
- **Teltonika RUTX50 — LEDs 3G/4G/5G + 3 barras de sinal:** Indicam tecnologia móvel ativa e qualidade RSSI/RSRP; todos a piscar rápido durante reset = *Factory Reset* confirmado; **WiFi 2.4 / 5** = rádios sem fios ativos.
- **PowerBeam 2AC-400 — 4 LEDs de sinal (vermelho/âmbar/verde/azul):** Alinhamento RF em tempo real (mais LEDs acesos = melhor sinal dBm; todos a piscar 2-a-2 = modo TFTP/recuperação).

### 4.2 Resolução Rápida de Problemas (12 Casos)
1. **PowerBeam 2AC-400 não liga ligada ao Switch Flex:** O `USW-Flex` fornece 48 V ativo (802.3af), enquanto a PowerBeam exige **PoE passivo 24 V**! Desligar de imediato e usar o injetor PoE passivo 24 V/0,5 A de fábrica.
2. **Não consigo abrir `192.168.1.20` na PowerBeam:** A PowerBeam não tem servidor DHCP de fábrica — configurar IP estático no PC (`192.168.1.10`, máscara `255.255.255.0`), ligar diretamente à porta LAN do injetor PoE 24 V e abrir `https://192.168.1.20`.
3. **Ligação PtP PowerBeam instável na bancada (curta distância):** Saturação do recetor RF! Baixar o **TX Power** no airOS 8 para o mínimo (≤ 0 dBm) e afastar ligeiramente as antenas apontadas com ângulo suave (nunca coladas face-a-face em potência máxima!).
4. **Switch Flex alimenta 1 porta mas desliga a 2.ª câmara:** Orçamento PoE insuficiente na Porta 1 (802.3af só entrega 8 W) — alimentar a Porta 1 com injetor **802.3bt PoE++ (60 W)** e selecionar no UniFi Network o modo de alimentação *PoE Injector*.
5. **UniFi Express não mostra a Camera AI 360 para gravação:** O **UniFi Express (UX)** executa **UniFi Network** (routing, Wi-Fi, VLANs, switch), mas **não inclui a app UniFi Protect** (requer Cloud Key+, UDM-Pro/SE ou UNVR). Em aulas sem consola Protect, usa-se para testes PoE/VLAN/descoberta de rede ou liga-se à consola Protect do CTE.
6. **UniFi Switch Flex aparece «Managed by Other» (bloqueado por outra turma):** Faltou fazer *Factory Reset* na aula anterior! Premir o botão Reset 5–10 s até o LED ficar **branco fixo** e adotar de novo no UniFi Express.
7. **Conflito de IP `192.168.1.1` ao ligar UniFi Express + Teltonika RUTX50:** Ambos usam `192.168.1.1` de fábrica! Alterar primeiro a LAN de um deles (ex.: RUTX50 em `192.168.10.1/24` ou modo *Bridge/Passthrough* como WAN 5G para o UniFi Express).
8. **Teltonika RUTX50 não apanha rede 5G/4G:** Confirmar cartão SIM inserido com PIN correto (ou desativado), **antenas 5G/LTE bem enroscadas** em todas as 4 fichas SMA *MOBILE*, APN da operadora configurado no RutOS e colocar o router perto da janela.
9. **Esqueci a palavra-passe do RUTX50 ou bloqueei a firewall/VLAN:** Executar **Factory Reset físico** (premir botão RESET **12 segundos** até os LEDs de sinal piscarem, depois voltar a `https://192.168.1.1` com a password da etiqueta inferior).
10. **VLAN criada no UniFi Express não passa pelo Switch Flex:** Confirmar que a porta de *uplink* (trunk) entre o UniFi Express e a Porta 1 do `USW-Flex` está definida como **Allow All** (*Tagged*), e que a porta de acesso do PC cliente tem a **Native VLAN** pretendida atribuída.
11. **RUTX50 não liga por cabo Ethernet vindo de um switch PoE:** O RUTX50 **não suporta PoE ativo 802.3af/at**! Usar sempre a **fonte DC original de 4 pinos (9–50 V DC)** ligada à tomada.
12. **Alerta de rede lenta / conflito DHCP na sala:** Desligar imediatamente qualquer cabo ligado por engano entre uma porta LAN do laboratório e a tomada de parede da escola, e avisar o docente!

---

## 5. Checklist de Devolução (Estúdio 4C · Armário `D1.4C-MF-A03`)

1. **Backups guardados e Factory Reset executado em TODOS os equipamentos usados** (UniFi Express, Switch Flex branco fixo, RUTX50 12 s, PowerBeam > 10 s, Camera AI 360).
2. **Cartões SIM de teste retirados** das ranhuras SIM1/SIM2 do Teltonika RUTX50 (se foram usados).
3. **Antenas 5G/Wi-Fi/GNSS e fontes corretas conferidas:** Fonte USB-C 5 V/3 A (UniFi Express), injetores PoE passivos 24 V (PowerBeam), injetores PoE++ 48 V/60 W (Switch Flex), fontes DC 4 pinos (RUTX50).
4. **Cabos Ethernet Cat5e/Cat6 enrolados sem dobrar as patilhas RJ45** e etiquetas identificadoras intactas.
5. **Equipamentos arrumados nos locais certos:** `INV-161`, `INV-163`, `INV-164` e `INV-165` no armário **`D1.4C-MF-A03`** e as 2 antenas `PowerBeam 2AC-400` (`INV-162`) **em cima do armário de parede** do Estúdio 4C.
6. **Aviso ao CTE:** Reportar ao docente qualquer fonte/injetor em falta, antena danificada ou equipamento que não aceite *Factory Reset*.

---

## 6. Prompt de Sistema Pronto a Usar no Google NotebookLM

```text
És o Assistente Técnico e Pedagógico do CTE Informático (Escolas de Mangualde) para o Laboratório de Redes Profissionais Ubiquiti & Teltonika no Estúdio 4C (Inventário INV-161 a INV-165 — 10 equipamentos: 2× UniFi Express, 2× PowerBeam 2AC-400, 2× Camera AI 360, 2× Switch Flex USW-Flex e 2× Teltonika RUTX50, guardados em D1.4C-MF-A03 e em cima do armário de parede).

Regras obrigatórias de resposta:
1. Responde sempre em Português Europeu (PT-PT), com rigor técnico de Engenharia de Redes (TCP/IP, VLANs 802.1Q, PoE, RF airMAX, RutOS/OpenWrt, segurança e VPN) e clareza pedagógica para alunos e professores (GPSI / Redes).
2. Baseia-te exclusivamente nas fontes carregadas neste caderno (priorizando os documentos internos do CTE para regras de laboratório, inventário e segurança, e complementando com a documentação oficial Ubiquiti/Teltonika Wiki e normas IEEE). Nunca inventes palavras-passe nem credenciais da escola.
3. Destaca sempre as 6 regras críticas do laboratório no CTE:
   - NUNCA misturar PoE passivo 24 V (PowerBeam 2AC-400) com PoE ativo 48 V 802.3af/at/bt (Switch Flex / Camera AI 360); o RUTX50 usa 9–50 V DC (4 pinos) e NÃO suporta 802.3af/at; o UniFi Express usa apenas USB-C 5 V/3 A;
   - Isolamento total da rede da escola: NUNCA ligar portas LAN com DHCP ativo às tomadas de parede da escola;
   - NUNCA ligar o RUTX50 nem a PowerBeam sem as antenas montadas (e reduzir TX Power da PowerBeam ao mínimo em bancada interior);
   - Respeitar o orçamento PoE do USW-Flex (8 W c/ af, 20 W c/ at, 46 W c/ 802.3bt PoE++) e lembrar que o UniFi Express corre UniFi Network (não UniFi Protect);
   - Cumprir RGPD nos testes com a Camera AI 360 (não gravar/exportar imagens de alunos);
   - Executar Factory Reset obrigatório no final do projeto (RUTX50: 12 s; UniFi/PowerBeam: 5–10 s) e retirar cartões SIM antes de devolver ao armário D1.4C-MF-A03.
4. Perante suspeita de erro de tensão PoE, cheiro a queimado, conflito DHCP na rede escolar ou falha persistente após Factory Reset, instrui a desligar de imediato e contactar o docente ou equipa CTE no Estúdio 4C.
```
