# Especificação de Requisitos — Protocolo Doomsday

## Caça ao Tesouro no Shopping Pátio Savassi (Belo Horizonte)

**Contexto & Narrativa:** Sistema web compartilhado em tempo quase-real para aproximadamente 10 jogadores em paralelo durante operação noturna no Shopping Pátio Savassi (foco pós-22h, com convergência ao Piso L3). Na história, para enfrentar o Doutor Destino, a equipe decide repetir a piada/estratégia que deu certo no **Assalto no Tempo**: recuperar as **6 Joias do Infinito** (uma por missão), preencher os **6 moldes** na tela inicial e, ao concluir as 6 e validar as 6 senhas, disparar o **estalo** para liberar o código de resgate dos ingressos.

## 1. Requisitos Funcionais (RFs)

### RF01 — Página Inicial, Moldes das 6 Joias e Estalo Final

* O sistema deve exibir uma página inicial pública para todos os jogadores com acesso simultâneo ao mesmo estado da partida.

* A página inicial deve conter:

  * Botão **Iniciar** para entrada/ativação da dinâmica de jogo;

  * Acesso discreto **Logar como Admin**, redirecionando para a tela de autenticação administrativa;

  * Painel/vitrine das **6 Missões como Moldes das Joias do Infinito** (6 espaços correspondentes às 6 missões/joias), exibindo os moldes vazios inicialmente e preenchendo cada espaço com a respectiva Joia e senha/chave assim que a missão for concluída;

  * Bloco de **Consolidação, Estalo e Resgate Final** (desbloqueado quando todas as 6 missões/joias estiverem obtidas), permitindo a confirmação/inserção das 6 senhas finais, disparando o **efeito visual do estalo** ao validar e exibindo pelo próprio sistema o **código de resgate dos ingressos** junto à orientação para resgatar no **totem** ou buscar **diretamente com o administrador**.

### RF02 — Controle de Horário de Liberação e Início

* O sistema deve permitir configurar um horário de abertura das missões (ex.: `20:00`), controlado pelo servidor.

* Antes do horário configurado (salvo liberação manual pelo admin), o sistema deve manter as missões bloqueadas/aguardando início.

* A partir do horário configurado (ou liberação manual), ao acionar **Iniciar**, o sistema deve liberar para todos os jogadores o **mapa da área** e a **primeira dica** das missões iniciais ativas.

### RF03 — Estrutura em Trilhas Paralelas (3 → 6 Missões)

* O sistema deve gerenciar **6 missões** (cada uma associada a uma Joia do Infinito na narrativa contra o Doutor Destino) divididas em **3 trilhas independentes**:

  * Trilha A: **Missão 1** → libera **Missão 4** após conclusão;

  * Trilha B: **Missão 2** → libera **Missão 5** após conclusão;

  * Trilha C: **Missão 3** → libera **Missão 6** após conclusão.

* A conclusão de missões em uma trilha não deve antecipar missões de outra trilha (ex.: concluir Missões 1 e 4 antes da conclusão da Missão 3 não deve liberar a Missão 6).

* Cada missão deve possuir **Parte 1** (que desbloqueia a **Parte 2** mediante senha válida) e **Parte 2** (que conclui a missão, preenche o molde da Joia correspondente e gera a chave/senha daquela missão exibida na página inicial).

### RF04 — Submissão e Validação de Senhas (Missões, Estalo e Consolidação Final)

* O sistema deve permitir que os jogadores enviem senhas para a etapa ativa de cada missão desbloqueada.

* A validação deve normalizar a entrada do usuário (ignorando diferenças de caixa alta/baixa, acentuação e espaços extras/laterais) e comparar contra o gabarito configurado no backend.

* Ao validar a senha da Parte 1, a Parte 2 deve ser liberada de forma compartilhada.

* Ao validar a senha da Parte 2, a missão deve ser marcada como concluída, a Joia deve preencher seu molde na tela inicial, sua chave deve ficar visível e a próxima missão da respectiva trilha deve ser liberada.

* Após a obtenção das 6 chaves/joias, o sistema deve disponibilizar um campo/fluxo de **consolidação das 6 senhas** (exigindo a inserção/confirmação das senhas corretas das 6 missões) que, ao ser validado, dispara a confirmação do **estalo** e libera oficialmente pelo sistema o **código de resgate dos ingressos** e a instrução para retirada no **totem** ou **diretamente com o administrador**.

### RF05 — Tentativas, Cooldown, Telemetria ao Jogador e Liberação Progressiva

* O backend deve controlar o número de tentativas incorretas e o tempo decorrido por missão/etapa de forma centralizada.

* A interface dos jogadores deve exibir continuamente indicadores em tempo real por etapa:

  * **Contador de tentativas realizadas** e tentativas restantes antes do próximo bloqueio temporário (ou indicador de **Tentativas Ilimitadas** quando ativo);

  * **Cronômetro regressivo de cooldown** (padrão: **2 minutos a cada 2 tentativas erradas**, passando a cada 4 erros depois da segunda dica), bloqueando novas submissões daquela etapa enquanto ativo;

  * **Cronômetro regressivo para a próxima dica** (ou para a próxima liberação automática por tempo) e indicador de quantas tentativas faltam para o desbloqueio automático de dica (padrão: **10 tentativas**). A primeira dica complementar deve ser liberada após **15 minutos**; cada dica seguinte, **10 minutos após a anterior**. Após a segunda dica, o cooldown ocorre a cada **4 erros** (2 minutos) e cada grupo de 4 erros adianta a próxima dica em **3 minutos**. A terceira dica libera tentativas ilimitadas. O tempo continua correndo durante o cooldown.

* O sistema deve suportar marcos temporais parametrizáveis para:

  * Liberar automaticamente dicas/respostas após determinado tempo decorrido;

  * Tornar as tentativas **infinitas** (ou ampliar gradualmente o limite / remover bloqueios) após determinado tempo limite, garantindo a conclusão antes da sessão do cinema.

### RF06 — Dicas Complementares

* Cada etapa de missão deve suportar múltiplas dicas (dica inicial + dicas complementares 1, 2 e 3), liberadas conforme regras de tempo e/ou quantidade de tentativas, ou manualmente pelo administrador.

### RF07 — Autenticação e Painel do Administrador ("Agente")

* O sistema deve prover tela de login com **usuário e senha** para acesso ao painel administrativo.

* O painel do admin deve exibir um **Dashboard de Progressão e Estatísticas** contendo:

  * Progresso geral da operação (percentual concluído, total de joias/chaves conquistadas de 6, status do estalo/consolidação final/liberação do código de resgate e status de cada trilha);

  * Métricas por missão e por etapa (Parte 1 e Parte 2): status atual, **tempo decorrido** desde o desbloqueio até a conclusão (ou tempo em andamento), **número total de tentativas realizadas**, quantidade de dicas já liberadas e estado de cooldown/tentativas infinitas;

  * **Estatísticas de Uso e Exposição de Dicas Complementares:**

    * Contagem consolidada e detalhamento por missão/etapa indicando **quantas vezes foi necessário chegar até a Dica Complementar 1, Dica Complementar 2 ou Dica Complementar 3** (nível máximo de dica atingido antes da resolução);

    * Relatório/listagem das **dicas que não precisaram ser expostas** ao longo da partida (dicas complementares que permaneceram bloqueadas/ocultas porque os jogadores resolveram a etapa antes do gatilho de tempo, de tentativas ou da liberação manual).

* O painel do admin deve permitir ações operacionais e de parametrização:

  * Configurar o horário de início das missões e disparar abertura imediata;

  * Parametrizar regras de tentativas, frequência/duração do cooldown, gatilho de tentativas para dica, prazo da primeira dica complementar e marcos de tempo para liberação automática e tentativas infinitas;

  * **Liberar resposta + foto**: disponibilizar para os jogadores a resposta oficial da etapa acompanhada de uma imagem fixa pré-existente nos arquivos estáticos do sistema;

  * Forçar conclusão / desbloqueio de uma etapa ou missão (contingência operacional);

  * Resetar tentativas ou cooldown de uma etapa específica;

  * Publicar ou atualizar um **aviso global** exibido na tela de todos os jogadores.

## 2. Requisitos Não Funcionais (RNFs)

### RNF01 — Usabilidade Mobile e Legibilidade Noturna

* A interface dos jogadores deve ser totalmente responsiva para smartphones (uso em movimento pelos corredores do shopping).

* O tema visual deve ter alto contraste e boa leitura em ambientes internos com iluminação mista ou noturna.

### RNF02 — Consistência e Sincronização de Estado

* Todo o estado oficial do jogo (missões liberadas, joias/senhas obtidas, consolidação das 6 chaves, estalo/liberação do código de resgate, tentativas, cooldowns, cronômetros de dicas, respostas/fotos liberadas, métricas do dashboard e avisos globais) deve residir no servidor, sem depender exclusivamente de `localStorage` ou relógio local do dispositivo do cliente.

* Alterações realizadas por qualquer jogador ou pelo administrador devem refletir de forma consistente para os demais participantes em até **1 minuto** (via polling curto configurável, ex.: 15s a 60s, e atualização imediata em ações diretas).

### RNF03 — Confiabilidade e Tolerância a Falhas em Campo

* O sistema deve permanecer estável para carga simultânea de cerca de **10 dispositivos móveis** conectados ao mesmo tempo.

* O sistema deve suportar contingências em campo (ex.: ponto físico inacessível ou atraso do grupo) por meio de liberação manual de respostas/fotos, reset de cooldown, liberação antecipada de dicas e modo de tentativas ilimitadas.

### RNF04 — Segurança Básica do Painel Administrativo

* As rotas administrativas de escrita/configuração e leitura de métricas sensíveis devem exigir autenticação válida no backend (sessão/token protegido) e senha administrativa configurada via variável de ambiente.

* Endpoints públicos devem validar entradas e evitar exposição indevida de gabaritos ou do código de resgate antes da conclusão das etapas/consolidação correspondente.

### RNF05 — Manutenibilidade e Baixo Custo Operacional

* O sistema deve ser simples de manter e operar sem custos elevados para um evento pontual, permitindo atualização fácil de textos das missões, mapas por zona, senhas, código de resgate e arquivos estáticos de fotos.

## 3. Requisitos de Arquitetura (RAs)

### RA01 — Arquitetura Cliente-Servidor com Estado Centralizado

* O sistema deve ser estruturado em aplicação **Frontend** (interface de jogadores e painel admin) e **Backend** (regras de negócio, validação de senhas, validação da consolidação das 6 senhas, cálculo de cooldown/tempo, telemetria, autenticação e persistência).

### RA02 — Persistência em Banco de Dados e Servir Arquivos Estáticos

* O backend deve utilizar banco de dados relacional (ex.: SQLite ou PostgreSQL) para armazenar configurações globais, estado das 6 missões/etapas/joias, histórico de liberação de cada dica complementar (1, 2 e 3) para cálculo de dicas expostas vs. não expostas, status da consolidação final/estalo, histórico/contadores de tentativas, timestamps de desbloqueio/conclusão/cooldown e avisos ativos.

* As fotos das respostas das missões devem ser armazenadas como arquivos estáticos no projeto/servidor e referenciadas pelo sistema quando liberadas pelo administrador.

### RA03 — Sincronização via Polling Curto

* A comunicação periódica de atualização de estado entre frontend e backend deve utilizar **polling curto** (intervalo configurável, na ordem de dezenas de segundos até 1 minuto), dispensando infraestrutura complexa de WebSockets bidirecionais para o volume de \~10 usuários.

### RA04 — Fonte Única de Tempo no Servidor

* Todos os cálculos de duração de cooldown, tempo decorrido por missão, liberação por horário programado e marcos temporais de dica/tentativas infinitas devem utilizar o timestamp do servidor (`UTC`/epoch) para evitar manipulação ou divergência de relógio entre celulares.

### RA05 — Separação de Domínio: Missões vs. Consolidação Final e Resgate

* O modelo de dados e a lógica de fluxo devem tratar as **6 missões** (com suas trilhas `1→4`, `2→5`, `3→6`, Partes 1 e 2 e respectivas Joias) e a **validação conjunta das 6 senhas** (com o disparo do estalo) como pré-requisito para a liberação do **código de resgate dos ingressos** via sistema (com orientação para resgate no totem ou retirada com o administrador).