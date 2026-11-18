---
name: athletic-system-orchestrator
description: Orquestrador Mestre do Athletic System — Governança Git com Rollback Seguro, Arquitetura Enxuta (Zero Overengineering), Roteamento de Skills e Guardrails do MVP.
---

# AGENTS.md — Core Orchestrator ("Athletic System")

Este arquivo define as regras operacionais, governança Git, arquitetura enxuta de pastas e roteamento de skills do **Athletic System**. Consulte o contexto completo de produto e escopo em `athletic_system_project_plan.md`.

---

## 1. Sistema de Roteamento de Skills (`.agents/skills/`)

Antes de executar tarefas especializadas, carregue obrigatoriamente a skill correspondente:

| Domínio da Tarefa | Arquivo de Skill | Quando Carregar |
| :--- | :--- | :--- |
| **Identidade Visual "Obsidian HUD", Tokens, Tom de Voz, Recharts & UI/UX** | `.agents/skills/design-system.md` | Sempre que criar ou editar telas, componentes React, estilos Tailwind/CSS, gráficos Recharts, textos de interface (*microcopy*) ou cards compartilháveis. |
| **Fórmulas Fisiológicas, $e1RM$, Coeficientes de Rank, XP & Progressão** | `.agents/skills/domain-engines-math.md` | Sempre que implementar ou alterar cálculos de BMR/TDEE, $e1RM$, força relativa, Ranks `Bronze → Lendário`, metas, checkpoints ou detecção de desaceleração. |

> **Regra de Escalabilidade de Contexto:** Novas especificações densas de domínio (ex: fórmulas matemáticas e coeficientes dos *Engines* fisiológicos) devem ser criadas em `.agents/skills/` e registradas nesta tabela, mantendo o `AGENTS.md` enxuto e direto.

---

## 2. Protocolo de Execução e Governança Git (Regra #0 — Rollback Garantido)

Todo trabalho neste repositório deve manter histórico granular e reversível:

1. **Inicialização na Primeira Vez:** Caso `.git` ainda não exista na raiz, inicializar imediatamente na branch principal (`git init -b main`).
2. **Snapshot Pré-Execução (*Pre-Flight Commit*):** Antes de iniciar qualquer nova tarefa sobre arquivos existentes, garantir que a árvore esteja salva:
   ```bash
   git add -A && git commit -m "chore(checkpoint): pre-execution snapshot before agent task" || true
   ```
3. **Commits Atômicos por Etapa:** Ao concluir e validar cada etapa funcional (rodando `pytest`, `tsc --noEmit` ou `build` quando houver código), efetuar commit semântico imediato (`feat(...)`, `fix(...)`, `docs(...)`, `chore(...)`). Em caso de erro de execução, o histórico deve permitir rollback cirúrgico da etapa defeituosa sem perda das anteriores.
4. **Segurança de Histórico e Remoto:**
   - **Proibido** executar `git reset --hard` destrutivo sem autorização explícita do usuário.
   - **Proibido** trocar ou criar branches sem solicitação expressa.
   - **Proibido** executar `git push`, `git pull` ou `git fetch` sem ordem direta do usuário.

---

## 3. Arquitetura Enxuta de Diretórios (*Flat & Pragmatic — Zero Overengineering*)

A estrutura do projeto cresce sob demanda e deve permanecer contida estritamente na árvore essencial abaixo:

```text
├── AGENTS.md                           # Orquestrador Mestre (Governança Git, Arquitetura e Skills)
├── athletic_system_project_plan.md     # Dossiê do Produto, Core Loop e Escopo do MVP
├── .agents/
│   └── skills/
│       └── design-system.md            # Identidade "Obsidian HUD", Tokens, Voz e Regras de UI
├── docker-compose.yml                  # PostgreSQL + Redis locais (criar apenas ao iniciar o backend)
├── backend/                            # Monolito Modular em Python + FastAPI
│   ├── alembic/                        # Migrations do banco
│   ├── app/
│   │   ├── main.py                     # Entrypoint FastAPI e registro de rotas
│   │   ├── config.py                   # Configurações via variáveis de ambiente
│   │   ├── database.py                 # Sessão SQLAlchemy + cliente Redis
│   │   ├── models.py                   # Modelos SQLAlchemy centralizados
│   │   ├── schemas.py                  # Schemas Pydantic de entrada/saída
│   │   ├── engines/                    # Lógica determinística pura (zero I/O, 100% testável)
│   │   │   ├── nutrition.py            # BMR, TDEE e metas calóricas
│   │   │   ├── performance.py          # e1RM, volume, PRs e força relativa
│   │   │   ├── ranking.py              # Ranks (Bronze → Lendário), XP e atributos
│   │   │   └── progression.py          # Viabilidade de metas, checkpoints e desaceleração
│   │   └── routers/                    # Endpoints HTTP finos por domínio
│   ├── tests/                          # Pytest focado nos engines e fluxos críticos
│   └── pyproject.toml
└── frontend/                           # SPA Responsiva em React + TypeScript + Vite + Tailwind
    ├── public/                         # Fontes locais (.woff2), insígnias SVG e micro-SFX opcionais
    ├── src/
    │   ├── main.tsx                    # Entrypoint React + TanStack Query
    │   ├── App.tsx                     # Rotas e shell principal Obsidian HUD
    │   ├── index.css                   # Tokens CSS e configuração Tailwind
    │   ├── api.ts                      # Cliente HTTP tipado + hooks de dados
    │   ├── components/                 # Componentes base reutilizáveis do Design System
    │   └── pages/                      # Telas diretas do Core Loop (Dashboard, Treino, Metas, Check-in, Perfil)
    ├── index.html
    └── package.json
```

### Regras Estritas Anti-Overengineering
- **Zero Pastas Fantasmas:** Nunca criar diretórios vazios ou *boilerplate* antecipado (`backend/`, `frontend/` e `docker-compose.yml` só devem ser criados quando sua implementação for solicitada).
- **Proibido Camadas Burocráticas:** Não criar `domain/`, `repositories/`, `interfaces/`, `usecases/`, `mappers/`, `factories/`, `dto/`, `redux/`, `stores/`, `contexts/` fragmentados ou pastas para conter apenas um arquivo utilitário.
- **Engines Puros em Primeiro Lugar:** Toda lógica matemática e fisiológica vive isolada em funções puras dentro de `backend/app/engines/` — sem dependência de HTTP ou banco de dados, fácil de ler, versionar e cobrir com `pytest`.

---

## 4. Diretrizes Inquebráveis de Produto & Engenharia (Guardrails do MVP)

- **Determinismo Científico Obrigatório:** Cálculos de BMR, TDEE, $e1RM$, força relativa, Ranks, XP e viabilidade de metas devem ser 100% determinísticos, documentados e testáveis. Nunca delegar cálculo fisiológico a LLMs.
- **Foco Estrito no Core Loop do MVP:**
  `Registrar → Calcular → Classificar → Acompanhar → Estabelecer metas → Reavaliar`
- **Respeito aos Non-Goals do MVP (`athletic_system_project_plan.md`):** Sem rede social, feed ou chat entre atletas, sem ranking global competitivo, sem app nativo, sem integração com smartwatches, sem microsserviços e sem dependência obrigatória de LLM ou APIs externas de alimentos para o sistema funcionar de ponta a ponta.
