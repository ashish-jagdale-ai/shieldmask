# Stage 1: Build static assets
FROM node:24-slim AS builder

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code and build production distribution
COPY . .
RUN npm run build

# Stage 2: Minimal Production Runtime
FROM node:24-slim AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

# Security: run as non-root node user
USER node

# Copy package descriptors and install only production dependencies
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev

# Copy built frontend assets and server runtime
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/src/server ./src/server
COPY --chown=node:node --from=builder /app/server.mjs ./server.mjs
COPY --chown=node:node --from=builder /app/PROMPT_LOG.md ./dist/PROMPT_LOG.md

EXPOSE 8080

# Cloud Run defaults to PORT environment variable
CMD ["node", "server.mjs"]
