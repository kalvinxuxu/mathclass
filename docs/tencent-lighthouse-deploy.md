# 腾讯云轻量服务器部署说明

## 适用范围

当前项目是一个单体 Node 服务：

- `server.mjs` 提供页面
- 同时提供 `/api/tts/*` 与 `/api/teacher/*` 接口

因此在腾讯云轻量服务器上的最简单部署方式是：

- 服务器上安装 Node.js 20
- 项目放在 `/srv/math-classroom`
- 使用 `pm2` 托管 `server.mjs`
- 用 Nginx 反向代理到 `3000`

## 当前线上约定

根据当前服务器状态，线上已经在使用：

- 部署目录：`/srv/math-classroom`
- PM2 服务名：`math-classroom`
- 应用访问地址：`http://82.156.103.73/`

如果后续目录或服务名变了，这份文档里的命令也要一起更新。

## 首次部署

### 1. 安装基础环境

以 Ubuntu 为例：

```bash
apt update && apt upgrade -y
apt install -y curl git nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
npm install -g pm2
```

验证：

```bash
node -v
npm -v
pm2 -v
```

### 2. 拉取代码

```bash
cd /srv
git clone <你的仓库地址> math-classroom
cd /srv/math-classroom
```

### 3. 安装依赖

```bash
npm install
```

如果你希望严格按锁文件安装：

```bash
npm ci
```

### 4. 配置环境变量

最少需要：

```env
PORT=3000
MINIMAX_API_KEY=your_minimax_api_key
```

建议把环境变量放到 PM2 配置、systemd，或者项目目录下的 `.env`，不要每次手工导出。

### 5. 启动服务

```bash
cd /srv/math-classroom
pm2 start server.mjs --name math-classroom
pm2 save
pm2 startup
```

按 `pm2 startup` 输出再执行一次它给的命令。

### 6. 配置 Nginx

最小反代配置：

```nginx
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

改完后重载：

```bash
nginx -t
systemctl reload nginx
```

## 日常更新

以后线上更新，优先按下面这组命令执行。

### 标准更新命令

```bash
cd /srv/math-classroom
git pull --ff-only origin master
npm install
pm2 restart math-classroom
pm2 status
```

如果确定 `package.json` 和锁文件都没变，也可以跳过 `npm install`：

```bash
cd /srv/math-classroom
git pull --ff-only origin master
pm2 restart math-classroom
pm2 status
```

### 更新后验证

```bash
curl -I http://127.0.0.1:3000/
curl http://127.0.0.1:3000/api/tts/preload
```

如果前面挂了 Nginx，再补一个公网检查：

```bash
curl -I http://82.156.103.73/
```

### 查看当前上线版本

```bash
cd /srv/math-classroom
git log --oneline -1
```

## 常用运维命令

### PM2

```bash
pm2 status
pm2 logs math-classroom
pm2 restart math-classroom
pm2 stop math-classroom
pm2 delete math-classroom
```

### Nginx

```bash
nginx -t
systemctl status nginx
systemctl reload nginx
systemctl restart nginx
```

### 端口排查

```bash
ss -lntp | grep 3000
ss -lntp | grep 80
ss -lntp | grep 443
```

## 故障排查

### 1. `git pull` 失败

先看是不是线上目录有本地改动：

```bash
cd /srv/math-classroom
git status --short
```

如果线上改过文件，不要直接强拉，先确认这些改动是否还需要保留。

### 2. `pm2 restart` 后页面仍旧是旧版本

先确认代码确实拉到了新提交：

```bash
cd /srv/math-classroom
git log --oneline -1
```

再看 PM2 日志：

```bash
pm2 logs math-classroom --lines 100
```

### 3. 服务进程在线但页面打不开

依次检查：

```bash
curl -I http://127.0.0.1:3000/
systemctl status nginx
ss -lntp | grep 3000
ss -lntp | grep 80
```

### 4. 接口报错

通常先检查环境变量或服务日志：

```bash
pm2 logs math-classroom --lines 100
```

重点看：

- `MINIMAX_API_KEY`
- `MINIMAX_TTS_API_KEY`
- `MINIMAX_TEXT_API_KEY`

## 推荐的最短上线流程

如果只是像这次一样改了前端展示或服务代码，默认用这一套：

```bash
cd /srv/math-classroom
git pull --ff-only origin master
pm2 restart math-classroom
pm2 status
curl -I http://127.0.0.1:3000/
```

这是后续最适合直接复用的一组命令。
