# Front de SADIPEM: se construye con Node y se sirve con Caddy (servidor
# estático escrito en Go), que manda los encabezados de caché y los archivos
# ya comprimidos. Railway usa este archivo por railway.json.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Si el servicio de Railway define VITE_API_URL, se usa esa; si no, la del .env.
ARG VITE_API_URL
RUN if [ -z "$VITE_API_URL" ]; then unset VITE_API_URL; fi \
  && npm run build \
  && node scripts/precomprimir.mjs dist

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
ENV PORT=8080
EXPOSE 8080
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
