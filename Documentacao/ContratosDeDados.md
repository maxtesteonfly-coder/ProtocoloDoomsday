# Protocolo Doomsday — Contratos de Dados

## 1. Visão Geral

Este documento define os **Contratos de Dados** (formatos de *input*, *output* e estado sincronizado) trocados entre o frontend, o backend e o painel administrativo do **Protocolo Doomsday** (Pátio Savassi), considerando *polling* curto e relógio/timestamp do servidor.

## 2. Por que o Contrato de Dados é Necessário Mesmo com Poucos Inputs do Jogador?

Na operação do jogo, o jogador comum interage basicamente acionando o início de uma missão e submetendo **senhas** (de etapa ou da consolidação final das 6 chaves). Ainda assim, o **Contrato de Dados** é indispensável porque:

* **O *output* governa a interface:** o app não calcula sozinho se uma senha desbloqueia a Parte 2, conclui a missão, revela uma chave ou abre a próxima missão da trilha (`M1 -> M4`, `M2 -> M5`, `M3 -> M6`). O servidor envia o novo estado e o frontend apenas renderiza.

* **Relógio e regras ficam no servidor:** tempos de *cooldown*, liberação progressiva de dicas complementares e escalonamento para tentativas ilimitadas dependem de *timestamps* e regras vigentes no backend para evitar manipulação local ou dessincronia entre aparelhos.

* **Estado compartilhado (\~10 jogadores simultâneos):** via *polling* curto, todos os celulares leem o mesmo estado global e das missões/cofre. Sem um contrato fixo de campos e tipos, qualquer mudança de chave, aviso global ou contingência do admin pode quebrar a tela de algum jogador.

* **Consolidação final e resgate:** na etapa das 6 senhas, o contrato define exatamente o que é enviado e o que retorna ao concluir (animação/estalo limpo sem efeito de poeira e liberação do código de resgate para totem ou administrador no piso L3 / Cinemark).

* **Ações do administrador:** o painel administrativo altera parâmetros, envia avisos globais, libera resposta + foto, aplica *bypass* ou executa *reset* — exigindo formatos consistentes tanto no comando quanto no reflexo imediato no estado lido pelos jogadores.

## 3. Contratos de Dados (Modelos e Payloads)

Os exemplos abaixo definem os campos principais esperados entre o frontend e o backend. Todos os *timestamps* devem seguir o padrão **ISO 8601 (UTC)** e os cálculos de tempo devem usar `serverTime` retornado pelo servidor.

### 3.1. Estado Sincronizado (`GET /state`)

Retornado periodicamente pelo *polling* curto para manter o HUB, as trilhas, o cofre e os avisos alinhados.

```
{
  "serverTime": "2026-12-02T23:05:10Z",
  "gameStatus": "open",
  "scheduledStartTime": "2026-12-02T23:00:00Z",
  "globalNotice": {
    "active": true,
    "message": "Atenção: deslocamentos entre pisos seguem as referências do mapa fixo.",
    "updatedAt": "2026-12-02T23:02:00Z"
  },
  "config": {
    "maxAttemptsBeforeCooldown": 2,
    "cooldownSeconds": 120,
    "unlimitedAttemptsEnabled": false
  },
  "vault": {
    "totalKeys": 6,
    "collectedCount": 2,
    "keys": [
      { "missionId": "M1", "code": "210", "unlocked": true },
      { "missionId": "M2", "code": "APEK", "unlocked": true },
      { "missionId": "M3", "code": "TEATRO", "unlocked": false },
      { "missionId": "M4", "code": "GOLD", "unlocked": false },
      { "missionId": "M5", "code": "SWAROVSKI", "unlocked": false },
      { "missionId": "M6", "code": "ESTRELA", "unlocked": false }
    ],
    "consolidationReady": false,
    "consolidated": false,
    "redemptionCode": null
  },
  "missions": [
    {
      "id": "M1",
      "trail": "alpha",
      "status": "completed",
      "currentPart": 2,
      "wrongAttempts": 1,
      "cooldownUntil": null,
      "unlockedTips": ["Dica complementar 1"],
      "answerPhotoUnlocked": false
    }
  ]
}

```

### 3.2. Submissão de Senha de Missão (`POST /missions/:id/submit`)

**Request (Input do Jogador):**

```
{
  "password": "  boft  "
}

```

> **Regra de normalização no servidor:** remover espaços extras nas extremidades/internos conforme regra definida, converter para maiúsculas e remover acentos antes de comparar com o gabarito da etapa atual (Parte 1 ou Parte 2).

**Response — Senha Válida (Avança para Parte 2 ou Conclui Missão):**

```
{
  "serverTime": "2026-12-02T23:06:00Z",
  "valid": true,
  "missionId": "M1",
  "previousPart": 1,
  "currentPart": 2,
  "missionCompleted": false,
  "keyUnlocked": null,
  "nextMissionUnlocked": null,
  "message": "Parte 1 concluída. Avance para a Parte 2."
}

```

**Response — Senha Inválida / Em Cooldown:**

```
{
  "serverTime": "2026-12-02T23:06:30Z",
  "valid": false,
  "missionId": "M1",
  "currentPart": 1,
  "wrongAttempts": 2,
  "cooldownUntil": "2026-12-02T23:08:30Z",
  "unlimitedAttempts": false,
  "unlockedTips": ["Dica complementar 1"],
  "message": "Senha incorreta. Aguarde o fim do cooldown para tentar novamente."
}

```

### 3.3. Consolidação Final (`POST /vault/consolidate`)

**Request (Input do Jogador):**

```
{
  "passwords": ["210", "APEK", "TEATRO", "GOLD", "SWAROVSKI", "ESTRELA"]
}

```

**Response — Sucesso na Consolidação:**

```
{
  "serverTime": "2026-12-02T23:45:00Z",
  "consolidated": true,
  "animationEffect": "clean_snap",
  "redemptionCode": "DOOMSDAY-SAVASSI-L3",
  "redemptionLocation": "Totem ou diretamente com o administrador no piso L3 / Cinemark"
}

```

### 3.4. Ações Administrativas (`POST /admin/actions`)

**Request (Exemplo de Comando do Admin):**

```
{
  "action": "unlock_answer_photo",
  "missionId": "M3",
  "part": 1,
  "globalNotice": null,
  "configOverride": null
}

```

**Response:**

```
{
  "serverTime": "2026-12-02T23:10:00Z",
  "ok": true,
  "appliedAction": "unlock_answer_photo",
  "missionId": "M3"
}

```

## 4. Boas Práticas de Implementação

* **Fonte única da verdade:** o backend sempre valida pré-requisitos de trilha, etapa atual, *cooldown* e gabarito; o frontend apenas exibe o estado retornado.

* **Tratamento de falhas de rede no shopping:** como a conexão interna pode oscilar, o botão de enviar deve bloquear duplo clique enquanto aguarda resposta e exibir feedback claro se a requisição falhar sem perder o texto digitado pelo jogador.