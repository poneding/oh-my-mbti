DOCKER ?= docker
NPM ?= npm
GO ?= go

REGISTRY ?= registry.cn-hangzhou.aliyuncs.com/pding
TAG ?= latest
PLATFORMS ?= linux/amd64,linux/arm64
BUILDER ?=
VITE_SITE_URL ?= http://localhost:8080
VITE_ENABLE_API ?= true

BACKEND_IMAGE ?= $(REGISTRY)/oh-my-mbti-backend:$(TAG)
FRONTEND_IMAGE ?= $(REGISTRY)/oh-my-mbti-frontend:$(TAG)

BUILDX = $(DOCKER) buildx build $(if $(strip $(BUILDER)),--builder "$(BUILDER)")
FRONTEND_ARGS = --build-arg "VITE_SITE_URL=$(VITE_SITE_URL)" --build-arg "VITE_ENABLE_API=$(VITE_ENABLE_API)"
PUSH_FLAGS = --platform "$(PLATFORMS)" --provenance=false --sbom=false --push

.DEFAULT_GOAL := check
.PHONY: check lint test build install run dev docker-build docker-push docker-push-backend docker-push-frontend

check: lint test build

lint:
	$(NPM) run lint
	$(GO) -C server vet ./...

test:
	$(NPM) test
	$(GO) -C server test ./...

build:
	$(NPM) run build
	$(GO) -C server build -trimpath -o ../bin/oh-my-mbti-backend$(shell $(GO) env GOEXE) .

install:
	$(NPM) ci
	$(GO) -C server mod download

run:
	$(DOCKER) compose up --build

dev:
	$(NPM) run dev

docker-build:
	$(BUILDX) --target api --tag oh-my-mbti-backend:local --load .
	$(BUILDX) --target web $(FRONTEND_ARGS) --tag oh-my-mbti-frontend:local --load .

docker-push: docker-push-backend docker-push-frontend
	$(DOCKER) buildx imagetools inspect "$(BACKEND_IMAGE)"
	$(DOCKER) buildx imagetools inspect "$(FRONTEND_IMAGE)"

docker-push-backend:
	$(BUILDX) $(PUSH_FLAGS) --target api --tag "$(BACKEND_IMAGE)" .

docker-push-frontend:
	$(BUILDX) $(PUSH_FLAGS) --target web $(FRONTEND_ARGS) --tag "$(FRONTEND_IMAGE)" .
