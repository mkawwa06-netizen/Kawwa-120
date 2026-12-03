FROM node:22-alpine AS build
WORKDIR /app
# Werkzeuge, falls better-sqlite3 selbst gebaut werden muss
RUN apk add --no-cache python3 make g++
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 DATA_DIR=/data
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
RUN mkdir -p /data
EXPOSE 3000
CMD ["node", "server.js"]
