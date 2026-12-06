FROM node:22-alpine

WORKDIR /app
COPY package.json plugin.json mcp_config.json ./
COPY dist/ ./dist/

ENV NODE_ENV=production

USER node

ENTRYPOINT ["node", "/app/dist/mcp-server.mjs", "--data-dir=/tmp/memory-harness"]
