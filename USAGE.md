# 键盘车神教圈速榜 2.0 - 使用文档

## 1. 环境准备

| 依赖 | 版本要求 | 说明 |
|------|----------|------|
| Node.js | >= 18 | 推荐使用 LTS 版本 |
| npm | >= 9 | 随 Node.js 附带 |
| MongoDB | >= 7.0 | 可使用 Docker 或本地安装 |

---

## 2. 快速开始（本地开发）

### 2.1 安装依赖

在项目**根目录**执行：

```bash
npm install
```

> 项目使用 npm workspaces，此命令会自动安装 `client/` 和 `server/` 的所有依赖。

### 2.2 启动 MongoDB

**方式 A：本地安装 MongoDB Community Server（推荐，Windows 用户首选）**

> 适合不需要 Docker 的 Windows 用户，安装一次即可长期使用。

**步骤：**

1. 打开下载地址：https://www.mongodb.com/try/download/community
2. 选择以下选项：
   - **Version**：选择最新稳定版（如 7.0.x 或 8.0.x）
   - **Platform**：选择 `Windows`
   - **Package**：选择 `msi`
3. 点击 **Download** 下载 `.msi` 安装包
4. 双击运行安装程序，按以下步骤操作：

| 安装界面 | 操作 |
|----------|------|
| Setup Type | 选择 **Complete** |
| Service Configuration | 勾选 **Install MongoDB as a Service**（默认） |
| Data Directory | 保持默认（如 `C:\Program Files\MongoDB\Server\7.0\data`） |
| Install MongoDB Compass | 建议勾选（图形化管理工具） |

5. 点击 **Install** 完成安装

**验证安装：**

安装完成后，MongoDB 已自动作为 Windows 服务运行。打开 CMD 执行：

```cmd
mongosh
```

若出现 `>` 提示符，说明 MongoDB 正常运行。输入 `exit` 退出。

**管理 MongoDB 服务：**

- 按 `Win + R`，输入 `services.msc`，回车打开服务管理器
- 找到 **MongoDB Server (MongoDB)** 服务
- 右键可 **启动/停止/重启** 服务
- 双击可设置 **启动类型**（建议设为"自动"）

---

**方式 B：使用 Docker（适合已有 Docker 环境的用户）**

```bash
docker-compose up -d
```

项目根目录已包含 `docker-compose.yml`，会启动 MongoDB 7 并将数据持久化到 Docker Volume。

### 2.3 配置环境变量

```bash
# 进入 server 目录，复制环境变量模板
cd server
cp .env.example .env
```

默认配置即可用于本地开发，无需修改。配置项说明：

| 变量 | 默认值 | 说明 |
|------|--------|------|
| PORT | 3000 | 后端服务端口 |
| MONGODB_URI | mongodb://localhost:27017/kbracer | 数据库连接地址 |
| JWT_SECRET | your-secret-key | JWT 签名密钥 |
| JWT_EXPIRES_IN | 7d | Token 有效期 |
| UPLOAD_DIR | ./uploads | 图片上传目录 |
| UPLOAD_MAX_SIZE | 5242880 | 上传文件大小限制(5MB) |

### 2.4 初始化管理员账号

```bash
# 在项目根目录执行
npm run seed
```

执行成功后会创建默认管理员账号：

| 用户名 | 密码 |
|--------|------|
| admin | admin123 |

> 注意：如果账号已存在，脚本会提示跳过。

### 2.5 启动项目

**同时启动前后端（推荐）：**

```bash
npm run dev
```

此命令使用 `concurrently` 同时启动：
- 前端 Vite 开发服务器 → `http://localhost:5173`
- 后端 Express API 服务 → `http://localhost:3000`

**分别启动：**

```bash
# 终端 1 - 启动后端
npm run dev:server

# 终端 2 - 启动前端
npm run dev:client
```

### 2.6 访问地址

| 页面 | 地址 | 说明 |
|------|------|------|
| 用户端首页 | http://localhost:5173/ | 公开圈速榜 |
| 管理后台登录 | http://localhost:5173/admin/login | 使用 admin/admin123 |
| 管理后台首页 | http://localhost:5173/admin | 登录后自动跳转 |
| API 健康检查 | http://localhost:3000/api/health | 验证后端是否运行 |

---

## 3. 前后端联调原理

```
浏览器 → Vite Dev Server (5173) → [Proxy /api] → Express (3000) → MongoDB
```

- 前端 `client/vite.config.js` 配置了代理：所有 `/api` 开头的请求自动转发到 `http://localhost:3000`
- 前端 axios 的 `baseURL` 设置为 `/api`
- **无需手动处理 CORS**，Vite 代理会自动处理跨域问题
- 上传的图片通过 `/uploads/` 路径访问，也通过代理转发

---

## 4. 接口测试

### 4.1 健康检查

```bash
curl http://localhost:3000/api/health
```

预期返回：
```json
{"code": 200, "message": "kbRacer API is running"}
```

### 4.2 登录获取 Token

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\": \"admin\", \"password\": \"admin123\"}"
```

预期返回包含 `token` 字段的 JSON。

### 4.3 使用 Token 调用认证接口

```bash
# 将上一步返回的 token 替换到下面
curl http://localhost:3000/api/stats/overview \
  -H "Authorization: Bearer <your-token>"
```

### 4.4 PowerShell 用户

如果使用 PowerShell，请改用以下格式：

```powershell
# 健康检查
Invoke-RestMethod -Uri "http://localhost:3000/api/health"

# 登录
$body = @{ username = "admin"; password = "admin123" } | ConvertTo-Json
$res = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method Post -Body $body -ContentType "application/json"
$token = $res.data.token

# 调用认证接口
Invoke-RestMethod -Uri "http://localhost:3000/api/stats/overview" -Headers @{ Authorization = "Bearer $token" }
```

---

## 5. 常见问题排查

### 前端页面无法调用后端接口（Network Error）

| 检查项 | 解决方案 |
|--------|----------|
| MongoDB 未启动 | 执行 `docker-compose up -d` 或启动本地 MongoDB |
| 后端未运行 | 检查终端是否有 `Server running on port 3000` 输出 |
| .env 文件缺失 | 复制 `server/.env.example` 为 `server/.env` |
| 端口被占用 | 修改 `.env` 中的 PORT 值 |

### 登录失败

| 检查项 | 解决方案 |
|--------|----------|
| 未执行 seed | 执行 `npm run seed` 创建管理员账号 |
| 密码错误 | 默认密码是 `admin123` |
| Token 过期 | 重新登录，默认 7 天有效 |

### 后端启动报错

| 错误信息 | 解决方案 |
|----------|----------|
| `MongoDB 连接失败` | 确认 MongoDB 在 27017 端口运行 |
| `Cannot find module` | 执行 `npm install` 重新安装依赖 |
| `EADDRINUSE` | 端口 3000 被占用，修改 .env 中 PORT |

---

## 6. Windows Server 生产部署（可视化 GUI 操作）

> 本章以 **Windows Server 2019/2022 桌面环境** 为操作目标，所有步骤均通过可视化界面完成。

### 6.1 第一步：安装服务器软件

**① 安装 Node.js（LTS 版本）**

1. 在服务器浏览器中打开：https://nodejs.org/
2. 点击绿色 **LTS** 按钮下载 `.msi` 文件
3. 双击运行安装程序，一路点 **Next**
4. 安装完成后，打开 **命令提示符**（按 `Win + R` 输入 `cmd` 回车）执行：

```cmd
node -v
npm -v
```

能看到版本号即安装成功。

---

**② 安装 MongoDB**

按照 **2.2 节方式 A** 的步骤操作（下载 MSI → 安装为服务）。

安装完成后 MongoDB 自动作为 Windows 服务运行，无需额外配置。

---

**③ 安装 PM2（进程守护工具）**

打开 **命令提示符（以管理员身份运行）**，执行：

```cmd
npm install -g pm2
pm2 -v
```

---

**④ 安装 Nginx（Web 服务器/反向代理）**

1. 打开下载地址：https://nginx.org/en/download.html
2. 在 **Stable version** 下点击 **Windows** 下载链接，下载 `.zip` 文件
3. 将 zip 解压到服务器任意目录，例如：`D:\nginx`
4. 文件夹结构如下：

```
D:\nginx\
├── nginx.exe        ← 双击启动
├── conf\
│   └── nginx.conf   ← 配置文件（需要修改）
└── logs\            ← 日志目录
```

---

### 6.2 第二步：上传项目文件到服务器

**方式一：远程桌面直接复制（推荐，适合项目较小）**

1. 在本地电脑打开 **远程桌面连接**（`mstsc`）
2. 点击 **显示选项 → 本地资源 → 详细信息 → 勾选本地磁盘**
3. 连接服务器后，打开 **此电脑 → 找到本地磁盘 C/D**
4. 直接将 `kbRacer` 项目文件夹复制到服务器目标路径，如 `D:\kbracer-2.0`

**方式二：FTP 工具**

使用 FileZilla、WinSCP 等工具上传项目文件夹。

---

### 6.3 第三步：安装依赖 + 构建前端

在服务器上打开 **命令提示符**，进入项目目录：

```cmd
D:
cd D:\kbracer-2.0

:: 安装所有依赖
npm install

:: 构建前端（生成 client/dist 目录）
npm run build
```

> `npm run build` 完成后，`client\dist\` 目录下为编译好的静态 HTML/CSS/JS 文件。

---

### 6.4 第四步：初始化管理员账号

```cmd
:: 在 D:\kbracer-2.0 目录执行
npm run seed
```

看到 `admin 账号创建成功` 即为成功。

---

### 6.5 第五步：用 PM2 启动后端服务

```cmd
:: 启动后端 API 服务
pm2 start server/app.js --name kbracer-api

:: 查看运行状态
pm2 list
```

看到 `kbracer-api` 状态为 `online` 即为运行中。

**PM2 常用命令：**

| 命令 | 说明 |
|------|------|
| `pm2 list` | 查看所有进程状态 |
| `pm2 logs kbracer-api` | 实时查看日志 |
| `pm2 restart kbracer-api` | 重启服务 |
| `pm2 stop kbracer-api` | 停止服务 |
| `pm2 delete kbracer-api` | 删除进程记录 |

**设置开机自启：**

```cmd
pm2 startup
pm2 save
```

执行后 PM2 会在系统启动时自动恢复所有已保存的进程。

---

### 6.6 第六步：配置 Nginx 反向代理

**① 编辑 Nginx 配置文件**

用记事本或 VSCode 打开 `D:\nginx\conf\nginx.conf`，找到 `server { ... }` 块，**替换为**以下内容：

```nginx
server {
    listen 80;
    server_name your-domain.com;   # 替换为你的域名，无域名则填 localhost

    # 前端静态文件
    location / {
        root D:/kbracer-2.0/client/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API 反向代理到 Node.js 后端
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # 上传文件静态目录（Windows 路径用正斜杠 /）
    location /uploads/ {
        alias D:/kbracer-2.0/server/uploads/;
    }
}
```

> ⚠️ **路径注意**：Nginx Windows 版路径使用**正斜杠 `/`**，不能用反斜杠 `\`。

**② 启动 Nginx**

打开 **命令提示符**，进入 Nginx 目录：

```cmd
D:
cd D:\nginx

:: 测试配置是否正确
nginx.exe -t

:: 启动 Nginx
start nginx
```

看到 `syntax is ok` 和 `test is successful` 表示配置正确。

**③ 重新加载配置（修改配置后）**

```cmd
cd D:\nginx
nginx.exe -s reload
```

**④ 验证 Nginx 运行**

在服务器浏览器中访问 `http://localhost`，若显示项目页面则部署成功。

---

### 6.7 第七步：配置 Windows 防火墙

如果服务器有外网访问需求，需要开放 **80 端口**（HTTP）和 **3000 端口**（API，可选）：

**通过 GUI 操作：**

1. 打开 **服务器管理器 → 工具 → 高级安全 Windows Defender 防火墙**
2. 左侧点击 **入站规则 → 新建规则**
3. 按以下步骤配置：

| 步骤 | 操作 |
|------|------|
| 规则类型 | 选择 **端口** |
| 协议和端口 | 选择 **TCP**，特定端口填 `80` |
| 操作 | 选择 **允许连接** |
| 配置文件 | 全部勾选 |
| 名称 | 输入 `Nginx HTTP (80)` |

4. 点击 **完成**，重复上述步骤开放 **3000** 端口（如需要）

**通过命令行操作（更快）：**

```cmd
:: 以管理员身份运行命令提示符
netsh advfirewall firewall add rule name="Nginx HTTP (80)" dir=in action=allow protocol=TCP localport=80
netsh advfirewall firewall add rule name="Node API (3000)" dir=in action=allow protocol=TCP localport=3000
```

---

### 6.8 第八步：设置 Nginx 开机自启

**方式一：启动脚本（简单）**

1. 按 `Win + R`，输入 `shell:startup`，回车打开启动文件夹
2. 新建一个 `start-nginx.bat` 文件，内容为：

```bat
@echo off
cd /d D:\nginx
start "" nginx.exe
```

3. 保存，下次开机 Nginx 会自动启动

**方式二：使用 NSSM 注册为 Windows 服务（推荐，更可靠）**

1. 下载 NSSM：https://nssm.cc/download
2. 解压后找到 `nssm.exe`
3. 以**管理员身份**打开命令提示符，执行：

```cmd
nssm install Nginx D:\nginx\nginx.exe
nssm set Nginx AppDirectory D:\nginx
nssm start Nginx
```

此后 Nginx 作为 Windows 服务运行，开机自启、崩溃自动重启，可在 `services.msc` 中管理。

---

### 6.9 完整部署流程摘要

```cmd
:: ① 在服务器上安装软件
:: Node.js: https://nodejs.org  → 下载 MSI 安装
:: MongoDB: https://mongodb.com → 下载 MSI 安装（勾选 Install as Service）

:: ② 上传项目到 D:\kbracer-2.0

:: ③ 安装依赖 + 构建
D:
cd D:\kbracer-2.0
npm install
npm run build

:: ④ 初始化管理员账号
npm run seed

:: ⑤ PM2 启动后端
npm install -g pm2
pm2 start server/app.js --name kbracer-api
pm2 startup
pm2 save

:: ⑥ 配置 Nginx（编辑 conf\nginx.conf，见 6.6）
:: 然后启动 Nginx
cd D:\nginx
start nginx

:: ⑦ 配置防火墙（开放 80 端口）
netsh advfirewall firewall add rule name="Nginx HTTP (80)" dir=in action=allow protocol=TCP localport=80

:: ⑧ 浏览器访问 http://服务器IP 验证
```

---

### 6.10 部署后常见问题

| 问题 | 排查方向 |
|------|----------|
| 访问服务器 IP 无响应 | 检查 Nginx 是否运行（任务管理器找 `nginx.exe`）；检查防火墙 80 端口 |
| 页面 502 Bad Gateway | 检查 PM2 后端是否在运行（`pm2 list`）；检查端口 3000 是否被占用 |
| 页面 404 | 检查 `nginx.conf` 中 `root` 路径是否指向正确的 `client/dist` 目录 |
| 登录失败 / Token 过期 | 重新执行 `npm run seed`；检查 `server/.env` 中 JWT_SECRET |
| 上传的图片无法访问 | 检查 `nginx.conf` 中 `/uploads/` 路径是否指向 `server/uploads/` |

---

## 7. Linux 服务器部署（可选参考）

> 如果你使用 Linux 服务器部署，可参考以下命令。

```bash
# 1. 克隆项目到服务器
git clone <repo-url> /var/www/kbracer-2.0
cd /var/www/kbracer-2.0

# 2. 安装 Node.js（使用 nvm 或 apt）
# 3. 安装 MongoDB（参考官方文档）

# 4. 安装依赖 + 构建
npm install
npm run build

# 5. 初始化账号
npm run seed

# 6. PM2 启动后端
npm install -g pm2
pm2 start server/app.js --name kbracer-api
pm2 startup
pm2 save

# 7. Nginx 配置（复制项目中的 nginx.conf 并修改路径）
sudo cp nginx.conf /etc/nginx/sites-available/kbracer
sudo ln -s /etc/nginx/sites-available/kbracer /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 8. 项目结构速览

```
kbRacer/
├── client/                  # 前端 (Vue 3 + Vite + Element Plus)
│   ├── src/
│   │   ├── api/             # API 接口封装
│   │   ├── components/      # 公共组件
│   │   ├── layouts/         # 布局组件
│   │   ├── router/          # 路由配置
│   │   ├── stores/          # Pinia 状态管理
│   │   ├── utils/           # 工具函数
│   │   └── views/           # 页面视图
│   │       ├── admin/       # 管理后台页面
│   │       └── public/      # 用户端页面
│   └── vite.config.js       # Vite 配置（含代理）
├── server/                  # 后端 (Express + MongoDB)
│   ├── src/
│   │   ├── config/          # 配置文件
│   │   ├── controllers/     # 控制器（业务逻辑）
│   │   ├── middleware/      # 中间件（认证、日志、错误处理）
│   │   ├── models/          # Mongoose 数据模型
│   │   ├── routes/          # 路由定义
│   │   ├── scripts/         # 脚本（seed）
│   │   └── utils/           # 工具函数
│   ├── .env.example         # 环境变量模板
│   └── app.js               # 入口文件
├── docker-compose.yml       # Docker MongoDB 配置
├── nginx.conf               # 生产 Nginx 配置
└── package.json             # Monorepo 根配置
```
