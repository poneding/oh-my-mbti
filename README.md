# Oh My MBTI

免费的中文 MBTI 偏好探索平台。访客可以直接完成测试，在当前浏览器中保存结果和日记。静态部署即可使用全部核心探索功能。启用可选 API 后，可以用账号手动同步备份，也可以创建可撤回的匿名分享链接。

## 本地启动

需要 Node.js 22.13+（22.x）或 24+。测试与构建使用 Node.js 24 验证。

```sh
npm ci
npm run dev
```

打开 [http://localhost:5173](http://localhost:5173)。开始测试、百科、历史与日记均可匿名使用。

```sh
npm run check
npm test
npm run build
npm run preview
```

也可用 `npm run verify` 一次执行测试与构建。开发服务器和静态部署之间的 IndexedDB 是按源隔离的，协议、域名或端口变化后，本地历史会留在原地址。

## Make 命令

需要 GNU Make、Node.js 22.13+（22.x）或 24+，以及 Go 1.25+。容器命令另需 Docker、Compose 与 Buildx。

| 命令 | 作用 |
| --- | --- |
| `make install` | 按锁文件安装前端依赖并下载 Go 模块 |
| `make lint` | 运行 ESLint 和 `go vet` |
| `make test` | 运行前端与 Go 自动化测试 |
| `make build` | 生成 `dist/` 静态站点及 `bin/` 后端程序 |
| `make check` | 运行 lint、测试和生产构建 |
| `make dev` | 启动本地 Vite 开发站点 |
| `make run` | 按 `.env` 启动 Nginx、API 和 PostgreSQL |
| `make docker-build` | 构建当前机器架构的前后端镜像，供本地试用 |
| `make docker-push` | 构建并推送前后端多架构镜像，随后查看远端清单 |

## 产品功能

| 页面 | 功能 |
| --- | --- |
| `/` 与 `/test` | 四维介绍、16 型入口。40、80 或 120 道独立题目，单题作答、前后导航、跳题、概览和恢复，支持仅补未答 |
| `/result/:id` | 本次作答摘要、四维强度与覆盖度、类型画像或相邻画像。深度模式含情境分析。支持本机保存、PNG、PDF 和打印 |
| `/personalities` | 16 型原创解读与 Wikimedia Commons 角色头像，支持类型称呼和昵称搜索、分类、排序、收藏和详情 |
| `/cognitive-functions` | 八种功能、传统功能位置、16 种堆栈和并排比较 |
| `/compatibility` 与 `/compare` | 136 种含同型的人格组合、四种关系场景、16 个独立案例、双向视角、可分享配对链接及人格差异表 |
| `/history` 与 `/profile` | 按模式查看四维走势、两份报告对比、昵称、收藏和本地 JSON 导入导出 |
| `/articles`、`/tools` 与 `/journal` | 12 篇原创文章、三条阅读路线、全站搜索、人格倾向练习、猜测游戏、知识测验与本地日记 |

点击选项或按数字键 1–5 作答后会自动前进，最后一题进入答题概览。返回已答题会显示原选项，再次点选即可继续。概览中的「仅补未答」只走本轮尚未回答的题目，支持恢复进度。焦点在作答选项之外时，可用左右方向键换题。搜索快捷键为 Ctrl 或 Command + K。外观设置在页脚。

## 计分与解读

- 三套题库共 240 道原创题，每套独立且四维题量相等。每个维度的正反向题各半，带同等总权重。关键题的权重为 1.25，普通题为 1。
- 五级答案赋值为 −2、−1、0、1、2。计算把答案与题目方向、题重相乘，按该维度已作答题目的最大绝对总分归一化。第一端百分比为 `round(50 + 50 × 加权和 / 最大绝对总分)`，另一端取其补数。
- 中立题计为零并保留在分母中。跳过题不进入分子或分母。快速、标准模式需完成至少 70%，深度模式需完成至少 75%。每个维度也需完成至少一半。
- 离 50 不超过 5 个百分点时提示接近平衡。一个或两个维度接近平衡时，报告用问号标出并并排展示相邻画像。三到四个维度接近平衡时，报告呈现观察练习。已保存报告和分享数据仍保留原有内部索引以兼容旧记录。解读等级综合总覆盖度、维度覆盖度和接近中点的情况。
- 深度模式把已答题分到学习与工作、社交与压力、日常与变化三组，呈现描述性的分数和作答数。场景内少于两题时只提示作答不足。
- 本项目的原创量表尚未进行心理测量验证。百分比用于描述本题库中的相对倾向。认知功能属于传统解释模型。避免用于诊断、招聘筛选和判断关系质量。

## 数据与分享

IndexedDB 由 Dexie 管理。答题进度随操作保存，报告提交后将结果写入历史并移除逐题草稿。资料、日记和收藏默认保存在本地。在个人中心可导出 JSON 或清除本机数据。

- 个人中心支持预览并导入此前导出的 JSON。相同报告、收藏及已有的本机草稿和昵称优先保留，日记合并时取较新版本。
- 历史默认用最近测试的模式绘制走势。跨模式可并列查看成绩，同模式报告可另看分差。
- 静态站点支持分享快照。每次生成一个随机地址，类型和四维摘要位于 URL 片段，可跨设备打开。发出后无法撤回。
- 启用 API 时，可选择创建 30 天有效的匿名服务器链接，并从报告或个人中心撤回。数据库只保存摘要、随机标识、撤回凭据哈希和到期时间。API 不接收逐题答案或私人报告 ID。
- 登录后可以选择将本机的已完成报告、日记、收藏和昵称上传为云端备份。每次上传替换上一份版本，恢复时合并本机内容。账号删除会同时清除该账号的登录会话与云端备份。匿名分享的撤回凭据保存在创建链接的浏览器。

## 生产构建与 SEO

参考 `.env.example` 设置 `VITE_SITE_URL` 为实际公网 HTTPS 源后执行 `npm run build`。构建预渲染公开页面，为页面生成标题、描述、Canonical、Open Graph 和 Twitter Card，并输出 `sitemap.xml` 与 `robots.txt`。

将 `dist` 内容部署到站点根路径。静态主机先尝试 `<路径>/index.html`，其他前端路由回退到 `spa.html`。其中的默认元信息禁止索引，个人报告、历史、日记、账号与分享页不进入站点地图。构建包含 Nginx 示例与 Netlify 可读取的 `_redirects`。使用 HTTPS 以启用浏览器的安全上下文功能，包括随机报告 ID 和剪贴板访问。

### Docker 静态版

```sh
docker build --target web --build-arg VITE_SITE_URL=http://localhost:8080 -t oh-my-mbti .
docker run --rm -p 127.0.0.1:8080:80 oh-my-mbti
```

打开 [http://localhost:8080](http://localhost:8080)。上线时将构建参数改为实际 HTTPS 域名，并在 Nginx 容器前配置 TLS。

### Docker Compose 完整版

将 `.env.example` 复制为 `.env`，为 `POSTGRES_PASSWORD` 设置一个随机密码，然后启动。

```sh
docker compose up --build -d
docker compose ps
```

Compose 启动前端 Nginx、Go API 和 PostgreSQL，默认监听 `127.0.0.1:8080`。数据库只在容器网络可达，并通过命名卷持久化。要改变对外地址，应同时配置 `WEB_PORT` 和真实的 `VITE_SITE_URL`。反向代理终止 TLS 时设置 `COOKIE_SECURE=true`，且 `APP_ORIGIN` 应与实际页面源一致（省略时继承 `VITE_SITE_URL`）。

若直接运行 API，使用 Go 1.25+。提供 `DATABASE_URL`（或者标准的 `PGHOST`、`PGUSER`、`PGPASSWORD`、`PGDATABASE` 等变量）、`APP_ORIGIN` 与可选的 `PORT`，然后在 `server` 中运行 `go run .`。本地前端代理使用 `DEV_API_ORIGIN` 和 `VITE_ENABLE_API=true`。在本地纯 HTTP 调试时设 `COOKIE_SECURE=false`。API 的 `TRUST_PROXY` 只适用于可信代理后方，Compose 的 Nginx 会覆盖转发 IP 字段。

### 发布多架构镜像

默认将 `linux/amd64` 和 `linux/arm64` 发布到以下镜像。Docker 会根据运行环境拉取匹配架构。

- `registry.cn-hangzhou.aliyuncs.com/pding/oh-my-mbti-backend:latest`
- `registry.cn-hangzhou.aliyuncs.com/pding/oh-my-mbti-frontend:latest`

```sh
docker login registry.cn-hangzhou.aliyuncs.com
make docker-push
# 发布指定版本。正式部署时，将 VITE_SITE_URL 设为实际公网地址。
make docker-push TAG=1.0.0 VITE_SITE_URL=https://mbti.example.com
```

前端发布镜像默认启用同源 API，请与 Compose 中名为 `api` 的服务一起运行。独立静态部署可在构建时设置 `VITE_ENABLE_API=false`。发布变量通过环境或 Make 命令行传入，可用 `BUILDER` 选择已有 Buildx 构建器，用 `PLATFORMS` 覆盖平台列表。

需要直接使用发布镜像时，在 `.env` 中设置 `FRONTEND_IMAGE`、`BACKEND_IMAGE` 和实际部署地址，再执行：

```sh
docker compose pull
docker compose up -d --no-build
```

### 自动化验证

```sh
npm run verify
cd server
go test ./...
go vet ./...
```

前端覆盖计分边界、反向与权重、三个模式、缺失题、深度情境统计，以及答题、修改、保存、恢复、提交、报告、路由和比较。可在已启动的独立测试部署执行如下 HTTP 冒烟测试。脚本会创建、测试并删除一个随机测试账号和分享记录。

```sh
npx tsx scripts/smoke-api.ts http://localhost:8080
```

## 维护入口

- `src/app` 包含路由、统一布局、搜索与页面元信息。功能页面、历史图表和 PDF 库按需加载。
- `src/features/assessment` 包含题库、模式规则、Zod 模型、计分与报告。增改题目时检查 ID 版本、方向、分类、权重和题量。
- `src/features/personality/data.ts`、`src/features/cognitive-functions/data.ts`、`src/features/articles/data.ts` 分别维护原创画像、功能资料和文章。
- `public/portraits` 包含 16 张裁切为 WebP 的人物头像。原图由 [Гибаничар](https://commons.wikimedia.org/wiki/User:%D0%93%D0%B8%D0%B1%D0%B0%D0%BD%D0%B8%D1%87%D0%B0%D1%80) 发布在 Wikimedia Commons，许可为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。`src/features/personality/portraits.ts` 维护社区昵称和各原图链接。不同社区的昵称可能有差异。
- 中英文类型称呼参照 [16Personalities 类型目录](https://www.16personalities.com/ch/%E7%B1%BB%E5%9E%8B%E6%8F%8F%E8%BF%B0)，例如 ENTP「辩论家 / Debater」。站内测评题目与解读均为原创。
- `src/features/compatibility/data.ts` 存放四种关系场景的偏好解读。`src/features/compatibility/cases.ts` 存放独立撰写的配对案例。网址参数 `a`、`b`、`rel` 仅存类型和场景。
- `src/lib/storage.ts` 封装 IndexedDB、草稿提交和备份模型。 `src/lib/api.ts` 封装同源 JSON 请求。Zustand 管理答题和外观状态，TanStack Query 管理云端读取。
- `src/components` 与 `src/styles` 包含 Radix 对话框、通用组件与主题。答题切换由 Framer Motion 驱动，历史图表由 Recharts 呈现。
- `server` 包含 Go REST API、PostgreSQL 表结构与测试。账号密码使用 bcrypt，登录会话和分享撤回凭据只保存哈希。
