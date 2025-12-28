# Web 版本部署指南

本文档介绍如何将需求缓冲池管理系统部署为 Web 应用，通过域名访问。

## 📋 前置要求

- Node.js 14+ 
- 云服务器（阿里云、腾讯云、AWS 等）
- 域名（可选，也可以直接使用 IP 访问）
- 基本的 Linux 命令行操作知识

## 🚀 快速开始

### 1. 安装后端依赖

```bash
cd backend
npm install
```

### 2. 启动 Web 服务器

```bash
cd backend
npm run server
```

服务器将在 `http://localhost:3000` 启动。

### 3. 测试 API

使用浏览器或 curl 测试：

```bash
# 获取所有需求
curl http://localhost:3000/api/requirements

# 添加新需求
curl -X POST http://localhost:3000/api/requirements \
  -H "Content-Type: application/json" \
  -d '{
    "title": "测试需求",
    "description": "这是一个测试需求",
    "category": "功能",
    "priority": "中"
  }'

# 分析需求
curl http://localhost:3000/api/requirements/0001/analyze
```

## 🌐 部署到云服务器

### 步骤 1: 准备服务器

1. **购买云服务器**
   - 推荐配置：1核2G，Ubuntu 20.04+
   - 开放端口：80, 443, 3000

2. **连接到服务器**
```bash
ssh root@your-server-ip
```

3. **安装 Node.js**
```bash
# 使用 nvm 安装（推荐）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18
```

### 步骤 2: 部署应用

1. **上传代码到服务器**
```bash
# 方式1: 使用 Git
git clone your-repo-url
cd requirements-pool

# 方式2: 使用 scp
scp -r ./requirements-pool root@your-server-ip:/opt/
```

2. **安装依赖**
```bash
cd /opt/requirements-pool
npm install
npm install express cors  # 如果还没安装
```

3. **使用 PM2 管理进程**
```bash
# 安装 PM2
npm install -g pm2

# 启动应用
cd backend
pm2 start server.js --name requirements-pool

# 设置开机自启
pm2 startup
pm2 save

# 查看状态
pm2 status
pm2 logs requirements-pool
```

### 步骤 3: 配置 Nginx 反向代理

1. **安装 Nginx**
```bash
sudo apt update
sudo apt install nginx -y
```

2. **配置 Nginx**
```bash
sudo nano /etc/nginx/sites-available/requirements-pool
```

添加以下配置：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名或 IP

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

3. **启用配置**
```bash
sudo ln -s /etc/nginx/sites-available/requirements-pool /etc/nginx/sites-enabled/
sudo nginx -t  # 测试配置
sudo systemctl restart nginx
```

### 步骤 4: 配置域名和 SSL（可选）

1. **域名解析**
   - 在域名服务商添加 A 记录，指向服务器 IP

2. **安装 SSL 证书（Let's Encrypt）**
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

3. **自动续期**
```bash
sudo certbot renew --dry-run
```

## 🔧 环境变量配置

创建 `backend/.env` 文件（可选）：

```bash
PORT=3000
NODE_ENV=production
STORAGE_TYPE=file
```

使用 `dotenv` 加载：

```bash
cd backend
npm install dotenv
```

在 `backend/server.js` 开头添加：
```javascript
require('dotenv').config();
```

## 📊 监控和维护

### 查看日志
```bash
# PM2 日志
pm2 logs requirements-pool

# Nginx 日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### 重启服务
```bash
pm2 restart requirements-pool
sudo systemctl restart nginx
```

### 更新代码
```bash
cd /opt/requirements-pool
git pull
npm install
pm2 restart requirements-pool
```

## 🎨 前端集成示例

### React 示例

```javascript
// 获取所有需求
const fetchRequirements = async () => {
  const response = await fetch('http://your-domain.com/api/requirements');
  const data = await response.json();
  return data.data;
};

// 添加需求
const addRequirement = async (requirement) => {
  const response = await fetch('http://your-domain.com/api/requirements', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requirement),
  });
  return response.json();
};

// 分析需求
const analyzeRequirement = async (id) => {
  const response = await fetch(`http://your-domain.com/api/requirements/${id}/analyze`);
  return response.json();
};
```

### Vue 示例

```javascript
// 使用 axios
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://your-domain.com/api',
});

export default {
  getRequirements() {
    return api.get('/requirements');
  },
  addRequirement(data) {
    return api.post('/requirements', data);
  },
  analyzeRequirement(id) {
    return api.get(`/requirements/${id}/analyze`);
  },
};
```

## 🔒 安全建议

1. **使用 HTTPS**: 配置 SSL 证书
2. **API 认证**: 添加 JWT 或 API Key 认证
3. **限流**: 使用 `express-rate-limit` 防止滥用
4. **CORS**: 在生产环境限制允许的域名
5. **防火墙**: 只开放必要端口

### 添加认证示例

```bash
npm install jsonwebtoken express-rate-limit
```

```javascript
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');

// 限流
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 100 // 限制100次请求
});

app.use('/api/', limiter);

// JWT 认证中间件
const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: '需要认证' });
  }
  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: '认证失败' });
    req.user = user;
    next();
  });
};

// 保护路由
app.post('/api/requirements', authenticateToken, async (req, res) => {
  // ...
});
```

## 🐳 Docker 部署（可选）

创建 `Dockerfile`:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY backend/package*.json ./backend/
RUN cd backend && npm install
COPY backend/ ./backend/
WORKDIR /app/backend
EXPOSE 3000
CMD ["node", "server.js"]
```

构建和运行：

```bash
docker build -t requirements-pool .
docker run -d -p 3000:3000 --name requirements-pool requirements-pool
```

## 📝 常见问题

### Q: 端口被占用怎么办？
A: 修改 `backend/server.js` 中的 `PORT` 变量，或使用环境变量。

### Q: 如何备份数据？
A: 定期备份 `backend/src/requirements/requirements.json` 文件。

### Q: 如何迁移到新服务器？
A: 复制整个项目目录和 `backend/src/requirements/requirements.json` 文件即可。

### Q: 支持多用户吗？
A: 当前版本是单用户，可以添加用户认证和权限管理功能。

## 📚 相关资源

- [Express.js 文档](https://expressjs.com/)
- [PM2 文档](https://pm2.keymetrics.io/)
- [Nginx 文档](https://nginx.org/en/docs/)
- [Let's Encrypt 文档](https://letsencrypt.org/docs/)

