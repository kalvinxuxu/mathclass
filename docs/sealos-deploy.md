# Sealos 国内部署说明

## 适用范围

本项目当前是一个单体 Node 服务：

- [`server.mjs`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/server.mjs) 提供静态页面
- 同时提供 `/api/tts/*` 与 `/api/teacher/*` 接口

因此最适合的 Sealos 部署方式是：

- 整个仓库打包为一个 Docker 镜像
- 通过 Sealos 的 `应用管理 / App Launchpad` 直接部署单镜像应用

Sealos 官方文档说明：

- `应用管理` 支持单镜像部署、环境变量、多端口暴露、HTTPS 与自定义域名
- `Public Access` 打开后可直接获得公网访问地址
- 自定义域名通过 `CNAME` 指向 Sealos 分配的地址后即可绑定

参考：

- [Sealos 应用管理](https://sealos.run/docs/guides/app-launchpad)
- [Sealos App Deploy](https://sealos.io/docs/guides/app-deploy/)
- [Sealos 自定义域名](https://sealos.io/docs/guides/app-launchpad/add-a-domain/)

## 当前仓库现状

当前仓库已具备：

- 启动命令：`npm start`
- 服务监听 `PORT` 环境变量，默认端口 `3000`
- MiniMax TTS 与教师代理环境变量读取逻辑

代码位置：

- 端口读取见 [`server.mjs`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/server.mjs:15)
- 服务启动见 [`server.mjs`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/server.mjs:300)
- TTS 环境变量见 [`src/services/tts.js`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/src/services/tts.js:11)
- 教师代理环境变量见 [`src/services/teacherAgent.js`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/src/services/teacherAgent.js:45)

当前仓库还**没有** Dockerfile，因此部署到 Sealos 前需要先补一个镜像构建文件。

## 推荐部署架构

推荐路径：

1. 将仓库推送到 GitHub
2. 编写 Dockerfile
3. 构建镜像并推送到镜像仓库
4. 在 Sealos 应用管理中拉取该镜像
5. 配置环境变量
6. 打开 `Public Access`
7. 绑定自定义域名并启用 HTTPS

推荐镜像仓库：

- `GHCR`：最简单，适合 GitHub 仓库配套使用
- 阿里云容器镜像服务：国内链路更稳，适合长期正式环境

## 第一步：补 Dockerfile

在项目根目录新增 `Dockerfile`：

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY package-lock.json* ./
RUN npm install

COPY . .

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
```

说明：

- 当前项目不依赖前端单独构建产物，`server.mjs` 会直接提供页面与接口
- 因此镜像启动命令直接使用 `npm start` 即可
- 如果后续你改成更严格的生产构建流程，再调整 Dockerfile

## 第二步：本地构建并推送镜像

以 GHCR 为例：

```bash
docker build -t ghcr.io/<your-org>/math-classroom:latest .
docker push ghcr.io/<your-org>/math-classroom:latest
```

如果使用阿里云容器镜像服务，则将镜像名替换为你的阿里云镜像地址即可。

建议镜像标签至少保留两种：

- `latest`
- 版本号或提交号，例如 `2026-05-26`、`v0.1.0`、`git-sha`

这样后续回滚更方便。

## 第三步：在 Sealos 中创建应用

进入 Sealos 控制台后：

1. 打开 `应用管理 / App Launchpad`
2. 选择创建应用
3. 填写应用名称，例如 `math-classroom`
4. 镜像地址填写：

```text
ghcr.io/<your-org>/math-classroom:latest
```

5. 容器端口填写：

```text
3000
```

6. 打开 `Public Access`
7. 配置环境变量
8. 点击部署

根据 Sealos 官方文档，应用管理支持：

- 单镜像部署
- 资源配置
- 公网访问
- HTTPS/TLS
- 自定义域名
- 环境变量注入

## 第四步：配置环境变量

最少配置：

```env
PORT=3000
MINIMAX_API_KEY=your_minimax_api_key
```

如果你希望分开控制语音与教师代理，也可以使用更明确的拆分配置：

```env
PORT=3000
MINIMAX_TTS_API_KEY=your_tts_key
MINIMAX_TEXT_API_KEY=your_text_key
MINIMAX_TTS_BASE_URL=https://api.minimaxi.com
MINIMAX_TTS_MODEL=speech-2.8-hd
MINIMAX_TTS_VOICE_ID=female-chengshu
MINIMAX_TTS_AUDIO_FORMAT=mp3
MINIMAX_TEXT_BASE_URL=https://api.minimax.io/anthropic
MINIMAX_TEXT_MODEL=MiniMax-M2.7
```

说明：

- 如果只配置 `MINIMAX_API_KEY`，当前代码也会优先复用它给 TTS 与教师代理
- `PORT=3000` 建议显式配置，和 Sealos 的容器端口保持一致

## 第五步：资源建议

第一版建议配置：

- CPU：`0.5`
- Memory：`1Gi`
- Replicas：`1`

原因：

- 项目是课堂型单体应用，不是高并发接口服务
- 启动后会触发一次 TTS 预热
- 单副本先验证稳定性最省事

如果后续用户量增长，可再逐步上调：

- CPU：`1`
- Memory：`2Gi`
- Replicas：`2`

## 第六步：公网访问与 HTTPS

Sealos 的典型操作方式是：

1. 部署时先打开 `Public Access`
2. 平台先分配一个公网地址
3. 如果要用自己的域名，在域名服务商处配置 `CNAME`
4. 回到 Sealos 绑定 `Custom Domain`
5. 重新部署或更新应用

Sealos 官方文档说明：

- 启用 `Public Access` 后平台会提供域名
- 自定义域名只需要在 DNS 侧把 `CNAME` 指向 Sealos 提供的地址

参考：

- [Add a Domain](https://sealos.io/docs/guides/app-launchpad/add-a-domain/)

建议顺序：

1. 先用 Sealos 自动分配的公网地址跑通
2. 再绑定二级域名，例如 `math.example.com`
3. 最后再切正式入口

## 第七步：部署后验证

部署成功后，至少检查下面 4 项：

1. 首页可访问

```text
https://你的域名/
```

2. TTS 预热接口可返回 JSON

```text
https://你的域名/api/tts/preload
```

3. 能进入课堂第一页

4. 老师语音、前五页预生成讲解、翻页继续讲解都正常

## 常见问题

### 1. 页面能打开，但语音或老师讲解报错

通常是环境变量未配置或 Key 无效。先检查：

- `MINIMAX_API_KEY`
- 或拆分后的 `MINIMAX_TTS_API_KEY`
- `MINIMAX_TEXT_API_KEY`

### 2. 应用状态显示运行中，但页面打不开

优先检查：

- Sealos 中的容器端口是否填了 `3000`
- 是否已打开 `Public Access`
- 服务日志里是否已输出启动日志

当前服务正常启动时会输出：

```text
Math classroom server running at http://localhost:3000
```

### 3. 自定义域名不生效

优先检查：

- `CNAME` 是否已正确指向 Sealos 提供的地址
- DNS 是否已生效
- Sealos 中是否已完成 `Custom Domain` 绑定

### 4. 是否需要持久化存储

当前版本通常不强依赖持久化卷。

原因：

- 课堂页面和接口主要依赖仓库代码与环境变量
- 当前学习记录主要在浏览器本地 `localStorage`

只有当你后续把：

- 用户进度
- 课前缓存
- 生成结果
- 服务端日志

迁移到服务端文件或数据库时，才需要额外持久化存储。

## 适合正式环境的建议

如果你准备面向国内真实用户长期提供服务，建议采用下面组合：

- 代码仓库：GitHub
- 镜像仓库：阿里云容器镜像服务
- 部署平台：Sealos
- 域名：备案后的国内域名
- HTTPS：Sealos 平台托管

这样比临时公网地址更稳，也更接近正式运营环境。

