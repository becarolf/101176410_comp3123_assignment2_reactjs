FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY src ./src

RUN mkdir -p uploads logs \
  && chown -R node:node /app

ENV NODE_ENV=production

USER node

EXPOSE 3000

CMD ["npm", "start"]