# 静态产物与 CPU 架构无关，在构建机上运行 Node 和 Vite。
FROM --platform=$BUILDPLATFORM node:24-alpine AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
COPY public ./public
COPY scripts ./scripts
COPY deploy ./deploy
ARG VITE_SITE_URL=http://localhost:8080
ARG VITE_ENABLE_API=false
ENV VITE_SITE_URL=$VITE_SITE_URL VITE_ENABLE_API=$VITE_ENABLE_API
RUN npm run build && \
    if [ "$VITE_ENABLE_API" = "true" ]; then cp deploy/nginx-api.conf /app/nginx.conf; \
    else cp deploy/nginx.conf /app/nginx.conf; fi

FROM --platform=$BUILDPLATFORM golang:1.26-alpine AS backend
WORKDIR /app
COPY server/go.mod server/go.sum ./
RUN go mod download
COPY server/ ./
ARG TARGETOS
ARG TARGETARCH
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -o /app/oh-my-mbti .

FROM alpine:3 AS api
USER 65532:65532
COPY --from=backend /app/oh-my-mbti /usr/local/bin/oh-my-mbti
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/oh-my-mbti"]

FROM nginx:alpine AS web
COPY --from=frontend /app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend /app/dist /usr/share/nginx/html
EXPOSE 80
