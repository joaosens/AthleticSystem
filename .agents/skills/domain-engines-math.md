---
name: domain-engines-math
description: Especificação determinística e contratos matemáticos dos 4 Engines fisiológicos e de progressão (Nutrition, Performance, Ranking & Gamification, Goal & Progression Intelligence) do Athletic System.
---

# SKILL: Contrato Matemático Determinístico dos Engines

> **Roteamento Obrigatório:** Carregue este documento sempre que implementar ou alterar qualquer cálculo fisiológico, fórmula de $e1RM$, coeficientes de força relativa, regras de Rank/XP, análise de viabilidade de metas ou detecção de desaceleração no frontend (`frontend/src/api.ts`) ou no backend (`backend/app/engines/`).

---

## 1. Nutrition Engine (Metabolismo Basal, TDEE e Macronutrientes)

### 1.1. Metabolismo Basal (Equação Mifflin-St Jeor)
- **Masculino:**
  $$\text{BMR} = 10 \times \text{pesoKg} + 6.25 \times \text{alturaCm} - 5 \times \text{idade} + 5$$
- **Feminino:**
  $$\text{BMR} = 10 \times \text{pesoKg} + 6.25 \times \text{alturaCm} - 5 \times \text{idade} - 161$$

### 1.2. Gasto Energético Total Diário (TDEE)
Multiplicadores padronizados de atividade física semanal:
- `1.35`: Levemente ativo (1–2 treinos/semana)
- `1.55`: Moderadamente ativo (3–4 treinos/semana)
- `1.725`: Altamente ativo (5–6 treinos/semana)
- `1.90`: Atleta / volume diário elevado (6–7 sessões intensas/semana)

$$\text{TDEE} = \text{round}(\text{BMR} \times \text{fatorAtividade})$$

### 1.3. Meta Calórica por Objetivo
- **Cutting (Déficit controlado):** $\text{TDEE} - 450\text{ kcal}$ (piso de segurança mínimo igual a $\text{round}(\text{BMR} \times 1.05)$)
- **Manutenção:** $\text{TDEE}$
- **Bulking (Superávit limpo):** $\text{TDEE} + 300\text{ kcal}$

### 1.4. Distribuição de Macronutrientes
- **Proteína:**
  - `cutting`: `2.2 g/kg` de peso corporal (`4 kcal/g`)
  - `maintenance` / `bulking`: `2.0 g/kg` de peso corporal (`4 kcal/g`)
- **Gorduras:** `0.85 g/kg` de peso corporal (`9 kcal/g`)
- **Carboidratos:** $\max\left(50,\ \text{round}\left(\frac{\text{metaCalórica} - (\text{proteínaKcal} + \text{gorduraKcal})}{4}\right)\right)$

---

## 2. Performance Engine ($e1RM$, Volume e Força Relativa)

### 2.1. Estimativa de 1RM ($e1RM$ — Epley Modificada com Teto de Repetições)
- Para `reps <= 0` ou `weight <= 0`: retorna `0`.
- Para `reps === 1`: retorna `round(weight * 10) / 10`.
- Para `reps > 1` (teto de validade fisiológica em `20` repetições):
  $$e1RM = \frac{\text{round}\left(\text{weight} \times \left(1 + \frac{\min(\text{reps},\ 20)}{30}\right) \times 10\right)}{10}$$

### 2.2. Volume Total e Força Relativa
- **Volume da série:** $\text{weight} \times \text{reps}$
- **Volume da sessão:** $\sum (\text{weight}_i \times \text{reps}_i)$
- **Força Relativa ($RS$):**
  $$RS = \frac{\text{round}\left(\frac{e1RM}{\text{pesoCorporalKg}} \times 100\right)}{100}$$

---

## 3. Ranking & Gamification Engine (`Bronze → Lendário`, XP e Atributos)

### 3.1. Curva Base de Múltiplos de Peso Corporal
Os 6 patamares correspondem aos seguintes múltiplos-base sobre o peso corporal ajustado pelo `standardFactor` do exercício e pelo fator de sexo metabólico:

| Tier | Código | Multiplicador Base | Cor Exclusiva (`design-system.md`) |
| :--- | :--- | :--- | :--- |
| **Bronze** | `bronze` | `0.45` (piso) | `#CD7F32` |
| **Prata** | `silver` | `0.72` | `#CBD5E1` |
| **Ouro** | `gold` | `1.00` | `#FBBF24` |
| **Platina** | `platinum` | `1.28` | `#2DD4BF` |
| **Diamante** | `diamond` | `1.55` | `#60A5FA` |
| **Lendário** | `legendary` | `1.85` (teto de referência) | `#E11D48` / `#C084FC` |

### 3.2. Fator de Ajuste por Sexo Metabólico e Região
- **Masculino:** `1.00` (membros superiores e inferiores).
- **Feminino:** `0.68` para exercícios com `limbZone = "upper"`; `0.78` para exercícios com `limbZone = "lower"` ou `core`.

Para qualquer exercício com `standardFactor`:
$$\text{RS}_{\text{tier}} = \text{baseMultiplier}_{\text{tier}} \times \text{standardFactor} \times \text{sexZoneFactor}$$

*Exemplos calibrados de `standardFactor` (Masculino):*
- Supino Reto com Barra: `1.10` (`Ouro ≈ 1.10x`, `Lendário ≈ 2.04x`)
- Agachamento Livre: `1.50` (`Ouro ≈ 1.50x`, `Lendário ≈ 2.78x`)
- Levantamento Terra: `1.80` (`Ouro ≈ 1.80x`, `Lendário ≈ 3.33x`)
- Desenvolvimento Militar: `0.75` (`Ouro ≈ 0.75x`, `Lendário ≈ 1.39x`)
- Remada Curvada: `1.00` (`Ouro ≈ 1.00x`, `Lendário ≈ 1.85x`)
- Barra Fixa (peso corporal + adicional): `1.35` (`Ouro ≈ 1.35x`, `Lendário ≈ 2.50x`)
- Leg Press 45°: `2.60` (`Ouro ≈ 2.60x`, `Lendário ≈ 4.81x`)

### 3.3. Divisões Internas e Micro-Progressão (`III`, `II`, `I`)
- Dado o intervalo $[\text{RS}_{\text{tier}},\ \text{RS}_{\text{nextTier}})$, calcula-se o progresso percentual linear dentro do tier atual (`0` a `100%`):
  - `0%` a `33.3%`: Divisão **`III`**
  - `33.4%` a `66.6%`: Divisão **`II`**
  - `66.7%` a `99.9%`: Divisão **`I`**
- Ao atingir ou superar o limiar de **`Lendário`** ($\text{RS} \ge \text{RS}_{\text{legendary}}$): classificação fixa **`Lendário I`** com barra de maestria em `100%` (registrando o excedente em força relativa).
- O **Rank Geral do Atleta** é derivado da pontuação média (`0–100` normalizada) dos top exercícios representativos de cada padrão motor principal registrado (Empurrar, Puxar, Membros Inferiores) ou do conjunto de exercícios com histórico válido.

### 3.4. Economia de XP e Nível
- Série válida registrada: **`+5 XP`**
- Sessão de treino concluída (ao menos 1 série na sessão): **`+25 XP`**
- Novo Recorde Pessoal ($e1RM$ superior ao histórico do exercício): **`+50 XP`**
- Subida de Rank ou Divisão (`Rank Up`): **`+120 XP`**
- Check-in Semanal concluído: **`+60 XP`**
- **Fórmula de Nível:**
  $$\text{Level} = \lfloor \sqrt{\text{totalXp} / 100} \rfloor + 1$$
  *(Ex: `0 XP` → Nível 1; `400 XP` → Nível 3; `900 XP` → Nível 4; `1600 XP` → Nível 5)*

### 3.5. Os 5 Atributos do Radar (`0–100`)
1. **`FOR` (Força Máxima):** Média normalizada de força relativa nos exercícios registrados contra a curva até `Lendário` (`0–100`).
2. **`VOL` (Capacidade de Volume):** Séries efetivas semanais médias nas últimas 4 semanas escaladas contra o alvo de referência de `64` séries/semana (`min(100, round(avgWeeklySets / 64 * 100))`).
3. **`CON` (Consistência):** Aderência às sessões planejadas nas últimas 4 semanas (`min(100, round(sessions4w / (targetSessionsPerWeek * 4) * 100))`).
4. **`EQU` (Equilíbrio Estrutural):** Razão de equilíbrio entre volume semanal dos padrões `push`, `pull`, `legs` e `core` (penaliza desvios severos entre empurrar/puxar ou negligência de inferiores).
5. **`NUT` (Precisão Metabólica):** Proximidade entre a média calórica reportada no check-in semanal mais recente e a meta calórica calculada pelo *Nutrition Engine* (penalizada pela ausência de check-ins recentes).

---

## 4. Goal Engine & Progression Intelligence

### 4.1. Avaliação Determinística de Viabilidade de Meta
Calcula-se a taxa percentual semanal exigida:
$$\text{weeklyPctRequired} = \left(\frac{\text{targetE1RM} - \text{currentE1RM}}{\text{currentE1RM} \times \text{weeks}}\right) \times 100$$

Limites de classificação conforme o patamar atual do exercício:

| Patamar Atual | Alta | Moderada | Agressiva | Inviável |
| :--- | :--- | :--- | :--- | :--- |
| **Bronze / Prata** | `<= 1.50%/sem` | `<= 2.50%/sem` | `<= 3.50%/sem` | `> 3.50%/sem` |
| **Ouro / Platina** | `<= 0.60%/sem` | `<= 1.00%/sem` | `<= 1.60%/sem` | `> 1.60%/sem` |
| **Diamante / Lendário** | `<= 0.25%/sem` | `<= 0.45%/sem` | `<= 0.75%/sem` | `> 0.75%/sem` |

### 4.2. Geração de 3 Checkpoints Desacelerados
Ganhos iniciais acontecem mais rápido que ganhos tardios. Para um prazo total de $W$ semanas e delta total $\Delta = \text{targetE1RM} - \text{currentE1RM}$:
- **Checkpoint 1 (`round(W * 0.33)` sem):** $\text{currentE1RM} + 0.40 \times \Delta$
- **Checkpoint 2 (`round(W * 0.66)` sem):** $\text{currentE1RM} + 0.73 \times \Delta$
- **Checkpoint 3 (`W` sem — Alvo Final):** $\text{targetE1RM}$

### 4.3. Detecção de Desaceleração / Platô
Um exercício entra em alerta **`DESACELERAÇÃO DETECTADA`** quando cumpre cumulativamente:
1. Possui registros em pelo menos **`3` semanas consecutivas** (ou 3 janelas semanais com treino no exercício).
2. O melhor $e1RM$ das últimas 2 semanas não supera o melhor $e1RM$ estabelecido antes desse período por pelo menos **`+0.5%`**.

### 4.4. Veredito Determinístico do Check-in Semanal
Ao registrar peso corporal atual, média calórica e aderência:
- Calcula a taxa de variação de peso semanal ($\Delta\text{peso}/\text{semana}$) entre os 2 check-ins mais recentes.
- Cruza com o objetivo ativo:
  - **`bulking`:** faixa alvo `+0.15 kg/sem` a `+0.40 kg/sem`. Se `< +0.10 kg/sem`, sugere **`+150 kcal/dia`**; se `> +0.55 kg/sem`, sugere **`-150 kcal/dia`**.
  - **`cutting`:** faixa alvo `-0.25 kg/sem` a `-0.65 kg/sem`. Se perda `< 0.20 kg/sem` (estagnação ou ganho), sugere **`-150 kcal/dia`**; se perda `> 0.85 kg/sem`, sugere **`+150 kcal/dia`** para preservar massa magra e força.
  - **`maintenance`:** faixa alvo `-0.15 kg/sem` a `+0.15 kg/sem`, sugerindo ajuste de `±100 kcal/dia` caso saia da banda.
