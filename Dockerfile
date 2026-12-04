FROM node:22-alpine AS frontend-build
WORKDIR /app
COPY frontend/package*.json ./frontend/
RUN npm ci --prefix frontend
COPY frontend/ ./frontend/
COPY Documentacao/Mapas/ ./Documentacao/Mapas/
COPY Documentacao/TutorialHQ.png ./Documentacao/TutorialHQ.png
COPY Documentacao/CapaVideoTutorial.svg ./Documentacao/CapaVideoTutorial.svg
COPY Documentacao/VideoTutorial.mp4 ./Documentacao/VideoTutorial.mp4
WORKDIR /app/frontend
RUN npm run build

FROM node:22-alpine AS backend-build
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=backend-build /app/backend/dist ./dist
COPY backend/public/ ./public/
COPY --from=frontend-build /app/frontend/dist ./public/app/
EXPOSE 3000
CMD ["node", "dist/main.js"]
