FROM node:22-alpine AS builder
WORKDIR /app

ENV NODE_OPTIONS="--max-old-space-size=512"

COPY shared/package*.json ./shared/
COPY shared/tsconfig.json ./shared/
COPY shared/src ./shared/src
RUN cd shared && npm ci --no-audit --no-fund && npm run build

COPY backend/package*.json ./backend/
COPY backend/tsconfig.json ./backend/
RUN cd backend && npm ci --no-audit --no-fund

COPY backend/src ./backend/src
RUN cd backend && npm run build

FROM node:22-alpine AS runner
WORKDIR /app/backend
ENV NODE_ENV=production
ENV TZ=Africa/Algiers

COPY --from=builder /app/shared/package.json ./../shared/package.json
COPY --from=builder /app/shared/dist ./../shared/dist
COPY --from=builder /app/backend/package*.json ./
COPY --from=builder /app/backend/node_modules ./node_modules
COPY --from=builder /app/backend/dist ./dist
COPY backend/assets ./assets
COPY backend/uploads ./uploads

EXPOSE 4000
CMD ["node", "dist/server.js"]
