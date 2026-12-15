FROM node:20-alpine
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci
COPY src ./src
COPY db ./db
EXPOSE 5000
CMD ["npm", "run", "dev"]
