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

## Módulos

- **Backend:** `auth` (JWT administrativo), `game` (estado global e consolidação), `missions` (trilhas, validação, tentativas e dicas) e `admin` (configuração, operações e métricas).
- **Frontend:** HUB público, tela de missão e operações administrativas em áreas separadas do servidor.
- **Persistência:** entidades relacionais para configuração, missões, etapas e histórico de tentativas. O servidor é a fonte de tempo e verdade; o cliente consulta o estado a cada 15 segundos.

Configure respostas e segredos somente no backend. As imagens de respostas liberadas pelo admin podem ser adicionadas em `backend/public/answers/` como `M1-part1.jpg` ... `M6-part2.jpg`.

Os documentos fornecidos não incluem plantas reais dos pisos nem as fotos de evidência das respostas. A tela usa um radar esquemático; substitua-o/adapte-o com os mapas autorizados do shopping e adicione as fotos estáticas antes do evento.

> Para produção, configure credenciais fortes, HTTPS e um `JWT_SECRET` aleatório. Em `NODE_ENV=production`, o backend aplica a migração inicial automaticamente; `DB_SYNCHRONIZE=false` também desativa a sincronização automática e executa as migrações.
