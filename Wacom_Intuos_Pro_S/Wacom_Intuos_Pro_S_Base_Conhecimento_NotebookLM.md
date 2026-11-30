# Base de Conhecimento — Mesa Digitalizadora Wacom Intuos Pro S (CTE Informático)

> **Documento-fonte mestre para o Google NotebookLM**
> Equipamento: **Mesa Digitalizadora Wacom Intuos Pro Small (`PTH-460`) com Wacom Pro Pen 2**
> Inventário CTE: **INV-042** (5 unidades completas) · Família: **Audiovisual - Design**
> Localização: **Estúdio SC - LMAS** (5 unidades)
> Versão: 1.0 (novembro de 2026) · Língua: Português Europeu (PT-PT)

---

## 1. Resumo do Equipamento e Especificações Oficiais

- **Modelo:** Wacom Intuos Pro Small (`PTH-460`), mesa digitalizadora profissional ultracompacta com ligação **USB-C** e **Bluetooth** integrado.
- **Dimensões e peso:** 269 × 170 × 8,45 mm · **450 g** · design ambidestro (basta rodar 180° e ajustar a orientação no Wacom Center).
- **Área ativa da caneta:** **160 × 100 mm** (6,3 × 3,9 polegadas), resolução de **5080 lpi** (linhas por polegada), reconhecimento multi-toque capacitivo com **interruptor físico Touch ON/OFF** na lateral.
- **Caneta incluída:** **Wacom Pro Pen 2 (`KP-504E`)** — tecnologia de ressonância eletromagnética (EMR) **100% sem pilhas e sem carregamento**, **8 192 níveis de sensibilidade à pressão** (na ponta e na borracha traseira), deteção de **inclinação ±60°** e 2 botões laterais programáveis.
- **Controlos físicos da mesa:**
  - **6 ExpressKeys** personalizáveis por aplicação (ex.: Photoshop, Illustrator, Krita, Blender, Premiere, OneNote).
  - **Touch Ring** capacitivo com **4 funções alternáveis** pelo botão central (indicadas por **4 LEDs brancos** à volta do anel: ex. Zoom, Tamanho do Pincel, Rodar Tela e Scroll/Camadas).
- **Suporte e pontas incluídas:** Suporte de secretária metálico/preto que guarda no interior **10 pontas de substituição** (**6 pontas padrão pretas** de deslizamento suave + **4 pontas de feltro cinzentas** com sensação tipo papel) e integra um **extrator de pontas metálico** na base.
- **Sistemas compatíveis:** Windows 7/10/11 ou superior e macOS 10.12 ou superior, com porta USB-A/USB-C ou Bluetooth.

---

## 2. Regras de Ouro e Cuidados Críticos (CTE · INV-042)

1. **Usar APENAS a Wacom Pro Pen 2 sobre a mesa:** Nunca usar esferográficas, lápis, estiletes metálicos nem pontas de outros tablets na superfície ativa (riscam permanentemente a folha de textura).
2. **Trocar pontas gastas antes que risquem:** Assim que a ponta ficar curta, achatada ou áspera, substituí-la imediatamente usando o **extrator integrado na base do suporte** (nunca usar alicates nem dentes!).
3. **Mapear para 1 monitor e ativar «Forçar proporções»:** Em postos com dois ecrãs, mapear a mesa apenas para o monitor de trabalho e ativar **Forçar proporções** (*Force Proportions*), evitando círculos ovalizados.
4. **Desligar o Touch lateral ao desenhar:** O interruptor físico **Touch ON/OFF** na lateral esquerda evita zooms e riscos acidentais provocados pela palma da mão.
5. **Proteger a Pro Pen 2 contra quedas:** A caneta tem um núcleo de ferrite delicado; pousá-la sempre no suporte ou horizontalmente na secretária (quedas de ponta danificam o sensor de pressão).
6. **Limpeza seca (zero álcool forte/acetona):** Limpar a superfície da mesa apenas com pano de microfibra seco ou muito ligeiramente humedecido em água/limpador antiestático suave. Não pousar objetos pesados nem dobrar o cabo USB-C na ficha.

---

## 3. Indicadores LED e Emparelhamento Bluetooth

### 3.1 Significado do LED de estado (junto ao Touch Ring / porta USB-C)
- **Branco fixo:** Ligada por cabo USB-C e bateria totalmente carregada (aumenta brilho ao interagir).
- **Laranja fixo:** Ligada por cabo USB-C e a carregar bateria (> 10%); utilizável normalmente durante o carregamento.
- **Laranja a piscar:** Bateria fraca (**≤ 10%**) em modo Bluetooth — ligar cabo USB-C.
- **Azul a piscar lento:** Modo de **emparelhamento Bluetooth** (visível como `IntuosPro S`).
- **Azul a piscar rápido:** A tentar reconectar ao último computador emparelhado (fora de alcance ou desligado).
- **Azul fixo:** Ligada com sucesso via Bluetooth.
- **Apagado:** Desligada, em suspensão por inatividade ou bateria descarregada (ou 100% carregada num carregador de parede).

### 3.2 Emparelhar por Bluetooth (passo a passo)
1. **Desligar o cabo USB-C** (com o cabo ligado ao PC, a mesa não entra em modo de emparelhamento Bluetooth).
2. Ligar a mesa no botão lateral e manter premido o **botão central do Touch Ring (~3 s)** até o LED piscar **azul lento**.
3. No computador (Windows/macOS), abrir *Definições → Bluetooth*, procurar **`IntuosPro S`** e clicar em **Emparelhar**. O LED fica **azul fixo**.
4. *Dica CTE em sala de aula:* Com 5 mesas no Estúdio SC - LMAS, **preferir cabo USB-C** para zero latência e evitar cruzamento de emparelhamentos Bluetooth entre postos!

---

## 4. Instalação de Drivers, Mapeamento e Substituição de Pontas

### 4.1 Drivers oficiais (Wacom Center)
- Descarregar e instalar o driver oficial em `https://www.wacom.com/en-us/support/product-support/drivers` (modelo `PTH-460`) e reiniciar o computador se solicitado.
- Em **macOS**, autorizar explicitamente os componentes Wacom em *Definições do Sistema → Privacidade e Segurança → Acessibilidade* e *Monitorização de Entrada*.

### 4.2 Mapeamento de 1 ou 2 ecrãs e modo esquerdino
1. Abrir **Wacom Center** → selecionar a **Intuos Pro S** → **Mapeamento** (*Mapping*).
2. **Área do ecrã:** Escolher *Monitor 1* ou *Monitor 2* (evitar *Todos os ecrãs* quando existem 2 monitores).
3. **Forçar proporções (*Force Proportions*):** Marcar sempre para manter proporção geométrica 1:1 entre o movimento da mão e o traço no monitor.
4. **Orientação (esquerdinos):** Rodar a mesa 180° e mudar a orientação para **ExpressKeys à Direita**.

### 4.3 Substituição segura da ponta da Pro Pen 2
1. Desenroscar a parte superior do **suporte da caneta** para aceder às 10 pontas internas (6 padrão pretas + 4 feltro cinzentas).
2. Encaixar a ponta gasta no pequeno **orifício extrator metálico** da base do suporte, inclinar ligeiramente para prender e puxar **a direito** sem dobrar.
3. Introduzir uma ponta nova a direito até encostar suavemente no fundo. Testar num traço leve.

---

## 5. Resolução Rápida de Problemas (10 Casos)

1. **Sem sensibilidade à pressão no Photoshop/Krita/Illustrator:** Confirmar driver no Wacom Center, testar pressão no Diagnóstico, alternar opção **Usar Tinta do Windows (*Windows Ink*)** em *Mapeamento* e reiniciar a app de desenho.
2. **Cursor atravessa dois monitores e deforma desenhos:** No Wacom Center → *Mapeamento*, limitar *Área do Ecrã* a apenas 1 monitor e ativar **Forçar proporções**.
3. **Palma da mão provoca zoom/traços acidentais:** Colocar o interruptor físico lateral **Touch ON/OFF** na posição **OFF**.
4. **Pro Pen 2 não responde (LED aceso):** Reencaixar cabo USB-C, clicar em **Reiniciar driver** no Wacom Center (ou reiniciar o serviço `Wacom Professional Service` no Windows) e verificar permissões de Acessibilidade em macOS.
5. **Bluetooth não entra em emparelhamento:** Desligar primeiro o cabo USB-C, premir o botão central do Touch Ring ~3 s até piscar azul lento; se bloquear, executar **Reset físico** (10–15 s no orifício Reset junto ao botão de energia com um clipe).
6. **Ponta curta, áspera ou a riscar a mesa:** Substituir imediatamente usando o extrator da base do suporte.
7. **Botões ExpressKeys ou Touch Ring fazem ações erradas:** Premir o botão central do Touch Ring para escolher o modo certo (4 LEDs brancos) ou repor predefinições da app no Wacom Center.
8. **Atraso ou cortes em Bluetooth na sala:** Ligar por cabo USB-C (ligação direta sem interferências nem bateria).
9. **Esquerdino com botões debaixo do pulso:** Rodar a mesa 180° e escolher *ExpressKeys à Direita* no Wacom Center.
10. **Mesa não liga / LED apagado:** Carregar por cabo USB-C ligado diretamente a uma porta USB do PC (evitar hubs passivos) durante pelo menos 15 minutos e premir o botão lateral de Energia.

---

## 6. Checklist de Devolução (6 Pontos)

1. Superfície ativa limpa e seca (sem riscos nem objetos em cima).
2. Caneta **Pro Pen 2** íntegra, sem quedas e com ponta em bom estado.
3. Suporte da caneta bem fechado com as pontas sobresselentes no interior.
4. Cabo **USB-C** retirado pela ficha e enrolado sem dobras apertadas.
5. Mesa desligada no botão lateral (LED apagado) se usada em Bluetooth.
6. Kit completo arrumado na respetiva caixa/posto do **Estúdio SC - LMAS** e anomalias reportadas ao CTE.

---

## 7. Sugestões de Prompts para Usar no NotebookLM (quando o caderno estiver ativo)

- *"Estou a trabalhar com dois monitores e os círculos saem ovalizados no Photoshop. Como configuro a Wacom Intuos Pro S?"*
- *"A caneta move o cursor mas não deteta pressão no Krita/Photoshop. Que definições devo verificar?"*
- *"Como substituo a ponta gasta da Wacom Pro Pen 2 e qual a diferença entre as pontas pretas e as de feltro?"*
- *"Propõe um exercício prático de 30 minutos para alunos principiantes dominarem pressão, inclinação e ExpressKeys na Wacom Intuos Pro S."*
