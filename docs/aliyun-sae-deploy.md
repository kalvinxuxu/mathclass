# 阿里云 SAE 部署说明

## 适用范围

本项目当前是一个单体 Node 服务：

- [`server.mjs`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/server.mjs) 提供静态页面
- 同时提供 `/api/tts/*` 与 `/api/teacher/*` 接口

因此最适合的阿里云 SAE 部署方式是：

- 先将仓库构建为一个 Docker 镜像
- 再通过阿里云 SAE 以 `镜像部署` 的方式上线

官方参考：

- [什么是 SAE](https://help.aliyun.com/zh/sae/product-overview/what-is-serverless-app-engine)
- [SAE 支持的镜像部署方式以及如何部署镜像](https://help.aliyun.com/sae/serverless-app-engine-upgrade/use-cases/use-images-to-deploy-applications-in-the-sae-console)
- [镜像方式部署应用](https://help.aliyun.com/zh/sae/serverless-app-engine-classic/user-guide/deploy-applications-in-other-languages-by-using-images-in-the-sae-console)
- [覆盖镜像默认启动命令](https://help.aliyun.com/zh/sae/set-startup-command)

## 为什么推荐镜像部署

对当前项目来说，镜像部署比源码部署更稳：

- 项目启动方式已经固定为 `npm start`
- 服务端口已经兼容 `PORT`
- 页面资源和 API 都在同一个服务里
- 后续如果要迁到别的平台，镜像也更容易复用

当前服务端口读取见：

- [`server.mjs`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/server.mjs:15)

当前服务启动见：

- [`server.mjs`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/server.mjs:300)

## 当前仓库现状

仓库已经具备：

- 启动脚本：`npm start`
- 运行脚本：`node server.mjs`
- MiniMax TTS 与教师代理环境变量读取逻辑

相关位置：

- [`package.json`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/package.json)
- [`src/services/tts.js`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/src/services/tts.js:11)
- [`src/services/teacherAgent.js`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/src/services/teacherAgent.js:45)

当前仓库还**没有** `Dockerfile`，因此上 SAE 前需要先补镜像构建文件。

## 第一步：准备 Dockerfile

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

- 当前项目不依赖前端单独打包产物
- `server.mjs` 会直接提供页面和接口
- 因此镜像启动时直接运行 `npm start` 即可

如果你后续增加严格的构建步骤，再扩展 Dockerfile。

## 第二步：构建并推送镜像到 ACR

阿里云 SAE 的镜像部署，最自然的搭配是阿里云容器镜像服务 ACR。

官方文档说明 SAE 支持从 ACR 拉取镜像，并支持免密拉取同账号镜像。

参考：

- [SAE 支持的镜像部署方式以及如何部署镜像](https://help.aliyun.com/sae/serverless-app-engine-upgrade/use-cases/use-images-to-deploy-applications-in-the-sae-console)

本地构建示例：

```bash
docker build -t registry.cn-hangzhou.aliyuncs.com/<namespace>/math-classroom:latest .
```

推送示例：

```bash
docker push registry.cn-hangzhou.aliyuncs.com/<namespace>/math-classroom:latest
```

建议至少保留两个标签：

- `latest`
- 版本号或提交号，例如 `v0.1.0`、`2026-05-26`、`git-sha`

这样后续回滚更方便。

## 第三步：在 SAE 创建应用

进入阿里云 SAE 控制台后：

1. 创建命名空间
2. 选择创建应用
3. 部署方式选择 `镜像部署`
4. 选择 ACR 中的镜像版本
5. 设置容器端口为 `3000`
6. 配置环境变量
7. 设置实例规格和副本数
8. 创建并部署应用

根据阿里云官方文档，SAE 支持：

- 镜像部署
- 代码包/源码部署
- 环境变量注入
- 日志、监控、弹性伸缩
- 自定义域名和 HTTPS

## 第四步：启动命令与端口配置

如果镜像中已经通过 Dockerfile 指定了：

```dockerfile
CMD ["npm", "start"]
```

通常不需要额外覆盖启动命令。

如果你在 SAE 控制台里手动覆盖启动命令，也建议保持为：

```bash
npm start
```

端口配置建议：

- 容器端口：`3000`
- 环境变量：`PORT=3000`

虽然代码支持读取平台注入的 `PORT`，但在 SAE 中显式统一成 `3000` 最不容易出错。

## 第五步：环境变量

最少配置：

```env
PORT=3000
MINIMAX_API_KEY=your_minimax_api_key
```

如果你希望分开控制语音和教师代理，也可以额外配置：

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

- 如果只配置 `MINIMAX_API_KEY`，当前代码会优先复用它给 TTS 和教师代理
- 建议使用 SAE 的环境变量管理，不要把真实密钥写进仓库

## 第六步：实例规格建议

第一版建议：

- CPU：`0.5 核`
- 内存：`1 GiB`
- 副本数：`1`

原因：

- 当前是课堂型单体应用，不是高并发系统
- 启动时会有一次 TTS 预热
- 单副本最适合先验证功能链路

如果后续课堂流量增加，可以再升级到：

- CPU：`1 核`
- 内存：`2 GiB`
- 副本数：`2`

## 第七步：绑定域名与 HTTPS

阿里云 SAE 支持给 Web 应用绑定自定义域名，并可配置 HTTPS。

官方参考：

- [CreateWebCustomDomainInput](https://help.aliyun.com/zh/sae/api-sae-2019-05-06-struct-createwebcustomdomaininput)

重点约束：

- 自定义域名应为 **已备案或已接入备案** 的域名
- 协议可选 `HTTP`、`HTTPS` 或 `HTTP,HTTPS`

建议顺序：

1. 先使用 SAE 默认提供的访问入口验证应用
2. 再绑定自己的二级域名，例如 `math.example.com`
3. 最后启用 HTTPS 并切正式流量

如果面向中国大陆公网访问，正式域名请先完成备案。

## 第八步：部署后验证

部署完成后，至少检查下面 4 项：

1. 首页是否可访问

```text
https://你的域名/
```

2. TTS 预热接口是否可返回 JSON

```text
https://你的域名/api/tts/preload
```

3. 是否能正常进入课堂第一页

4. 前五页老师讲解、语音播放、翻页继续讲解是否正常

## 常见问题

### 1. 页面能打开，但语音或教师代理报错

通常是环境变量未配置或 Key 无效。优先检查：

- `MINIMAX_API_KEY`
- 或拆分后的 `MINIMAX_TTS_API_KEY`
- `MINIMAX_TEXT_API_KEY`

### 2. SAE 显示部署成功，但页面打不开

优先检查：

- 容器端口是否设置为 `3000`
- 应用启动命令是否仍是 `npm start`
- 启动日志里是否输出了服务已启动

正常日志应包含：

```text
Math classroom server running at http://localhost:3000
```

### 3. 镜像拉取失败

优先检查：

- 镜像是否已经成功推送到 ACR
- SAE 与 ACR 是否在同账号或可访问范围内
- 镜像标签是否填写正确

阿里云官方说明：

- SAE 支持免密拉取同账号镜像
- 跨账号或特殊镜像可能需要额外配置

### 4. 自定义域名绑定失败

优先检查：

- 域名是否已备案或接入备案
- 域名解析是否已经生效
- SAE 中的域名协议和证书配置是否完整

### 5. 是否需要挂载持久化存储

当前版本通常不强依赖持久化卷。

原因：

- 页面资源和接口都来自代码仓库
- 当前学习记录主要在浏览器本地 `localStorage`
- 当前课堂主流程不依赖本地文件写入

只有当你后续把：

- 用户学习进度
- 服务端缓存
- 生成结果
- 服务端日志沉淀

迁移到服务端文件或数据库时，才需要进一步考虑存储方案。

## 推荐的正式环境组合

如果你准备长期在国内正式运行，推荐组合如下：

- 代码仓库：GitHub
- 镜像仓库：阿里云 ACR
- 部署平台：阿里云 SAE
- 域名：备案后的国内域名
- HTTPS：SAE 绑定证书

这套组合对当前项目最顺，后续也容易继续扩展数据库、对象存储、监控和告警。

