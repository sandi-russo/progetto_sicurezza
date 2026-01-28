# --- STAGE 1: Build ---
FROM node:18-alpine as build

WORKDIR /app

# Copiamo package.json e installiamo le dipendenze
COPY package.json package-lock.json ./
RUN npm install

# Copiamo il codice sorgente e compiliamo (crea la cartella /dist)
COPY . .
RUN npm run build

# --- STAGE 2: Production (Nginx) ---
FROM nginx:alpine

# Copiamo i file compilati dallo Stage 1 alla cartella pubblica di Nginx
COPY --from=build /app/dist /usr/share/nginx/html

# Copiamo una configurazione custom di Nginx (la creeremo tra poco)
# Serve per far funzionare il React Router (altrimenti se ricarichi la pagina ti dà 404)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]