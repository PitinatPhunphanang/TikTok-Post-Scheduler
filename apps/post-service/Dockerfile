FROM node:20-slim
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install
COPY . .
RUN npx prisma generate --schema=src/prisma/schema.prisma || true
EXPOSE 4001
CMD ["npm", "run", "start:dev"]
