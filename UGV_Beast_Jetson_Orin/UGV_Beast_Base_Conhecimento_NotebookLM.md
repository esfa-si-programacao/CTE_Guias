# Base de Conhecimento — Robô AI UGV Beast PT Jetson Orin com ROS 2 (CTE Informático)

> **Documento-fonte mestre para o Google NotebookLM**
> Equipamento: **Robô AI UGV Beast PT Jetson Orin ROS2 Kit (EU)** — Waveshare SKU **29231**, com **NVIDIA Jetson Orin Nano 4 GB**
> Inventário CTE: **INV-002** (5 unidades) · Família: **Programação e Robótica**
> Localização: **Armário `D1.4C-MF-A04`** (confirmar: o inventário regista 5 unidades, mas a distribuição por locais soma 6 — Estúdio SC - LMAS 3, TEC1 2, Oficinas 1)
> Versão: 1.0 (dezembro de 2026) · Língua: Português Europeu (PT-PT)
> Estado do caderno IA: **em preparação**

---

## 1. Resumo do Equipamento e Especificações Oficiais

- **Tipo:** robô móvel terrestre (UGV — *Unmanned Ground Vehicle*) de **lagartas**, com carroçaria em **alumínio de 2 mm**, desenhado para exploração, IA e ROS 2.
- **Computador principal:** **NVIDIA Jetson Orin Nano 4 GB** com **Ubuntu 22.04**. Corre a aplicação principal (Flask, painel web na porta **5000**), o **JupyterLab** (porta **8888**) e o **ROS 2 Humble** dentro de um **contentor Docker**.
- **Controlador inferior:** **ESP32** — controlo PID dos 2 motores com encoders, IMU, ecrã OLED, servos do pan-tilt e saídas para LED. Recebe comandos do Jetson por porta série.
- **Mobilidade:** lagartas com **2 rodas motrizes**, **raio de viragem 0** (roda no próprio lugar), altura ao solo **26 mm**.
- **Dimensões e peso:** **196 × 231 × 286 mm**, **~2,9 kg** (versão com Jetson Orin Nano).
- **Sensores:**
  - **LiDAR D500 360°** — mapas 2D (SLAM), deteção de obstáculos e navegação.
  - **Câmara de profundidade OAK-D Lite** — visão estéreo, mapas 3D e IA.
  - **Câmara grande-angular de 5 MP** no **pan-tilt de 2 eixos** (servos de barramento ST3215, 30 kg·cm, 360° na horizontal).
  - **IMU** no ESP32.
- **Iluminação:** **projetor LED** de alta luminosidade junto ao pan-tilt.
- **Energia:** **módulo UPS 3S** com **3 pilhas 18650** (compradas à parte; recomendado ≥ 2200 mAh e descarga 4C), **carregador 12,6 V 2 A**; o robô **pode ser usado enquanto carrega**.
- **Ecrã OLED (4 linhas):** **E** = IP por cabo (ou «No Ethernet»), **W** = IP Wi-Fi (**192.168.50.5** em hotspot), portas **5000** e **8888**, e modo **AP/STA** com tempo de uso e sinal (RSSI).
- **Rede de fábrica:** hotspot **`AccessPopup`** com IP **192.168.50.5**. As palavras-passe (hotspot, utilizador `jetson`, `root` do contentor) **não são publicadas** no portal: são fornecidas pelo professor/CTE.

---

## 2. Regras de Ouro e Cuidados Críticos (CTE · INV-002)

1. **Pilhas 18650 com a polaridade certa:** se o **LED do módulo de pilhas acender**, há uma pilha invertida. **Não ligar nem carregar** — pode sobreaquecer ou explodir. Usar sempre 3 pilhas iguais (mesma marca, lote e idade).
2. **Só no chão, numa zona delimitada:** pelo menos **2 × 2 m** livres de mochilas, cabos e pés, longe de escadas. **Nunca** pôr o robô a andar em cima de mesas (pesa quase 3 kg e não deteta beiras).
3. **Velocidade baixa e alguém pronto a parar:** botão parar no painel web, **tecla K** no `keyboard_ctrl` ou **Ctrl+C** no programa.
4. **Mãos fora das lagartas e do pan-tilt:** levantar o robô só pelo chassis e parado; não forçar o pan-tilt à mão.
5. **Encerrar o Jetson antes de desligar:** `sudo shutdown -h now` (ou encerrar no JupyterLab), esperar ~20 s até o OLED apagar e **só depois** colocar o interruptor em OFF.
6. **Sem água nem pancadas:** o robô não é à prova de água nem resiste a quedas.

---

## 3. Ligar, Rede e Acesso

### 3.1 Primeira utilização
1. Interruptor em OFF; colocar as 3 pilhas 18650 com + / − corretos; confirmar o LED do módulo apagado.
2. Ligar o carregador 12,6 V 2 A para ativar o módulo UPS.
3. Interruptor em ON e aguardar **1–2 minutos**; o OLED mostra os IP.

### 3.2 Modos de rede
- **AP (hotspot `AccessPopup`):** o portátil liga-se à rede do robô e usa `http://192.168.50.5:5000` (painel) ou `:8888` (JupyterLab).
- **STA (rede da escola):** o robô liga-se a uma rede conhecida (configurada pelo CTE com `sudo nmcli d wifi connect <ssid> password <palavra-passe>` depois de desinstalar o AccessPopup) e o OLED mostra o IP atribuído; o portátil tem de estar na mesma rede.

### 3.3 Painel web (porta 5000)
Vídeo em tempo real, mover o robô e o pan-tilt, projetor LED, zoom digital, fotografias e vídeo, tensão das pilhas e uso do CPU. O recetor USB do comando sem fios liga-se **ao portátil** quando se usa o painel web.

### 3.4 JupyterLab (porta 8888)
Notebooks oficiais em Python (OpenCV, MediaPipe, chassis, pan-tilt, luzes) e Terminal do Jetson. **Só um programa pode usar a câmara/ESP32 de cada vez**: usar *Kernel → Shut Down Kernel* antes de abrir outro notebook.

---

## 4. ROS 2 Humble (Docker)

### 4.1 Preparar
1. Parar a aplicação principal: `top` → anotar PID do `python` → `kill -9 <PID>` (o painel :5000 fica parado até reiniciar o robô).
2. `cd /home/jetson/ugv_ws` → `sudo chmod +x ros2_humble.sh remotessh.sh` → `./ros2_humble.sh` → opção **1**.
3. SSH ao contentor: IP do robô, **porta 23**, utilizador `root` (palavra-passe do CTE). MobaXterm permite ver janelas gráficas (RViz).
4. Para um robô dedicado só a ROS 2, comentar a linha `@reboot … app.py` em `crontab -e`.

### 4.2 Comandos principais
- Chassis + LiDAR + RViz: `ros2 launch ugv_bringup bringup_lidar.launch.py use_rviz:=true`
- Teclado: `ros2 run ugv_tools keyboard_ctrl` — **U/I/O** frente (esq./frente/dir.), **J/L** rodar, **K parar**, **M/,/.** trás. A janela tem de estar selecionada.
- Comando sem fios: `ros2 launch ugv_tools teleop_twist_joy.launch.py` — tecla por baixo de **R** bloqueia/desbloqueia; joystick esquerdo avança/recua, direito vira.
- Modelo correto no RViz: `export UGV_MODEL=ugv_beast` e `source ~/.bashrc`.
- Mapeamento + navegação: `ros2 launch ugv_nav slam_nav.launch.py use_rviz:=true`
- Exploração automática (só em sala pequena e fechada): `ros2 launch explore_lite explore.launch.py`
- Guardar mapa: `cd /home/ws/ugv_ws` → `chmod +x ./save_2d_gmapping_map.sh` → `./save_2d_gmapping_map.sh` (grava `map.pgm` + `map.yaml` em `src/ugv_main/ugv_nav/maps`).
- Navegação Nav2 no RViz: *2D Pose Estimate* (posição inicial) e *Nav2 Goal* (destino).
- Outros tutoriais oficiais: mapas 3D com a OAK-D Lite (n.º 5), controlo web e por linguagem natural (n.º 8 e 9), simulação Gazebo (n.º 11).

---

## 5. Luzes, Ecrã e Indicadores

| Indicador | Significado | O que fazer |
|---|---|---|
| OLED com 4 linhas e IP | Robô pronto | Abrir `http://IP:5000` |
| LED do módulo de pilhas aceso | Pilha 18650 invertida | Não ligar nem carregar; corrigir polaridade |
| Carregador vermelho | A carregar | Pode usar o robô parado; não tapar |
| Carregador verde | Carga completa | Retirar o carregador |
| Jetson ligado, OLED sem IP > 2 min | App principal parada ou sem hotspot | Encerrar e reiniciar; avisar CTE se persistir |
| Tudo apagado | Interruptor OFF, pilhas vazias/mal colocadas, proteção UPS | Verificar pilhas, ligar carregador uns minutos |

*(As cores do LED do carregador devem ser confirmadas no carregador fornecido.)*

---

## 6. Resolução Rápida de Problemas (12 Casos)

1. **Não liga:** interruptor, pilhas, polaridade; carregador alguns minutos para reativar o UPS.
2. **LED do módulo de pilhas aceso:** pilha invertida — não carregar; corrigir e inspecionar.
3. **OLED sem IP após 2 min:** verificar `crontab` (`app.py`) e AccessPopup; `sudo reboot`.
4. **Hotspot não aparece:** robô em STA (ver linha W) ou AccessPopup desinstalado.
5. **Painel :5000 não abre:** escrever a porta; mesma rede; reiniciar se foi usado ROS 2.
6. **Robô não anda:** tensão baixa (< ~10,5 V), dois programas a controlar o ESP32, bringup não lançado, lagarta presa.
7. **SSH porta 23 recusado:** iniciar `./ros2_humble.sh` (opção 1); porta 23 = contentor, 22 = Ubuntu.
8. **RViz com outro modelo:** `export UGV_MODEL=ugv_beast`.
9. **LiDAR sem pontos:** usar `bringup_lidar`, verificar tópico `/scan`, limpar a janela do LiDAR.
10. **Câmara sem imagem:** outro programa a usar a câmara; fechar kernels/nós; `ls /dev/video*`.
11. **Reinícios / bateria curta:** pilhas fracas ou desiguais; usar a carregar; desligar LED; trocar as 3 em conjunto.
12. **Jetson lento/quente:** fechar processos, correr o RViz no PC, desobstruir ventilação.

---

## 7. Checklist de Devolução (6 Pontos · Armário D1.4C-MF-A04)

1. Nós ROS 2 e notebooks fechados; mapas e código copiados para o PC/pen do grupo.
2. Jetson encerrado (`sudo shutdown -h now`), OLED apagado e **só depois** interruptor em OFF.
3. Pilhas a carregar com o carregador 12,6 V 2 A (até LED verde); comunicar pilhas quentes ou danificadas.
4. LiDAR, lentes (pan-tilt e OAK-D Lite) e lagartas limpos com pano de microfibra seco.
5. Acessórios completos: carregador, comando sem fios + recetor USB (se requisitado), cabos.
6. Robô arrumado no armário `D1.4C-MF-A04` (`INV-002`) com o n.º do robô e ocorrências comunicadas ao CTE.

---

## 8. Projetos para a Aula

1. **Inspeção remota pelo painel web** (iniciante, robô parado): IP/portas, pan-tilt, fotografias.
2. **Percurso de cones por teleoperação** (iniciante): latência, rotação no lugar, paragem.
3. **Seguidor de cor com OpenCV no JupyterLab** (intermédio): HSV, máscaras, controlo do pan-tilt.
4. **Mapa SLAM da sala e navegação até à porta** (intermédio): LiDAR, grelha de ocupação, Nav2.
5. **Primeiro nó ROS 2 em Python** (avançado): publicar `geometry_msgs/Twist` em `/cmd_vel` com `try/finally` a enviar velocidade zero.

Ideias interdisciplinares: Programação/IA (ROS 2, visão computacional), Matemática/Física (cinemática, odometria), Eletrónica (pilhas em série 3S, PID), Geografia (mapas e escalas), Dias Abertos (visita guiada autónoma).

---

## 9. Sugestões de Prompts para Usar no NotebookLM (quando o caderno estiver ativo)

- *"Liguei o UGV Beast e o OLED não mostra nenhum IP passados 3 minutos. O que devo verificar, por ordem?"*
- *"Quero fazer um mapa da sala com o LiDAR do UGV Beast e guardá-lo. Quais são os comandos ROS 2, passo a passo?"*
- *"O LED do módulo das pilhas acendeu depois de as trocar. É perigoso? O que faço?"*
- *"Prepara-me uma aula de 90 minutos para o 11.º ano sobre ROS 2 com o UGV Beast, com objetivos, tarefas e avaliação."*
- *"Qual é a diferença entre usar o painel web na porta 5000 e o ROS 2, e porque não posso usar os dois ao mesmo tempo?"*

---

## 10. Fontes Oficiais

- Wiki Waveshare UGV Beast Jetson Orin ROS2: https://www.waveshare.com/wiki/UGV_Beast_Jetson_Orin_ROS2
- Produto (SKU 29231): https://www.waveshare.com/ugv-beast-pt-jetson-orin-ros2-kit.htm?sku=29231
- Tutoriais ROS 2 n.º 1 (Preparação), n.º 3 (Joystick/Teclado) e n.º 7 (Navegação e SLAM) na wiki Waveshare
- Código-fonte: https://github.com/waveshareteam/ugv_jetson
