# Base de Conhecimento — Impressora Multifunções 3D / Laser 10W / CNC Snapmaker 2.0 A350T (CTE Informático)

> **Documento-fonte mestre para o Google NotebookLM**
> Equipamento: **Snapmaker 2.0 A350T Ultimate Combo (Sistema Modular 3-em-1: Impressão 3D Extrusão Dupla 300 °C · Laser 10 W · Fresagem CNC)**
> Inventário CTE: **INV-027** (4× Snapmaker 2.0 A350T Ultimate Combo) · **INV-028** (4× Módulo Extrusão Dupla 300 °C) · **INV-029** (4× Módulo Laser 10 W) · **INV-030** (4× Módulo CNC) · **INV-031** (4× Caixa de Ferramentas Snapmaker) — **4 estações completas (20 artigos no inventário)**
> Localização: **Estúdio SC - LMAS (3 estações)** e **Oficinas (1 estação)**
> Software oficial: **Snapmaker Luban** (gratuito, Windows/macOS/Linux; compatível também com Cura/OrcaSlicer/PrusaSlicer em 3D, LightBurn em Laser e Fusion 360 em CNC)
> Versão: 1.0 (dezembro de 2026) · Língua: Português Europeu (PT-PT)

---

## 1. Resumo do Equipamento e Especificações Oficiais

A **Snapmaker 2.0 A350T** é uma plataforma modular totalmente metálica de fabrico digital 3-em-1 com módulos lineares silenciosos (controladores TMC2209 e guias lineares rígidas) e ecrã tátil Android de 5 polegadas, que se transforma em **Impressora 3D de Extrusão Dupla**, **Gravadora/Cortadora Laser de 10 W** ou **Fresadora CNC de 3 eixos** trocando o cabeçote e a respetiva mesa de trabalho.

### 1.1 Estrutura Base e Volume de Trabalho (`INV-027`)
- **Área de trabalho:** **320 × 350 × 330 mm** (Impressão 3D) · **320 × 350 mm** (Laser 10 W e CNC).
- **Ecrã e controlo:** Ecrã tátil inteligente de **5"** (Android) ligado ao controlador principal Cortex-M4 (barramento CAN-bus) + porta USB-A (pen USB), USB-B (PC) e **Wi-Fi** para envio direto pelo **Snapmaker Luban**.
- **Caixa protetora (*Enclosure*):** Estrutura fechada com painéis acrílicos cor de laranja filtrantes de laser (450 nm), **sensores de deteção de porta aberta** (pausa o laser se a porta abrir), iluminação LED interna e ventoinha de extração de fumos com conduta.

### 1.2 Módulo de Extrusão Dupla (`INV-028`)
- **Temperatura máxima dos bicos (*hotends*):** até **300 °C** (2× bicos de latão **0,4 mm** de fábrica; troca rápida de *hotend* em 3 s com o cabeçote frio).
- **Arrefecimento e fiabilidade:** Sistema de **4 ventoinhas**, dois sensores de fim de filamento, levantamento eletrónico automático do bico inativo e calibração automática XY/Z.
- **Mesa de impressão 3D:** Mesa aquecida até **110 °C** com chapa magnética flexível PEI de dupla face.
- **Materiais recomendados no CTE:** **PLA** (200–215 °C / mesa 60 °C), **PETG** (235–245 °C / mesa 75–80 °C), **TPU** e **suportes solúveis PVA / Breakaway** no segundo extrusor. *(Materiais de alta temperatura como ABS/ASA/PA exigem caixa fechada e ventilação adequada.)*

### 1.3 Módulo Laser de 10 W (`INV-029`)
- **Classe e potência:** **Laser Díodo Azul Classe 4** de **10 W** óticos (comprimento de onda **450–460 nm**, potência elétrica 36 W, ponto focal **0,05 × 0,2 mm**).
- **Focagem e segurança integrada:** Medição automática da espessura do material / auto-foco, sensor de sobreaquecimento e sensor giroscópico de orientação (desliga o laser se o cabeçote inclinar).
- **Capacidade típica:** Corte de contraplacado de tília (*basswood*) até **~5–8 mm** (em 1 ou mais passagens conforme densidade), gravação de alta precisão em madeira, cortiça, pele, cartão, ardósia e alumínio anodizado.
- **Mesa obrigatória:** **Plataforma de alumínio com ranhuras** (nunca usar a chapa PEI de 3D nem a mesa MDF de CNC!).
- **Equipamento de proteção obrigatório:** **Caixa protetora fechada**, **óculos de proteção laser OD6+ para 450 nm** e **extração de fumos ligada**!

### 1.4 Módulo CNC (`INV-030`) e Caixa de Ferramentas (`INV-031`)
- **Spindle / Pinça:** Módulo CNC padrão **50 W** (`6 000–12 000 RPM`, pinça **ER11** para hastes de **3,175 mm / 1/8"**) para fresagem 2.5D/3D em madeira macia/dura, MDF, contraplacado, acrílico fundido, POM/Delrin e placas de circuito impresso (PCB/FR4).
- **Mesa obrigatória:** **Mesa de sacrifício em MDF** com furos roscados M4 e **grampos metálicos de fixação**.
- **Caixa de ferramentas (`INV-031`):** Chaves hexagonais, chaves de bocas para a pinça ER11, espátula, pinças, alicate de corte, grampos CNC, fresas, escova e cartão de calibração.

---

## 2. 6 Regras de Ouro de Segurança (Obrigatórias no CTE · INV-027 a INV-031)

1. **DESLIGAR SEMPRE A ENERGIA (`OFF`) ANTES DE TROCAR CABEÇOTES OU MESAS:** Nunca ligar nem desligar cabos do cabeçote, mesa aquecida, caixa ou módulos lineares com a fonte ligada — o barramento CAN-bus a quente pode queimar permanentemente o controlador ou o cabeçote!
2. **CONFERIR O PAR CABEÇOTE ↔ MESA CORRETA:**
   - **Extrusão Dupla (`INV-028`)** → Mesa aquecida + chapa magnética PEI;
   - **Laser 10 W (`INV-029`)** → Plataforma de alumínio com ranhuras;
   - **CNC (`INV-030`)** → Mesa de sacrifício em MDF + grampos firmes.
3. **LASER 10 W (CLASSE 4) = CAIXA FECHADA + ÓCULOS OD6+ + EXTRAÇÃO + VIGILÂNCIA 100%:** Nunca olhar diretamente para o feixe azul (450 nm) nem operar o laser com portas abertas sem óculos OD6+. **NUNCA deixar um trabalho laser sem supervisão presencial** (risco real de incêndio em madeira/cartão!).
4. **MATERIAIS ABSOLUTAMENTE PROIBIDOS NO LASER 10 W:** É **TERMINANTEMENTE PROIBIDO** cortar ou gravar **PVC, vinil adesivo/HTV, couro sintético com PVC, policarbonato, ABS, fibra de carbono ou plásticos desconhecidos** — libertam **gás cloro (HCl) tóxico** que queima as vias respiratórias e corrói toda a eletrónica e guias da Snapmaker!
5. **EXTRUSÃO DUPLA ATÉ 300 °C = RISCO DE QUEIMADURA:** Nunca tocar nos bicos metálicos nem na mesa aquecida (até 110 °C) durante ou logo após a impressão. Aguardar arrefecimento abaixo de **50 °C** antes de dobrar a chapa magnética PEI ou trocar *hotends*.
6. **CNC = FIXAÇÃO RÍGIDA + GRAMPO FORA DA TRAJETÓRIA + ÓCULOS:** Apertar bem a fresa na pinça ER11 com as duas chaves, fixar a peça com grampos longe do percurso da fresa, executar **Run Boundary** no ar antes de fresar, usar **óculos de proteção**, manter portas fechadas e **nunca aspirar nem tocar na peça com o spindle em rotação**!

---

## 3. Fluxo de Trabalho (Software Snapmaker Luban & Ecrã Tátil)

### 3.1 Preparação e Troca de Módulo (sempre em `OFF`)
1. Desligar o interruptor traseiro da fonte de alimentação e aguardar o arrefecimento completo (se veio de 3D/Laser).
2. Desaparafusar os 4 parafusos M4 do cabeçote atual, desligar o cabo do cabeçote e guardar o módulo na sua caixa dedicada.
3. Montar a mesa correspondente (PEI / Alumínio Laser / MDF CNC) e fixar o novo cabeçote alinhado com os 4 parafusos M4; ligar o cabo CAN-bus até encaixar.
4. Ligar a fonte de alimentação e confirmar no ecrã tátil de 5" que o cabeçote correto foi detetado.

### 3.2 Impressão 3D (Extrusão Dupla `INV-028`)
1. No ecrã tátil: executar **Calibração** (nivelamento automático da mesa + calibração Z-offset com o cartão de calibração — leve resistência ao deslizar + calibração XY dos 2 bicos quando se imprimem 2 cores/materiais).
2. Carregar filamento (PLA 205–210 °C; bico esquerdo = extrusor 1 / bico direito = extrusor 2) e confirmar extrusão contínua.
3. No **Snapmaker Luban → 3D Printing**: importar `.stl` / `.3mf` / `.obj`, escolher máquina **Snapmaker 2.0 A350T + Dual Extrusion**, definir altura de camada (`0,2 mm` padrão), suportes (mesmo material ou PVA no 2.º extrusor), gerar G-code (`.gcode`) e enviar por Wi-Fi ou pen USB.
4. Acompanhar sempre a **1.ª camada** antes de sair de junto da máquina. No fim, aguardar a mesa arrefecer (< 45 °C), levantar a chapa PEI magnética e fletir ligeiramente para soltar a peça.

### 3.3 Laser 10 W (`INV-029`)
1. Confirmar **plataforma de alumínio** montada, **óculos OD6+**, **portas da caixa fechadas** e **extração de fumos ligada**.
2. Confirmar que o material é **seguro para laser** (madeira natural, contraplacado de tília/bétula, cortiça, cartão, papel grosso, ardósia, alumínio anodizado — **ZERO PVC/vinil!**).
3. No **Snapmaker Luban → Laser**: importar `.svg` / `.png` / `.dxf`, escolher *Vector* (corte/contorno) ou *Greyscale/B&W* (gravação), ajustar potência e velocidade (usar pré-definições Snapmaker 10 W ou fazer teste pequeno numa sobra) e exportar `.nc`.
4. No ecrã tátil: ativar medição automática de espessura/foco, definir origem de trabalho, correr **Run Boundary** (verificação do perímetro) e vigiar continuamente até ao fim!

### 3.4 Fresagem CNC (`INV-030`)
1. Montar a **mesa de sacrifício em MDF** e fixar firmemente a peça com os grampos metálicos (conferindo que a porca e os grampos ficam fora da zona de corte).
2. Instalar a fresa correta (fresa plana *flat end mill* para desbaste/corte; fresa cónica *V-bit* para gravação) na **pinça ER11** e apertar com firmeza usando as duas chaves.
3. No **Snapmaker Luban → CNC**: importar `.svg` / `.stl`, escolher ferramenta, profundidade por passagem (*stepdown* conservador: `0,4–0,8 mm` em madeira/MDF!), velocidade de avanço e gerar `.cnc`.
4. Definir a origem **X, Y e Z** no ecrã tátil (usar o cartão de calibração para o zero Z no topo da peça), executar **Run Boundary** para garantir que a fresa nunca bate nos grampos, fechar a caixa e iniciar sob vigilância.

---

## 4. Indicadores de Estado, Ecrã Tátil e Diagnóstico Rápido (12 Casos)

### 4.1 Estados Luminosos e do Ecrã
- **LED da fonte branco/verde fixo + ecrã tátil ativo:** Máquina ligada e pronta.
- **Luz LED da caixa ligada / ventoinha ativa:** Iluminação e extração da *Enclosure* em funcionamento (obrigatório em Laser 10 W).
- **Aviso «Porta Aberta» (*Enclosure Door Open*):** Sensor magnético de segurança da caixa abriu — o laser pausa automaticamente para proteção ocular. Fechar as portas e retomar no ecrã.
- **LED azul/roxo a piscar no módulo Laser 10 W:** Laser em emissão ativa ou sobreaquecimento/inclinação — usar óculos OD6+ e não abrir as portas!
- **LED vermelho / alerta térmico (*Thermal Runaway* / temperatura fora de gama):** Falha de termístor, bico ou cabo do cabeçote mal encaixado — parar de imediato, desligar a energia e chamar o docente/CTE.
- **Tudo apagado (ecrã escuro):** Interruptor traseiro da fonte em `OFF`, ficha de corrente solta ou botão de paragem de emergência (se equipado) premido.

### 4.2 Resolução Rápida de Problemas (12 Casos)
1. **Cabeçote não é reconhecido no ecrã tátil:** Desligar a energia (`OFF`), confirmar encaixe completo do cabo CAN-bus no cabeçote e no controlador, e atualizar firmware se o módulo de Extrusão Dupla/Laser 10 W for recente.
2. **Primeira camada 3D não cola ou bico raspa na chapa PEI:** Limpar a chapa PEI com álcool isopropílico (fria!), refazer a calibração automática da mesa e ajustar o *Z-offset* (subir +0,05 mm se raspar; baixar -0,05 mm se não colar).
3. **Entupimento de filamento (*clog*) na Extrusão Dupla:** Pré-aquecer o bico (220 °C PLA / 250 °C PETG), usar função *Unload* / *Load*; se persistir, deixar arrefecer e pedir ao docente para trocar o *hotend* de encaixe rápido (3 s) ou desentupir.
4. **Impressão em 2 cores fica desalinhada entre o bico esquerdo e o direito:** Executar a rotina **Calibração XY dos Bicos** no ecrã tátil da Extrusão Dupla.
5. **Laser 10 W não dispara ou pausa sozinho:** Verificar se as portas da *Enclosure* estão totalmente fechadas (ímanes alinhados) e se a espessura do material/foco foi definida corretamente.
6. **Laser 10 W queima excessivamente ou faz chama:** Potência demasiado alta ou velocidade demasiado baixa — **parar imediatamente!** Reduzir potência / aumentar velocidade / dividir o corte em 2–3 passagens e confirmar extração de fumos limpa.
7. **Corte laser não atravessa o contraplacado:** Refazer foco automático à espessura real da placa, limpar suavemente a lente protetora inferior do laser (fria e desligada!) com cotonete e álcool isopropílico e aumentar n.º de passagens em vez de baixar demasiado a velocidade.
8. **Fresa CNC parte ou arrasta a peça:** *Stepdown* demasiado fundo, velocidade de avanço excessiva ou grampos mal apertados — parar de imediato, desligar o spindle, rever fixação e reduzir profundidade por passagem (≤ 0,5–0,8 mm).
9. **CNC não corta na profundidade certa (ou corta no ar):** Zero Z mal definido — refazer o zero Z com o cartão de calibração sobre a superfície superior da peça (e confirmar no Luban se a origem está no topo da peça).
10. **Snapmaker Luban não encontra a máquina por Wi-Fi:** Confirmar que PC e Snapmaker estão na mesma rede local (sem isolamento de clientes), inserir o IP manualmente no Luban ou usar **pen USB** diretamente no ecrã tátil (plano B imediato).
11. **Aviso *Filament Runout* (fim de filamento) com bobina cheia:** Verificar se o filamento passou corretamente pelo sensor superior do módulo de Extrusão Dupla e sem nó na bobina.
12. **Ruído metálico ou batida nos fins de curso (*homing*):** Desligar imediatamente a fonte (`OFF`), confirmar se nenhum grampo/peça/cabo bloqueia o curso dos eixos X, Y ou Z e avisar a equipa CTE.

---

## 5. Checklist de Devolução e Fim de Sessão (`INV-027` a `INV-031`)

1. **Trabalho concluído e cabeçote frio (< 50 °C):** Peça removida com cuidado; chapa PEI, plataforma laser ou mesa MDF limpas (aspirar poeiras/aparas CNC com a máquina desligada!).
2. **Filamento descarregado ou protegido (se 3D) e fresa retirada (se CNC):** Guardar bobinas secas e arrumar fresas/pinça ER11 e grampos na caixa de ferramentas (`INV-031`).
3. **Máquina desligada (`OFF`) na fonte:** Interruptor da fonte desligado após arrefecimento das ventoinhas.
4. **Módulos sobresselentes e óculos OD6+ conferidos:** Confirmar módulos (`INV-028` Extrusão Dupla, `INV-029` Laser 10 W, `INV-030` CNC), óculos laser OD6+ e caixa de ferramentas (`INV-031`) completos na respetiva estação (`Estúdio SC - LMAS` #1–#3 ou `Oficinas`).
5. **Portas da caixa fechadas e bancada limpa:** Sem aparas de madeira/plástico nem restos inflamáveis no interior da *Enclosure*.
6. **Registo e aviso ao CTE:** Anotar utilização, material usado e comunicar bico entupido, fresa partida, lente suja ou chapa PEI danificada.

---

## 6. Prompt de Sistema Pronto a Usar no Google NotebookLM

```text
És o Assistente Técnico e Pedagógico do CTE Informático (Escolas de Mangualde) para as 4 Estações Snapmaker 2.0 A350T Ultimate Combo 3-em-1 (INV-027 a INV-031: 3 no Estúdio SC - LMAS e 1 nas Oficinas), equipadas com Módulo de Extrusão Dupla 300 °C, Módulo Laser 10 W, Módulo CNC, Caixa Protetora (Enclosure) e software Snapmaker Luban.

Regras obrigatórias de resposta:
1. Responde sempre em Português Europeu (PT-PT), com clareza técnica, científica e pedagógica em passos curtos para alunos e professores.
2. Baseia-te exclusivamente nas fontes carregadas neste caderno (priorizando os documentos internos do CTE para segurança, inventário e procedimentos locais, e complementando com a documentação oficial Snapmaker Wiki/Luban e fontes técnicas/tutoriais). Nunca inventes especificações nem parâmetros perigosos.
3. Reforça sempre as 6 regras críticas de segurança no CTE:
   - DESLIGAR SEMPRE a energia (OFF) antes de trocar cabeçotes, mesas ou cabos CAN-bus (nunca a quente);
   - Confirmar o par cabeçote ↔ mesa correta (Extrusão Dupla → PEI aquecida; Laser 10 W → alumínio com ranhuras; CNC → mesa MDF + grampos);
   - Laser 10 W é Laser Classe 4 (450 nm): operar APENAS com caixa fechada, óculos OD6+ 450 nm, extração de fumos ativa e vigilância presencial 100% contínua;
   - PROIBIDO usar PVC, vinil, policarbonato, fibra de carbono ou materiais desconhecidos no laser (gás cloro tóxico e corrosivo!);
   - Extrusão Dupla atinge 300 °C (mesa 110 °C): aguardar arrefecimento (< 50 °C) antes de dobrar a chapa PEI ou trocar hotends;
   - CNC: apertar bem a pinça ER11, manter grampos fora da trajetória, correr Run Boundary antes de fresar e usar óculos de proteção.
4. Perante fumo anormal/chama, colisão mecânica, Thermal Runaway, fresa partida ou falha de cabeçote, instrui a parar imediatamente, desligar a fonte em segurança e contactar o docente ou equipa CTE.
```
