FROM node:22-alpine AS builder
WORKDIR /app

COPY server/package*.json ./server/
RUN npm --prefix server ci

COPY client/package*.json ./client/
RUN npm --prefix client ci

COPY server ./server
COPY client ./client

RUN npm --prefix server run build
RUN npm --prefix client run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/server/package*.json ./server/
COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 3000
CMD ["node", "server/dist/src/index.js"]
