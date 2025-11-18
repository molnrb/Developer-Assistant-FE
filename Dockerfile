# építés vite-tel
FROM node:20 AS build

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# kiszolgálás nginx-szel
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
