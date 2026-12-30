FROM node:22-slim AS build
# Cần cả lõi Python: web đóng gói nó để chạy trong trình duyệt (scripts/pack-python.mjs)
WORKDIR /src/apps/web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci
COPY research_core /src/research_core
COPY scripts /src/scripts
COPY apps/web .
ARG RESCUE_API=http://api:8000
ENV RESCUE_API=$RESCUE_API
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0
COPY --from=build /src/apps/web/.next/standalone ./
COPY --from=build /src/apps/web/.next/static ./.next/static
COPY --from=build /src/apps/web/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
