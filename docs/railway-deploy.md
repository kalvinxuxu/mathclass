# Railway 部署说明

## 适用范围

本项目当前是一个单体 Node 服务：

- `server.mjs` 提供静态页面
- 同时提供 `/api/tts/*` 与 `/api/teacher/*` 接口

因此最简单的上线方式是直接部署整个仓库，不拆前后端。

## 5 分钟部署

1. 将仓库推送到 GitHub。
2. 登录 [Railway](https://railway.com/) 并创建一个新项目。
3. 选择 `Deploy from GitHub repo`。
4. 选择当前仓库。
5. 在服务的 `Variables` 中配置环境变量。
6. 点击部署，等待构建完成。

仓库已包含：

- [`railway.json`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/railway.json)
- [`.nvmrc`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/.nvmrc)

默认使用：

- 安装命令：`npm install`
- 启动命令：`npm start`

## 必填环境变量

最少配置：

```env
MINIMAX_API_KEY=your_minimax_api_key
```

如果你希望分开控制语音和文本模型，也可以额外配置：

```env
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

- 如果只配置 `MINIMAX_API_KEY`，当前代码也会优先复用它给 TTS 和教师代理接口。
- Railway 会自动注入 `PORT`，当前服务已兼容，无需手动设置。

## 部署后验证

部署完成后，先做 3 个检查：

1. 打开 Railway 生成的域名，确认首页可访问。
2. 打开 `/api/tts/preload`，确认返回 JSON。
3. 在页面中实际触发一次语音或教师问答流程，确认接口可用。

可直接用下面两个地址检查：

- `https://你的域名/api/tts/preload`
- `https://你的域名/`

## 常见问题

### 1. 部署成功但页面接口报错

通常是环境变量未配置或 Key 无效。先检查：

- `MINIMAX_API_KEY`
- 或拆分后的 `MINIMAX_TTS_API_KEY` / `MINIMAX_TEXT_API_KEY`

### 2. 构建成功但服务没起来

先确认 Railway 服务日志里实际执行的是：

```bash
npm start
```

当前项目启动入口是：

```bash
node server.mjs
```

### 3. 是否需要执行 `npm run build`

当前不需要。

本项目运行依赖 `server.mjs` 直接提供资源和接口，Railway 只要安装依赖并启动服务即可。
