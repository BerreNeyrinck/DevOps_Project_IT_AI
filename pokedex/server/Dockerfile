FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 3000
# alles hierboven is standaard node setup

#start de server op met cmd "node server.js", dubbel check dit ffe
CMD ["node", "server.js"] 