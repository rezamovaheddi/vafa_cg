# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS build
ENV NEXT_TELEMETRY_DISABLED=1 VAFA_STANDALONE=1
RUN --mount=type=bind,target=/src \
    --mount=type=tmpfs,target=/workspace \
    --mount=type=secret,id=host_ca,target=/run/host-ca.pem \
    set -eu; \
    if [ -f /run/host-ca.pem ]; then export NODE_EXTRA_CA_CERTS=/run/host-ca.pem; fi; \
    cp -a /src/. /workspace; \
    cd /workspace; npm ci --cache /workspace/.npm-cache; npm run build; \
    mkdir /output; cp -a .next/standalone/. /output; \
    cp -a .next/static /output/.next/; cp -a public /output/
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /output ./
USER node
EXPOSE 3000
CMD ["node","server.js"]
