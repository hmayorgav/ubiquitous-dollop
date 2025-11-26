FROM node:18-alpine

WORKDIR /app

# Instalar dependencias para compilar better-sqlite3
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm install

COPY . .

# Crear directorios necesarios
RUN mkdir -p keys data certificates uploads

EXPOSE 3001

CMD ["npm", "start"]
