// ============================================================================
// Configuração e Especificações Oficiais — DJI RoboMaster TT (Tello Talent)
// CTE Informático · Agrupamento de Escolas de Mangualde (INV-144)
// ============================================================================

export const SPECS = {
  // Espaço interior (unidades Three.js em metros)
  ROOM_SIZE: 4.2,          // Sala 4,2 × 4,2 m
  SAFE_ZONE: 3.0,          // Zona de voo segura delimitada 3,0 × 3,0 m
  CEILING_HEIGHT: 2.6,     // Altura do teto

  // Dimensões reais do RoboMaster TT (em metros)
  DRONE_WIDTH: 0.098,
  DRONE_DEPTH: 0.0925,
  DRONE_HEIGHT: 0.041,
  DEFAULT_SCALE: 1.6,      // Escala didática por omissão para boa legibilidade

  // Limites de voo
  GROUND_Y: 0.032,         // Altura do centro do chassi pousado (escala 1x ajustada)
  TAKEOFF_HEIGHT: 0.80,    // Altura padrão de descolagem (80 cm)
  MIN_FLIGHT_H: 0.15,
  MAX_FLIGHT_H: 2.35,
  FLIP_MIN_HEIGHT: 0.72,
  FLIP_MIN_BATTERY: 50,

  // Câmara frontal oficial
  CAMERA_FOV: 82.6,

  // Sensor infravermelho ToF frontal
  TOF_MAX_RANGE_M: 1.20,   // 1200 mm interior
  TOF_MIN_RANGE_M: 0.04,

  // Mission Pads
  PAD_SIZE: 0.50,          // 50 × 50 cm
  PAD_DETECT_MIN_H: 0.30,
  PAD_DETECT_MAX_H: 1.25,
  PAD_DETECT_RADIUS: 0.36,

  // Bateria LiPo 3,8 V · 1100 mAh (~8 min em voo com módulo ESP32)
  BATTERY_FLIGHT_SECONDS: 480,
  BATTERY_IDLE_SECONDS: 1800,
  BATTERY_LOW: 20,
  BATTERY_CRITICAL: 10,

  // Gestão térmica (°C)
  TEMP_AMBIENT: 27,
  TEMP_FLIGHT_TARGET: 56,
  TEMP_WARN: 75,
  TEMP_MAX: 85,

  // SDK 3.0
  SDK_IP: '192.168.10.1',
  SDK_PORT: 8889,
  SDK_TIMEOUT_S: 15,
  SDK_WARN_S: 11,

  // Velocidades (m/s)
  SPEED_PRESETS: {
    slow: 0.30,
    normal: 0.60,
    fast: 1.00,
  },
  YAW_RATE_RAD: 1.75,      // rad/s (~100°/s)
  MAX_TILT_RAD: 0.24,      // ~14° inclinação visual
};

// ----------------------------------------------------------------------------
// Padrões Oficiais do LED Frontal de Diagnóstico (CTE Base de Conhecimento)
// ----------------------------------------------------------------------------
export const FRONT_LED_DEFS = {
  off: {
    id: 'off',
    label: 'Desligado',
    short: 'OFF',
    color: '#374151',
    cssClass: 'led-off',
    pattern: 'off',
    meaning: 'Aeronave desligada ou sem alimentação.',
    action: 'Ligue o drone no botão de energia do painel Voo.',
  },
  green_ok: {
    id: 'green_ok',
    label: 'Verde (2 piscadelas)',
    short: 'Visão OK',
    color: '#22C55E',
    cssClass: 'led-green',
    pattern: 'double_blink',
    meaning: 'Sistema de visão inferior OK — drone pronto a voar em segurança.',
    action: 'Pode descolar e pilotar manualmente ou ativar o modo SDK.',
  },
  purple_sdk: {
    id: 'purple_sdk',
    label: 'Roxo lento',
    short: 'SDK 3.0',
    color: '#A855F7',
    cssClass: 'led-purple-slow',
    pattern: 'slow_blink',
    meaning: 'Modo SDK 3.0 ligado e pronto a receber comandos (porta UDP 8889).',
    action: 'Envie comandos pela Consola SDK, Blocos ou Python.',
  },
  purple_timeout: {
    id: 'purple_timeout',
    label: 'Roxo rápido',
    short: 'Timeout SDK',
    color: '#C084FC',
    cssClass: 'led-purple-fast',
    pattern: 'fast_blink',
    meaning: 'Sem comandos SDK há mais de 11–15 s. O drone irá aterrar automaticamente.',
    action: 'Envie um comando (ex.: battery?) ou aterre com land.',
  },
  yellow_atti: {
    id: 'yellow_atti',
    label: 'Amarelo lento',
    short: 'Modo ATTI',
    color: '#F59E0B',
    cssClass: 'led-yellow-slow',
    pattern: 'slow_blink',
    meaning: 'Sem posicionamento ótico inferior (ATTI) — o drone pode derivar lateralmente.',
    action: 'Aumente a iluminação da sala ou use piso com contraste / Mission Pads.',
  },
  yellow_wifi: {
    id: 'yellow_wifi',
    label: 'Amarelo rápido',
    short: 'Sem Wi-Fi',
    color: '#FBBF24',
    cssClass: 'led-yellow-fast',
    pattern: 'fast_blink',
    meaning: 'Sem ligação Wi-Fi (à espera de emparelhamento em modo AP).',
    action: 'Ligue-se ao Wi-Fi do drone (RMTT-CTE01) no separador Voo.',
  },
  red_low_bat: {
    id: 'red_low_bat',
    label: 'Vermelho lento',
    short: 'Bateria <20%',
    color: '#EF4444',
    cssClass: 'led-red-slow',
    pattern: 'slow_blink',
    meaning: 'Bateria baixa (< 20%). Novas descolagens bloqueadas por segurança.',
    action: 'Aterre imediatamente e troque por uma bateria carregada e fria.',
  },
  red_crit_bat: {
    id: 'red_crit_bat',
    label: 'Vermelho rápido',
    short: 'Bat. Crítica',
    color: '#DC2626',
    cssClass: 'led-red-fast',
    pattern: 'fast_blink',
    meaning: 'Bateria crítica (≤ 10%)! Aterragem de proteção automática ativada.',
    action: 'Aguarde a aterragem, desligue e recarregue a bateria.',
  },
  red_error: {
    id: 'red_error',
    label: 'Vermelho fixo',
    short: 'Erro Crítico',
    color: '#DC2626',
    cssClass: 'led-red-solid',
    pattern: 'solid',
    meaning: 'Erro crítico, colisão, sobreaquecimento (>85 °C) ou inclinação anómala.',
    action: 'Desligue/reinicie o drone, verifique hélices A/B e deixe arrefecer.',
  },
};

// ----------------------------------------------------------------------------
// Cenários de Sala Disponíveis
// ----------------------------------------------------------------------------
export const SCENARIOS = {
  free: {
    id: 'free',
    name: 'Sala Livre (3×3 m)',
    description: 'Estúdio 4C livre com zona segura delimitada e 2 Mission Pads (m1 e m2).',
  },
  arches: {
    id: 'arches',
    name: 'Circuito de Arcos',
    description: '3 arcos luminosos a diferentes alturas para treino de pilotagem e FPV.',
  },
  pads: {
    id: 'pads',
    name: 'Campo Mission Pads (m1–m4)',
    description: '4 Mission Pads em quadrado (1,4 m) para aterragens de precisão e comandos go/jump.',
  },
  tof: {
    id: 'tof',
    name: 'Corredor Sensor ToF',
    description: 'Parede obstáculo frontal a ~1,25 m para testar deteção automática com EXT tof?.',
  },
};

// ----------------------------------------------------------------------------
// 8 Missões Progressivas (Pedagogia CTE)
// ----------------------------------------------------------------------------
export const MISSIONS = [
  {
    id: 'm1_preflight',
    number: 1,
    title: 'Arranque Seguro',
    mode: 'Pré-voo + Manual',
    scenario: 'free',
    summary: 'Complete a checklist pré-voo, descole em segurança, mantenha o drone estável (hover) durante 4 segundos e aterre suavemente.',
    steps: [
      { id: 'preflight', text: 'Completar a Checklist Pré-Voo (protetores, hélices, bateria, sala)' },
      { id: 'takeoff', text: 'Descolar (tecla T ou botão Descolar)' },
      { id: 'hover', text: 'Manter voo estável durante 4 segundos' },
      { id: 'land', text: 'Aterrar suavemente (tecla L ou botão Aterrar)' },
    ],
  },
  {
    id: 'm2_axes',
    number: 2,
    title: 'Controlo de Eixos',
    mode: 'Manual (Modo 2)',
    scenario: 'free',
    summary: 'Suba até pelo menos 120 cm de altitude, execute uma volta completa de 360° no local e aterre próximo do centro.',
    steps: [
      { id: 'alt120', text: 'Atingir altitude ≥ 120 cm (tecla W ou stick esquerdo)' },
      { id: 'yaw360', text: 'Rodar 360° acumulados (teclas A / D)' },
      { id: 'land_center', text: 'Aterrar a menos de 40 cm do ponto central' },
    ],
  },
  {
    id: 'm3_square',
    number: 3,
    title: 'Perímetro Quadrado',
    mode: 'Manual (Modo 2)',
    scenario: 'free',
    summary: 'Ative o Rasto 3D e visite os 4 balizadores luminosos nos cantos da zona segura sem tocar nas paredes.',
    steps: [
      { id: 'wp1', text: 'Passar no balizador 1 (Frente-Esquerda)' },
      { id: 'wp2', text: 'Passar no balizador 2 (Frente-Direita)' },
      { id: 'wp3', text: 'Passar no balizador 3 (Trás-Direita)' },
      { id: 'wp4', text: 'Passar no balizador 4 (Trás-Esquerda) e aterrar' },
    ],
  },
  {
    id: 'm4_arches',
    number: 4,
    title: 'Circuito de Arcos (FPV)',
    mode: 'Manual / FPV',
    scenario: 'arches',
    summary: 'Atravessar os 3 arcos luminosos do Estúdio 4C a diferentes alturas. Experimente alternar para a câmara FPV!',
    steps: [
      { id: 'arch1', text: 'Atravessar o Arco 1 (Baixo · 75 cm)' },
      { id: 'arch2', text: 'Atravessar o Arco 2 (Alto · 135 cm)' },
      { id: 'arch3', text: 'Atravessar o Arco 3 (Médio · 95 cm) e aterrar' },
    ],
  },
  {
    id: 'm5_pads',
    number: 5,
    title: 'Precisão em Mission Pads',
    mode: 'Manual ou SDK',
    scenario: 'pads',
    summary: 'Ative a deteção de Mission Pads (mon), descole do Pad m1, sobrevoe m2 e aterre com precisão no centro do Pad m3.',
    steps: [
      { id: 'mon', text: 'Ativar leitura de Mission Pads (botão ou comando mon)' },
      { id: 'over_m2', text: 'Detetar o Mission Pad m2 em voo' },
      { id: 'land_m3', text: 'Aterrar exatamente sobre o Mission Pad m3' },
    ],
  },
  {
    id: 'm6_diag',
    number: 6,
    title: 'Diagnóstico de Emergência',
    mode: 'Simulador de Avarias',
    scenario: 'free',
    summary: 'Observe o LED frontal em 3 situações críticas e recupere o drone para estado Verde (Visão OK) sem colidir.',
    steps: [
      { id: 'fix_atti', text: 'Corrigir Modo ATTI (LED amarelo lento) aumentando a luz / piso' },
      { id: 'fix_bat', text: 'Resolver alerta de Bateria Baixa (< 20%) trocando de bateria' },
      { id: 'fix_heat', text: 'Resolver sobreaquecimento arrefecendo / reiniciando o drone' },
    ],
  },
  {
    id: 'm7_blocks',
    number: 7,
    title: 'Coreografia & Matriz 8×8',
    mode: 'Blocos (Mind+)',
    scenario: 'free',
    summary: 'No separador Blocos, crie um programa que descole, exiba texto ou ícone na matriz LED 8×8, mude a cor do LED RGB, rode 90° e aterre.',
    steps: [
      { id: 'blk_run', text: 'Executar um programa criado no Editor de Blocos' },
      { id: 'blk_mled', text: 'Ativar texto ou desenho na Matriz LED 8×8 durante o voo' },
      { id: 'blk_rgb', text: 'Alterar a cor do LED RGB e concluir aterragem em segurança' },
    ],
  },
  {
    id: 'm8_python_tof',
    number: 8,
    title: 'Voo Autónomo com ToF (Python)',
    mode: 'Python (djitellopy)',
    scenario: 'tof',
    summary: 'No separador Python, execute um script seguro com try / finally: tello.land() que avance até detetar o obstáculo a < 50 cm (EXT tof?), acenda o LED vermelho e aterre.',
    steps: [
      { id: 'py_try', text: 'Usar estrutura try / finally com tello.land() no código Python' },
      { id: 'py_tof', text: 'Ler distância do sensor ToF (< 500 mm) face ao obstáculo' },
      { id: 'py_red_land', text: 'Acender LED RGB vermelho e aterrar automaticamente' },
    ],
  },
];

// ----------------------------------------------------------------------------
// Exemplos Prontos de Python (djitellopy) — Alinhados com o CTE
// ----------------------------------------------------------------------------
export const PYTHON_TEMPLATES = {
  safe_first: {
    name: '1. Primeiro Voo Seguro (CTE)',
    code: `from djitellopy import Tello
import time

tello = Tello()
tello.connect()
print("Bateria:", tello.get_battery(), "%")

try:
    tello.takeoff()
    tello.send_command_with_return("EXT led 0 255 120")
    tello.move_forward(50)
    tello.rotate_clockwise(180)
    tello.move_forward(50)
    tello.rotate_clockwise(180)
finally:
    tello.land()
`,
  },
  square_60: {
    name: '2. Quadrado 60 cm + Matriz 8×8',
    code: `from djitellopy import Tello
import time

tello = Tello()
tello.connect()

try:
    tello.send_command_with_return("EXT mled l b 2 CTE")
    tello.takeoff()
    for i in range(4):
        tello.send_command_with_return("EXT led 18 135 111")
        tello.move_forward(60)
        tello.rotate_clockwise(90)
    tello.send_command_with_return("EXT mled s r !")
finally:
    tello.land()
`,
  },
  tof_obstacle: {
    name: '3. Paragem Automática com ToF (Missão 8)',
    code: `from djitellopy import Tello
import time

tello = Tello()
tello.connect()

try:
    tello.send_command_with_return("EXT led 0 180 255")
    tello.send_command_with_return("EXT mled l b 2 TOF")
    tello.takeoff()
    for passo in range(6):
        dist = int(tello.send_command_with_return("EXT tof?"))
        print("Distância ToF (mm):", dist)
        if dist < 500:
            print("Obstáculo detetado! A travar...")
            tello.send_command_with_return("EXT led 255 30 30")
            tello.send_command_with_return("EXT mled s r X")
            break
        tello.move_forward(25)
        time.sleep(0.3)
finally:
    tello.land()
`,
  },
  mission_pads: {
    name: '4. Salto entre Mission Pads (m1 → m2)',
    code: `from djitellopy import Tello

tello = Tello()
tello.connect()

try:
    tello.send_command_with_return("mon")
    tello.send_command_with_return("mdirection 0")
    tello.takeoff()
    tello.send_command_with_return("EXT mled s p 1")
    tello.send_command_with_return("go 0 0 80 40 m2")
    tello.send_command_with_return("EXT led 168 85 247")
    tello.send_command_with_return("go 0 0 80 40 m3")
finally:
    tello.land()
`,
  },
  unsafe_demo: {
    name: '5. Exemplo Sem Proteção (Testar Auditor)',
    code: `from djitellopy import Tello

tello = Tello()
tello.connect()
tello.takeoff()
tello.move_forward(120)
tello.land()
`,
  },
};

// ----------------------------------------------------------------------------
// Exemplos Prontos de Blocos (Estilo Mind+)
// ----------------------------------------------------------------------------
export const BLOCK_TEMPLATES = {
  choreography: {
    name: 'Coreografia CTE + Matriz 8×8 (Missão 7)',
    blocks: [
      { type: 'command' },
      { type: 'ext_mled_text', dir: 'l', color: 'b', speed: 2, text: 'CTE' },
      { type: 'ext_led', r: 18, g: 135, b: 111 },
      { type: 'takeoff' },
      { type: 'repeat_start', times: 4 },
      { type: 'move', dir: 'forward', dist: 50 },
      { type: 'rotate', dir: 'cw', deg: 90 },
      { type: 'repeat_end' },
      { type: 'ext_led', r: 204, g: 204, b: 101 },
      { type: 'ext_mled_icon', icon: 'smile' },
      { type: 'wait', seconds: 1.5 },
      { type: 'land' },
    ],
  },
  tof_guard: {
    name: 'Vigia ToF com Aviso Vermelho',
    blocks: [
      { type: 'command' },
      { type: 'ext_led', r: 0, g: 170, b: 255 },
      { type: 'takeoff' },
      { type: 'repeat_start', times: 4 },
      { type: 'if_tof_lt', cm: 50, action: 'warn_land' },
      { type: 'move', dir: 'forward', dist: 30 },
      { type: 'repeat_end' },
      { type: 'land' },
    ],
  },
  pad_hop: {
    name: 'Ir do Pad m1 até ao Pad m3',
    blocks: [
      { type: 'command' },
      { type: 'mon' },
      { type: 'takeoff' },
      { type: 'go_pad', pad: 'm2', height: 80, speed: 45 },
      { type: 'ext_led', r: 168, g: 85, b: 247 },
      { type: 'go_pad', pad: 'm3', height: 80, speed: 45 },
      { type: 'land' },
    ],
  },
};
