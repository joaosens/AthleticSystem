---
name: design-system
description: Identidade Visual "Obsidian HUD", Tokens de Cor/Tipografia, Personalidade "O Sistema", Economia de Ranks e Diretrizes de UI/UX (React + Tailwind + Recharts) do Athletic System.
---

# SKILL: Design System — Obsidian HUD & Personalidade "O Sistema"

> **Roteamento Obrigatório:** Carregue este documento antes de criar ou editar qualquer tela, componente React, arquivo CSS/Tailwind, gráfico Recharts, microcopy da interface ou card compartilhável do *Athletic System*.

---

## 1. Conceito Central & Regra 90/10 (*Biometric Intelligence System*)

O *Athletic System* não deve parecer um jogo de RPG nem uma planilha utilitária de academia. Ele opera como um **sistema operacional tático de performance biológica**: observa dados fisiológicos reais, executa cálculos determinísticos sem viés emocional e classifica a evolução física do atleta com precisão matemática.

- **90% Software Esportivo Premium** *(referências: Whoop, Linear, Apple Watch Ultra)*: credibilidade científica, contraste elevado para leitura rápida em ambiente de academia, hierarquia visual cirúrgica e zero poluição.
- **10% Psicologia Silenciosa de "Sistema"** *(referência: HUD de Solo Leveling)*: sensação de despertar e evolução contínua monitorada por uma inteligência imparcial — expressa exclusivamente por tipografia técnica, logs estruturados, nomenclatura de Ranks e escassez cromática, **jamais** por ornamentos infantis ou fantasia medieval.

### Os 3 Sentimentos-Chave do Core Loop
1. **Instrumento de Precisão (`Registrar` & `Calcular`):** Entre séries na academia, a interface transmite calma, velocidade e legibilidade instantânea.
2. **Vigilância Analítica (`Acompanhar` & `Reavaliar`):** Sensação de que cada carga, repetição, meta e peso corporal estão sendo cruzados silenciosamente para detectar evolução real ou desaceleração.
3. **Prestígio Raro (`Classificar` & Subir de Rank):** Como a interface é sóbria 90% do tempo, conquistar um Rank (`Bronze → Lendário`) ou um novo recorde de $e1RM$ carrega peso de graduação conquistada no treino, não de recompensa gratuita.

---

## 2. Personalidade e Tom de Voz ("O Sistema")

A voz da interface é **serena, direta, analítica, imponente e desprovida de viés emocional**. Ela trata tanto o iniciante quanto o atleta avançado com respeito técnico: nunca infantiliza, nunca usa gírias forçadas e nunca utiliza comemorações artificiais (`🎉🔥💪`).

### Formato Padrão de Mensagens e Logs
```text
TAG EM CAIXA ALTA · Dado objetivo com unidade · Impacto ou ação recomendada
```

### Tabela Comparativa de Microcopy

| Situação | Evitar (Apps Comuns) | Padrão *Athletic System* |
| :--- | :--- | :--- |
| **Recorde Pessoal ($e1RM$)** | *"Uau! Parabéns!! 🎉🔥 Você destruiu no supino hoje!"* | `NOVO RECORDE · Supino Reto · e1RM estimado em 112.5 kg (+3.2%). Rank do exercício: Ouro II.` |
| **Desaceleração / Platô** | *"Que pena, parece que você não evoluiu essa semana 😕"* | `DESACELERAÇÃO DETECTADA · 3 semanas sem progressão de e1RM no Agachamento. Ajuste calórico sugerido no check-in.` |
| **Criação de Meta & Viabilidade** | *"Bora virar monstro! Escolha sua quest épica!"* | `META REGISTRADA · Alvo: 80.0 kg em 12 semanas. Viabilidade: Alta (+1.25 kg/semana). 3 checkpoints definidos.` |
| **Check-in Semanal** | *"Hora de contar como foi sua semana! Como você está? 😊"* | `REAVALIAÇÃO SEMANAL · Aderência de treino: 4/4 sessões. Média calórica: 2.640 kcal. Confirmar peso corporal atual.` |

---

## 3. Paleta "Obsidian HUD" & Tokens CSS / Tailwind

A regra central é a **escassez cromática**: a interface permanece predominantemente monocromática escura para que os dados críticos e os Ranks se destaquem sem ruído visual.

### 3.1. Tokens CSS de Referência (`src/index.css`)

```css
:root {
  /* Superfícies — separação por luminância */
  --bg-void: #080A0F;                 /* Fundo global */
  --bg-surface: #10141D;              /* Cards primários e painéis */
  --bg-elevated: #161C28;             /* Inputs ativos, hover, modais e tooltips */
  --bg-glass: rgba(16, 20, 29, 0.82); /* Apenas barras fixas de navegação com backdrop-blur-md */

  /* Bordas Técnicas (1px sólido) — proibido usar sombras difusas pesadas */
  --border-subtle: rgba(255, 255, 255, 0.07);
  --border-strong: rgba(255, 255, 255, 0.14);
  --border-system: rgba(56, 189, 248, 0.35);

  /* Tipografia / Contraste de Academia */
  --text-primary: #F4F7FB;
  --text-secondary: #94A3B8;
  --text-muted: #526075;

  /* Sinal do Sistema (System Glow — máximo 5% a 10% da área visível) */
  --accent-system: #38BDF8;
  --accent-system-bright: #00D4FF;
  --accent-system-soft: rgba(56, 189, 248, 0.12);

  /* Semântica Funcional */
  --status-positive: #10B981;
  --status-warning: #F59E0B;
  --status-critical: #EF4444;

  /* Escala Exclusiva de Ranks (única fonte de cores metálicas/quentes da UI) */
  --rank-bronze: #CD7F32;
  --rank-silver: #CBD5E1;
  --rank-gold: #FBBF24;
  --rank-platinum: #2DD4BF;
  --rank-diamond: #60A5FA;
  --rank-legendary-crimson: #E11D48;
  --rank-legendary-violet: #C084FC;
}
```

### 3.2. Regras de Uso de Cor
- **Sinal do Sistema (`#38BDF8` / `#00D4FF`):** Restrito a foco ativo de input, barra de progresso de XP/meta, curva principal de tendência e pulso tático do Sistema. Nunca usar como cor de preenchimento de grandes blocos.
- **Cores de Rank (`Bronze → Lendário`):** Reservadas **exclusivamente** aos emblemas, badges, bordas de destaque de conquista e cards compartilháveis de Rank. Proibido aplicar dourado, violeta ou carmesim em botões comuns ou menus genéricos.
- **Profundidade sem Sombras Pesadas:** Nunca empilhar `box-shadow` difuso escuro em cards. A hierarquia de profundidade acontece exclusivamente pela transição `#080A0F` → `#10141D` → `#161C28` somada a bordas de `1px`.

---

## 4. Sistema Tipográfico em 3 Camadas

1. **Display / Títulos & Ranks:** `Space Grotesk` ou `Plus Jakarta Sans` (`font-weight: 600` a `700`, `letter-spacing: -0.02em`). Transmite autoridade geométrica sem estética "gamer".
2. **Interface Geral / Corpo & Rótulos:** `Inter` (`font-weight: 400` a `500`). Máxima legibilidade em listas, formulários e descrições analíticas.
3. **Métricas, Cargas & Logs (`kg`, `reps`, `e1RM`, `kcal`, `XP`):** `JetBrains Mono` com `font-variant-numeric: tabular-nums` **obrigatório** em todo número dinâmico, tabela de séries, cronômetro ou eixo de gráfico para impedir tremor horizontal durante atualizações.

### Regra de Legibilidade Mobile em Academia
- Todo campo `<input>` numérico ou de texto em dispositivos móveis deve ter **`font-size >= 16px`** para impedir o zoom automático do iOS Safari durante o registro entre séries.

---

## 5. Componentes, Usabilidade de Academia, Recharts & Movimento

### 5.1. Cards & Superfícies Base
- `border-radius`: `10px` a `12px` para cards e contêineres; `8px` para botões e inputs.
- Borda contínua de `1px solid var(--border-subtle)` (ou `var(--border-system)` quando o card exibe um alerta ativo do Sistema).
- Espaçamento interno limpo entre `16px` e `24px`, mantendo respiro visual generoso ao redor dos números principais.

### 5.2. Workout Logger (*Gym-Floor UX*)
- **Alvos de toque:** Mínimo de **`44x44px`** em botões de incremento/decremento de carga, confirmação de série e seleção de exercícios.
- **Velocidade entre séries:** Pré-preencher automaticamente carga e repetições sugeridas com base na última sessão válida do mesmo exercício para reduzir o registro a poucos toques.
- **Feedback não-bloqueante:** Quando uma série registrada gera novo recorde de $e1RM$, exibir um banner/toast tático discreto sem bloquear a tela nem interromper o cronômetro ou a série seguinte.

### 5.3. Gráficos (Recharts)
- **Grade:** Proibida grade vertical. Permitir apenas linhas horizontais mínimas (`stroke="rgba(255, 255, 255, 0.04)"`).
- **Eixos:** Rótulos em `JetBrains Mono`, tamanho `11px`, cor `--text-muted` (`#526075`), sem linhas de eixo pesadas.
- **Tooltip:** Fundo `--bg-elevated` (`#161C28`), borda `1px solid var(--border-strong)`, valores alinhados com `tabular-nums`.
- **Dashboard de Atributos (RadarChart):** Polígono limpo com linhas de grade sutis e preenchimento translúcido em `--accent-system-soft` (`rgba(56, 189, 248, 0.12)`) com contorno `#38BDF8`.

### 5.4. Cards Compartilháveis (`9:16` Stories & `4:5` Feed)
- Layout dedicado de alto impacto visual sobre fundo absoluto `--bg-void` (`#080A0F`), com grade técnica sutil, insígnia geométrica do Rank em destaque, salto percentual/absoluto de $e1RM$, força relativa (`x peso corporal`) e assinatura discreta `ATHLETIC SYSTEM`.

### 5.5. Motion & Microinterações
- **Curva padrão:** `cubic-bezier(0.16, 1, 0.3, 1)` com duração seca e óptica entre **`150ms` e `220ms`**.
- **Proibido *bounce* / elástico:** Nenhuma transição deve quicar ou overshootar.
- **Celebração de *Rank Up*:** Contida e imponente — varredura luminosa linear de `450ms` a `600ms` na cor exclusiva do novo Rank alcançado, acompanhada de atualização limpa do emblema e log do Sistema.

---

## 6. Anti-Patterns Estritos (Proibições)

É terminantemente proibido incluir na interface do *Athletic System*:
1. Molduras ornamentadas, bordas medievais, pergaminhos ou texturas de fantasia.
2. Ícones cartoon ou ilustrações de espadas, escudos, poções, monstros ou avatares chibi.
3. Emojis comemorativos no texto de interface ou feedbacks (`🎉`, `🔥`, `💪`, `🚀`, `👏`).
4. Excesso de brilho neon estilo cyberpunk saturado em múltiplos elementos simultâneos.
5. Modais bloqueantes em sequência, pop-ups festivos durante o registro de treino ou banners motivacionais genéricos.
