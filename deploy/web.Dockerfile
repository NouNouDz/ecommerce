FROM node:22-alpine AS builder
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=768"
ENV RAYON_NUM_THREADS=1
ENV TOKIO_WORKER_THREADS=1
ENV UV_THREADPOOL_SIZE=2

COPY shared/package*.json ./shared/
COPY shared/tsconfig.json ./shared/
COPY shared/src ./shared/src
RUN cd shared && npm ci --no-audit --no-fund && npm run build

COPY web/package*.json ./web/
RUN cd web && npm ci --no-audit --no-fund

COPY web ./web
ARG NEXT_PUBLIC_API_URL=https://votre-domaine.dz
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN cd web && npm run build

FROM node:22-alpine AS runner
WORKDIR /app/web
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/shared/package.json ./../shared/package.json
COPY --from=builder /app/shared/dist ./../shared/dist
COPY --from=builder /app/web ./
EXPOSE 3000
CMD ["npm", "run", "start"]
