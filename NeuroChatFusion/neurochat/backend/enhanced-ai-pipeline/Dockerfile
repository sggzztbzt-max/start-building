# Backend Dockerfile (ESM-ready later)
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package manifests first (leverage layer caching)
COPY package*.json ./

# Install dependencies; fallback to npm install if lock mismatch
RUN npm ci || npm install

# Copy source
COPY . .

# Environment and ports
ENV NODE_ENV=production
ENV PORT=12000
ENV WORKSPACE_DIR=/workspace

# Create workspace dir
RUN mkdir -p /workspace && chown -R node:node /workspace

# Switch to non-root
USER node

# Expose port
EXPOSE 12000

# Healthcheck via curl
HEALTHCHECK --interval=10s --timeout=5s --retries=5 CMD node -e "fetch('http://localhost:12000/api/v1/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" || exit 1

# Start the server
CMD ["node", "src/api/server.js"]
