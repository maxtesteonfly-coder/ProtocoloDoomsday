# Protocolo Doomsday

Aplicação de caça ao tesouro para o Pátio Savassi. O projeto é dividido em `frontend/` (React + Vite) e `backend/` (NestJS + TypeORM), com estado oficial persistido em PostgreSQL.

## Requisitos

- Node.js 20 ou superior e npm
- Docker com Docker Compose (ou PostgreSQL 16)

## Execução local

1. Copie `.env.example` para `.env` e altere `POSTGRES_PASSWORD`, `ADMIN_PASSWORD` e `JWT_SECRET`.
2. Inicie o banco: `docker compose up -d postgres`.
3. Instale e execute o backend: `cd backend; npm install; npm run start:dev`.
4. Em outro terminal, instale e execute o frontend: `cd frontend; npm install; npm run dev`.
5. Abra o endereço exibido pelo Vite. O proxy encaminha `/api` para `http://localhost:3000`.

Na primeira inicialização, o backend cria as seis missões e suas etapas no banco. O horário de início pode ser definido no painel de administrador; a liberação imediata também está disponível.

## Deploy no Railway

O deploy usa um único serviço Docker para servir a aplicação React e a API NestJS no mesmo domínio, além de um serviço PostgreSQL do Railway.

1. Crie um projeto no Railway e adicione um serviço PostgreSQL.
2. Adicione este repositório como serviço, usando a raiz do repositório. O `railway.json` seleciona o `Dockerfile` da raiz.
3. Configure as variáveis do serviço da aplicação:
   - `DATABASE_URL`: referência à URL do PostgreSQL, por exemplo `${{Postgres.DATABASE_URL}}` (ajuste `Postgres` ao nome do serviço criado).
   - `ADMIN_USERNAME`: usuário para o painel administrativo.
   - `ADMIN_PASSWORD`: senha forte para o painel.
   - `JWT_SECRET`: segredo aleatório forte para assinar os tokens.
   - `REDEMPTION_CODE`: código de resgate do jogo, se quiser substituir o padrão.
4. Faça o deploy. A aplicação executa as migrações em produção e usa a porta `PORT` fornecida pelo Railway; o health check consulta `/api/state`.
5. Para publicar fotos de respostas, inclua os arquivos em `backend/public/answers/` no repositório antes do deploy. O sistema de arquivos do container não é persistente entre implantações.

O frontend usa a mesma origem da API; não é necessário definir `VITE_API_URL` nem configurar um segundo serviço web.

## Módulos

- **Backend:** `auth` (JWT administrativo), `game` (estado global e consolidação), `missions` (trilhas, validação, tentativas e dicas) e `admin` (configuração, operações e métricas).
- **Frontend:** HUB público, tela de missão e operações administrativas em áreas separadas do servidor.
- **Persistência:** entidades relacionais para configuração, missões, etapas e histórico de tentativas. O servidor é a fonte de tempo e verdade; o cliente consulta o estado a cada 15 segundos.

Configure respostas e segredos somente no backend. As imagens de respostas liberadas pelo admin podem ser adicionadas em `backend/public/answers/` como `M1-part1.jpg` ... `M6-part2.jpg`.

Os mapas de cada etapa ficam em `Documentacao/Mapas/` (`M1P1.png` a `M6P2.png`) e são exibidos na tela da missão, com opção de ampliar e baixar. Como os arquivos não indicam o andar, a tela também informa o piso correspondente à etapa.

> Para produção, configure credenciais fortes, HTTPS e um `JWT_SECRET` aleatório. Em `NODE_ENV=production`, o backend aplica a migração inicial automaticamente; `DB_SYNCHRONIZE=false` também desativa a sincronização automática e executa as migrações.
