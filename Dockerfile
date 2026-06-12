# Base stage for building
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

# Copy lockfiles first for caching
COPY package*.json ./

RUN npm ci

# Copy full application codebase
COPY . .

# Build React distribution and bundles full-stack server
RUN npm run build

# Production stage
FROM node:22-alpine AS runner

WORKDIR /usr/src/app

COPY package*.json ./

# Only install runtime production modules
RUN npm ci --only=production

# Copy built distribution artifacts from builder stage
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/firebase-applet-config.json ./firebase-applet-config.json

EXPOSE 3000

ENV NODE_ENV=production

CMD ["npm", "start"]
