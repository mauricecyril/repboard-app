# Builds Repboard from source and serves it. Run from the top folder of the source:
#   docker build -f selfhost/Dockerfile -t repboard .
#   docker run -d -p 8080:80 repboard
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM caddy:2-alpine
COPY selfhost/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
