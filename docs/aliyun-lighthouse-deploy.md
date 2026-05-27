# 阿里云轻量应用服务器部署说明

## 适用范围

本项目当前是一个单体 Node 服务：

- [`server.mjs`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/server.mjs) 提供静态页面
- 同时提供 `/api/tts/*` 与 `/api/teacher/*` 接口

因此最简单的阿里云部署方式是：

- 购买一台 Linux 轻量应用服务器
- 在服务器上安装 Node.js 20
- 上传项目代码
- 使用 `pm2` 运行 `node server.mjs`
- 使用 Nginx 反向代理到 `3000` 端口

这条路线比 SAE 更省事，因为它不需要你先配置：

- VPC
- vSwitch
- 安全组细分网络
- 容器镜像仓库
- SAE 镜像部署链路

官方参考：

- 轻量应用服务器产品入口：<https://help.aliyun.com/zh/simple-application-server/>
- 新手指引：<https://help.aliyun.com/zh/simple-application-server/getting-started/getting-started>
- 防火墙规则说明：<https://help.aliyun.com/zh/simple-application-server/developer-reference/api-swas-open-2020-06-01-createfirewallrules>
- Node.js 环境安装 SSL 证书：<https://help.aliyun.com/zh/simple-application-server/use-cases/install-an-ssl-certificate-in-a-node-js-runtime/>

## 当前仓库现状

仓库已经具备：

- 启动脚本：`npm start`
- 实际启动命令：`node server.mjs`
- 服务监听 `PORT`，默认 `3000`
- MiniMax TTS 与教师代理环境变量读取逻辑

相关位置：

- [`package.json`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/package.json)
- [`server.mjs`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/server.mjs:15)
- [`src/services/tts.js`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/src/services/tts.js:11)
- [`src/services/teacherAgent.js`](/C:/Users/kalvi/Documents/claude%20application/math-classroom/src/services/teacherAgent.js:45)

## 第一步：购买轻量应用服务器

推荐选择：

- 地域：离你的主要用户近，若主要在中国大陆，优先大陆地域
- 镜像：`Ubuntu 22.04` 或 `Ubuntu 24.04`
- 配置：`2 vCPU / 2 GB RAM` 起步更稳

如果只是测试，也可以先从：

- `2 vCPU / 1 GB RAM`

开始。

之所以不推荐太低配置，是因为当前项目包含：

- 页面服务
- TTS 接口
- 教师代理接口
- 启动时预热逻辑

## 第二步：放行端口

轻量应用服务器默认放行：

- `22`（SSH）
- `80`（HTTP）
- `443`（HTTPS）

这是阿里云官方防火墙说明中的默认行为。  
如果你准备先直接访问 Node 服务，也可以额外放行：

- `3000`

但正式环境更推荐：

- Node 只监听 `3000`
- 公网只开放 `80/443`
- Nginx 反代到 `3000`

## 第三步：连接服务器

可以使用：

- 阿里云控制台 Workbench
- 本地 SSH 客户端

例如：

```bash
ssh root@<你的公网IP>
```

## 第四步：安装基础环境

先更新系统并安装常用工具：

```bash
apt update && apt upgrade -y
apt install -y curl git nginx
```

安装 Node.js 20：

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
```

验证：

```bash
node -v
npm -v
```

建议输出 Node 20。

## 第五步：上传项目代码

有两种最简单的方法。

### 方法 A：直接 git clone

如果你的仓库已经在 GitHub：

```bash
cd /srv
git clone <你的仓库地址> math-classroom
cd /srv/math-classroom
```

### 方法 B：本地打包上传

如果暂时不想公开仓库，可以在本地把项目上传到服务器，再解压到：

```bash
/srv/math-classroom
```

## 第六步：安装依赖

进入项目目录：

```bash
cd /srv/math-classroom
npm install
```

如果后续你只想用锁文件更稳定，也可以使用：

```bash
npm ci
```

## 第七步：配置环境变量

最少要有：

```bash
export PORT=3000
export MINIMAX_API_KEY=你的Key
```

如果你希望拆开配置：

```bash
export PORT=3000
export MINIMAX_TTS_API_KEY=...
export MINIMAX_TEXT_API_KEY=...
```

更推荐的做法是在项目目录下创建 `.env` 或 systemd/pm2 启动环境，而不是每次手动 `export`。

如果你要最简单可用，可以在项目目录新建 `.env`，内容示例：

```env
PORT=3000
MINIMAX_API_KEY=your_minimax_api_key
```

## 第八步：先直接启动验证

先不用 Nginx，直接验证 Node 服务是否能跑起来：

```bash
cd /srv/math-classroom
npm start
```

如果正常，你应该能看到类似日志：

```text
Math classroom server running at http://localhost:3000
```

然后在服务器内测：

```bash
curl http://127.0.0.1:3000/
curl http://127.0.0.1:3000/api/tts/preload
```

## 第九步：使用 PM2 持续运行

安装 PM2：

```bash
npm install -g pm2
```

启动项目：

```bash
cd /srv/math-classroom
pm2 start server.mjs --name math-classroom
```

保存进程：

```bash
pm2 save
```

设置开机自启：

```bash
pm2 startup
```

按照终端输出再执行一次它给你的那条命令即可。

常用命令：

```bash
pm2 status
pm2 logs math-classroom
pm2 restart math-classroom
pm2 stop math-classroom
```

## 第十步：配置 Nginx 反向代理

创建站点配置：

```bash
cat >/etc/nginx/sites-available/math-classroom <<'EOF'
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
EOF
```

启用配置：

```bash
ln -s /etc/nginx/sites-available/math-classroom /etc/nginx/sites-enabled/math-classroom
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
```

现在访问：

```text
http://你的公网IP/
```

应该就能打开首页。

## 第十一步：绑定域名

如果你有域名：

1. 在域名 DNS 控制台添加 `A` 记录
2. 指向轻量服务器公网 IP
3. 等待解析生效

如果部署在中国内地并对外正式访问，域名需要先完成备案。

## 第十二步：配置 HTTPS

阿里云官方说明：

- 轻量应用服务器的一键 HTTPS 主要面向部分应用镜像
- 对于普通 Node.js 项目，通常需要手动配置证书

参考：

- [一键设置 HTTPS](https://help.aliyun.com/zh/simple-application-server/user-guide/quickly-configure-https/)
- [在 Node.js 环境安装 SSL 证书（Linux）](https://help.aliyun.com/zh/simple-application-server/use-cases/install-an-ssl-certificate-in-a-node-js-runtime/)

最简单实用的做法：

1. 申请阿里云免费证书或使用你自己的证书
2. 下载 `Nginx` 版本证书文件
3. 把证书挂到 Nginx 上

Nginx HTTPS 配置示例：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/private.key;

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

改完后：

```bash
nginx -t
systemctl reload nginx
```

## 部署后验证

至少检查下面 4 项：

1. 首页可访问
2. `/api/tts/preload` 返回 JSON
3. 能进入课堂第一页
4. 前五页老师讲解、翻页讲解和语音都正常

建议直接验证：

```text
http://你的域名/
http://你的域名/api/tts/preload
```

如果启用了 HTTPS，则改为 `https://`

## 更新部署

如果后续你改了代码，更新流程通常就是：

```bash
cd /srv/math-classroom
git pull
npm install
pm2 restart math-classroom
```

如果依赖没变，也可以省略 `npm install`。

## 常见问题

### 1. 页面打不开

优先检查：

- 轻量服务器是否在运行
- 防火墙是否放行 `80/443`
- Nginx 是否启动
- Node 服务是否在 `3000` 正常监听

检查命令：

```bash
pm2 status
systemctl status nginx
ss -lntp | grep 3000
```

### 2. 首页能开，但语音或老师讲解报错

通常是环境变量未配置或 Key 无效。先检查：

- `MINIMAX_API_KEY`
- 或拆分后的 `MINIMAX_TTS_API_KEY`
- `MINIMAX_TEXT_API_KEY`

### 3. PM2 重启后服务没起来

先看日志：

```bash
pm2 logs math-classroom
```

常见原因：

- 当前目录不对
- 环境变量没带上
- 依赖未安装

### 4. HTTPS 不生效

优先检查：

- 域名是否已解析到公网 IP
- 域名是否已备案
- Nginx 证书路径是否正确
- 443 端口是否已放行

## 适合你的原因

对当前这个项目，轻量应用服务器更适合“先跑起来”：

- 不需要镜像仓库
- 不需要 SAE 网络配置
- 不需要理解 vSwitch / VPC
- 更接近传统的“买机器 -> 上传代码 -> 启动服务”

如果你后面确认用户量和项目稳定下来，再迁到 SAE 也不晚。

