# 萝卜子汉化组管理系统

漫画汉化组的项目管理系统：漫画目录、项目协作、入组申请、稿件审核、实时聊天、邀请码、通知、轮播图管理。

## 技术栈

| 端 | 技术 |
|---|---|
| 前端 | React 18 + TypeScript + Vite 4 + MUI + Axios + Socket.IO-client |
| 后端 | NestJS 10 + Prisma 5 (MySQL) + Passport/JWT + Socket.IO + Nodemailer |
| 数据库 | MySQL 8 |

## 目录结构

```
manga-hanbai-group/
├── backend/              # NestJS 后端（端口 3001）
│   ├── prisma/           # schema + 迁移 + 种子脚本
│   ├── scripts/          # 备份脚本
│   └── src/              # 模块源码
├── frontend/             # React 前端（开发端口 3000）
│   └── src/
└── docker-compose.yml    # 一键部署
```

## 本地开发

### 1. 准备数据库

确保本地 MySQL 运行，然后：

```bash
cd backend
cp .env.example .env        # 按需修改 .env（数据库、JWT、SMTP）
npx prisma migrate dev      # 创建表结构（已提供初始迁移）
npm run seed                # 创建初始管理员
```

初始管理员：`admin` / `Admin@12345`（**上线后请立即修改**，或用 `SEED_ADMIN_PASSWORD` 覆盖）。

### 2. 启动后端

```bash
cd backend
npm install
npm run start:dev           # http://localhost:3001
```

### 3. 启动前端

```bash
cd frontend
npm install
npm run dev                 # http://localhost:3000
```

## 邮箱验证码配置

1. 登录 QQ 邮箱 → 设置 → 账号 → 开启 SMTP 服务，获取 16 位**授权码**
2. 在 `backend/.env` 填入：
   ```
   MAIL_HOST=smtp.qq.com
   MAIL_PORT=465
   MAIL_USER=你的QQ邮箱
   MAIL_PASS=SMTP授权码
   MAIL_FROM=你的QQ邮箱
   ```
3. 注册流程：表单 → 邮箱收到 6 位验证码 → 验证 → 登录
4. **SMTP 未配置时**：验证码输出到后端日志，不影响注册（开发模式）

## 数据库迁移

```bash
cd backend
npx prisma migrate dev        # 开发环境创建/应用迁移
npx prisma migrate deploy     # 生产环境应用迁移
```

## Docker 部署

```bash
# 项目根目录
cp .env.example .env                   # 按需修改为生产配置
docker compose up -d --build
```

> ⚠️ **安全强制项**：`docker compose` 从项目**根目录**读取 `.env`。其中 `JWT_SECRET` 与 `MYSQL_ROOT_PASSWORD` 为必填项——未设置时 compose 会**拒绝启动**（fail-closed），杜绝弱默认密钥。生成密钥：`openssl rand -hex 32`。根目录 `.env` 已被 `.gitignore` 忽略；`backend/.env` 仅用于非 Docker 的本地开发。

- 前端: http://localhost
- 后端: http://localhost:3001
- Swagger 文档: http://localhost:3001/api-docs

## 数据备份

```bash
cd backend
DB_USER=root DB_PASS=xxx ./scripts/backup.sh            # 备份
./scripts/backup.sh --restore backups/xxx.sql           # 恢复
```

crontab 定时备份（每天凌晨 3 点）：
```
0 3 * * * /path/to/backend/scripts/backup.sh >> /var/log/manga-backup.log 2>&1
```

## API 调用规范（重要）

### CSRF 防护
所有**写操作**（POST/PUT/PATCH/DELETE）必须携带 CSRF 头：

```
1. GET /auth/csrf-token          # 获取 csrf_token（httpOnly cookie + 响应体 token）
2. 后续写请求带上请求头: X-CSRF-Token: <上一步返回的 csrfToken>
```

前端 axios 已自动处理（`src/api/index.ts`），curl 等第三方调用需手动实现。

### RBAC 角色权限

| 角色 | 权限 |
|---|---|
| `admin` | 全部：用户管理、邀请码生成、轮播图、漫画/项目增删改、申请/稿件审核 |
| `manager` | 项目/漫画增删改、申请/稿件审核 |
| `member` | 浏览、提交申请、提交稿件、参与聊天 |

### 认证方式
登录后通过 **httpOnly cookie**（`access_token` 15 分钟 + `refresh_token` 7 天）保持会话，前端自动刷新。

## 常见问题

- **MySQL 连不上**：确认 `DATABASE_URL` 正确且 MySQL 已启动。
- **邮件发不出去**：确认授权码正确；未配置时验证码会打印到后端日志。
- **接口 403**：检查是否缺少 `X-CSRF-Token` 头（先调 `/auth/csrf-token`）。
- **登录提示邮箱未验证**：`REQUIRE_EMAIL_VERIFICATION=true` 时需先完成邮箱验证。
- **注册提示邀请码无效**：管理员在后台「邀请码管理」生成后再注册；或关闭 `REQUIRE_INVITE_CODE`。
