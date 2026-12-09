FROM node:22-alpine
WORKDIR /app
COPY . .
RUN rm -f server/data.sqlite*
ENV PORT=8080 DB=/data/data.sqlite TRUST_PROXY=1 NODE_NO_WARNINGS=1
VOLUME /data
EXPOSE 8080
CMD ["node", "server/server.mjs"]
