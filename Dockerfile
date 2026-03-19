FROM node:24-alpine

WORKDIR /app

COPY package.json ./
COPY package-lock.json ./
COPY public ./public
COPY src ./src
COPY scripts ./scripts
COPY test ./test
COPY README.md ./

ENV PORT=3000
ENV STORE_BACKEND=sqlite
ENV SQLITE_PATH=/app/data/onboarding.db

RUN npm ci
RUN mkdir -p /app/data

EXPOSE 3000

CMD ["node", "src/server.js"]
