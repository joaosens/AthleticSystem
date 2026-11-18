# DOSSIÊ DO PROJETO: ATHLETIC SYSTEM

## 1. Visão Geral & Tese de Valor

- **One-Liner:** Aplicativo fitness que integra acompanhamento de treinamento, nutrição e análise de performance com um sistema de gamificação inspirado em animes e RPGs, transformando a evolução física do usuário em atributos, ranks, missões e metas mensuráveis.

- **Problema Real (Dor):**
  - Aplicativos tradicionais de musculação concentram-se no registro de exercícios, séries e cargas, oferecendo pouca interpretação da evolução.
  - Aplicativos nutricionais concentram-se no acompanhamento de calorias e macronutrientes, sem necessariamente relacionar alimentação à performance.
  - Acompanhamento de progressão frequentemente depende de interpretação manual do próprio atleta.
  - Falta integração entre desempenho, evolução nutricional, metas de força e feedback individualizado.
  - A experiência de muitos aplicativos é predominantemente utilitária, sem uma camada de progressão que estimule o engajamento de longo prazo.
  - O *Athletic System* pretende integrar essas informações em um único ambiente, utilizando dados históricos para interpretar a evolução do usuário.

- **Público-Alvo / Persona:**
  - **Público pretendido:** praticantes de atividades físicas de todos os níveis.
  - **Iniciantes:** precisam de orientação, acompanhamento e motivação.
  - **Intermediários:** desejam acompanhar cargas, hipertrofia, evolução e alimentação.
  - **Avançados:** procuram métricas de performance, força relativa e análise histórica.
  - **Perfil comportamental especialmente interessante:** usuários que gostam de musculação, rankings, RPGs, animes e sistemas de progressão.
  - **Possíveis clientes pagantes:** praticantes de musculação interessados em acompanhamento mais completo e personalização.

- **Proposta de Alavancagem (Por que agora?):**
  - Combinação de três domínios em uma experiência: performance, nutrição e gamificação.
  - Gamificação vinculada a métricas reais, não apenas recompensas arbitrárias.
  - Histórico individual permite construir análises progressivamente mais contextualizadas.
  - Possibilidade de utilizar LLMs como camada interpretativa sem depender delas para cálculos fisiológicos.
  - Potencial de distribuição orgânica por meio de conteúdos visuais de ranks, conquistas e evolução física.
  - **Hipótese competitiva:** a principal oportunidade está em transformar o acompanhamento fitness em uma experiência de progressão contínua, mantendo a credibilidade científica.

---

## 2. Core Loop & Escopo do MVP (Mão na Massa)

- **Input → Processamento → Output:**
  1. Usuário cria sua conta e informa idade, altura, peso, sexo utilizado na equação metabólica, objetivo físico e atividade semanal.
  2. O sistema calcula uma estimativa inicial de metabolismo basal e gasto energético diário.
  3. Usuário registra exercícios, séries, repetições e cargas.
  4. O *Performance Engine* calcula $e1RM$, volume, recordes pessoais e evolução histórica.
  5. O *Ranking Engine* compara os indicadores com referências disponíveis e atribui uma classificação.
  6. O usuário acompanha atributos, ranks, XP e conquistas.
  7. O usuário cria metas de performance com prazo.
  8. O sistema analisa o histórico e estabelece checkpoints de acompanhamento.
  9. O usuário responde ao check-in semanal.
  10. O sistema avalia progressão, aderência e tendências nutricionais.
  11. Novas avaliações são registradas e o planejamento pode ser atualizado.

- **Core Loop:** 
  $$\text{Registrar} \rightarrow \text{Calcular} \rightarrow \text{Classificar} \rightarrow \text{Acompanhar} \rightarrow \text{Estabelecer metas} \rightarrow \text{Reavaliar}$$

- **Features Essenciais do MVP (Must-Have):**
  - **Athlete Profile & Nutrition Engine:**
    - Cadastro de informações físicas.
    - Histórico de peso corporal.
    - Estimativa de metabolismo basal e TDEE.
    - Definição de objetivo: *bulking*, *cutting* ou manutenção.
    - Meta calórica inicial.
  - **Training & Performance Engine:**
    - Catálogo de exercícios.
    - Registro de séries, repetições e cargas.
    - Histórico de treinamento.
    - Cálculo de $e1RM$.
    - Recordes pessoais.
    - Gráficos de progressão.
  - **Ranking & Gamification Engine:**
    - Classificação por exercício.
    - Ranks de Bronze até Lendário.
    - Consideração de força relativa e referências populacionais.
    - XP e conquistas.
    - Dashboard de atributos.
  - **Goal Engine:**
    - Criação de metas de força.
    - Carga atual e desejada.
    - Prazo.
    - Checkpoints.
    - Avaliação inicial de viabilidade.
  - **Progression Intelligence:**
    - Avaliação da tendência histórica.
    - Identificação de desaceleração.
    - Monitoramento de recordes.
    - Classificação de progressão.
    - Check-in semanal.

- **Critério de MVP:** o usuário consegue registrar treinamento, acompanhar sua evolução, visualizar sua classificação e estabelecer uma meta mensurável sem depender de inteligência artificial ou APIs externas.

- **Fora do Escopo Inicial (Non-Goals / Cortar do MVP):**
  - Rede social e interação entre usuários.
  - Chat entre atletas.
  - Feed de publicações.
  - Ranking global competitivo.
  - Aplicativo mobile nativo.
  - Integração com smartwatches.
  - API externa de alimentos e reconhecimento de refeições por imagem.
  - Biblioteca científica extensa.
  - Integração obrigatória com LLM.
  - Planejamento nutricional avançado.
  - Modelos preditivos complexos.
  - Microsserviços.
  - Machine Learning próprio para previsão de performance.
  - *Nota:* A LLM e o planejamento nutricional adaptativo entram em uma segunda etapa. Os cálculos iniciais devem ser determinísticos, documentados e testáveis.

---

## 3. Arquitetura & Stack Técnica

- **Frontend / Interface:**
  - React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form, Recharts.
  - Interface responsiva com identidade visual inspirada em sistemas de status de animes e RPGs. Dashboard com atributos, ranks, histórico, missões e acompanhamento nutricional.

- **Backend / Core Engine:**
  - Python, FastAPI, Pydantic, SQLAlchemy, Alembic, Pytest.
  - Arquitetura inicial: *Modular Monolith*.

- **Banco de Dados & Storage:**
  - **PostgreSQL:** persistência principal.
  - **Redis:** cache, *rate limiting* e processamento assíncrono quando necessário.
  - Histórico de treinamento e métricas preservado.
  - Versionamento dos algoritmos de cálculo.
  - Registro de eventos de domínio.

- **Integrações, IA & Dependências Externas:**
  - **LLM Provider:** explicação de métricas, interpretação contextual e assistência no planejamento.
  - **Food Database API:** integração futura.