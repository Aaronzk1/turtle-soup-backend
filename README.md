# 🐢 海龟汤后端服务

## 项目结构

```
turtle-soup-backend/
├── src/
│   ├── index.ts              # 入口文件
│   ├── routes/               # 路由
│   │   ├── auth.ts           # 登录认证
│   │   ├── user.ts           # 用户管理
│   │   ├── room.ts           # 房间管理
│   │   ├── game.ts           # 游戏逻辑
│   │   ├── puzzle.ts         # 题目管理
│   │   ├── leaderboard.ts    # 排行榜
│   │   ├── friend.ts         # 好友系统
│   │   ├── shop.ts           # 商城
│   │   └── supabase.ts       # Supabase 代理
│   ├── middleware/
│   │   └── auth.ts           # JWT 认证中间件
│   ├── services/
│   │   ├── supabase.ts       # Supabase 数据库操作
│   │   └── wechat.ts         # 微信开放平台接口
│   └── utils/
│       └── response.ts       # 统一响应格式
├── supabase/
│   └── schema.sql            # 数据库 Schema
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── .env.example
```

## 快速开始

### 方式一：本地开发

```bash
# 1. 安装依赖
npm install

# 2. 复制环境变量
cp .env.example .env
# 编辑 .env 填入真实配置

# 3. 启动开发服务器
npm run dev
```

### 方式二：Docker 部署

```bash
# 1. 复制环境变量
cp .env.example .env

# 2. 构建并启动
docker-compose up -d

# 3. 查看日志
docker-compose logs -f
```

### 方式三：云服务器部署

```bash
# 1. 安装依赖
npm install

# 2. 构建
npm run build

# 3. 启动（推荐用 pm2）
npm install -g pm2
pm2 start dist/index.js --name turtle-soup-api
pm2 save
pm2 startup
```

## 环境变量配置

| 变量 | 说明 | 示例 |
|------|------|------|
| PORT | 服务端口 | 3000 |
| SUPABASE_URL | Supabase 项目 URL | https://xxx.supabase.co |
| SUPABASE_ANON_KEY | Supabase 匿名 Key | eyJhbGciOi... |
| SUPABASE_SERVICE_ROLE_KEY | Supabase 服务端 Key | eyJhbGciOi... |
| WECHAT_APPID | 微信小程序 AppID | wx1234567890 |
| WECHAT_SECRET | 微信小程序 AppSecret | 1234567890abcdef |
| JWT_SECRET | JWT 签名密钥 | 随机字符串，至少32位 |
| FRONTEND_URL | 前端地址（CORS） | https://your-domain.com |

## API 接口文档

### 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 微信登录 |
| GET | /api/auth/me | 获取当前用户 |

### 用户
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/user/profile | 获取用户资料 |
| PUT | /api/user/profile | 更新用户资料 |
| GET | /api/user/stats | 获取用户统计 |
| POST | /api/user/checkin | 每日签到 |
| GET | /api/user/search | 搜索用户 |

### 房间
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/rooms | 获取房间列表 |
| GET | /api/rooms/:id | 获取房间详情 |
| POST | /api/rooms | 创建房间 |
| POST | /api/rooms/:id/join | 加入房间 |
| POST | /api/rooms/:id/leave | 离开房间 |
| POST | /api/rooms/:id/start | 开始游戏 |
| POST | /api/rooms/:id/kick | 踢人 |

### 游戏
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/games/:puzzleId/ask | 提问 |
| POST | /api/games/:puzzleId/guess | 猜答案 |
| POST | /api/games/:puzzleId/hint | 使用提示 |

### 题目
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/puzzles | 获取题目列表 |
| GET | /api/puzzles/daily | 每日挑战 |
| GET | /api/puzzles/:id | 题目详情 |
| POST | /api/puzzles/:id/favorite | 收藏/取消 |

### 排行榜
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/leaderboard/:type | 获取排行榜 |
| GET | /api/leaderboard/:type/me | 我的排名 |

### 好友
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/users/:userId/friends | 好友列表 |
| POST | /api/users/:userId/friends | 添加好友 |
| DELETE | /api/users/:userId/friends/:friendId | 删除好友 |

### 商城
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/shop/products | 商品列表 |
| POST | /api/shop/purchase | 购买商品 |
| GET | /api/shop/my-items | 我的物品 |

## 部署步骤

### 第一步：创建 Supabase 项目

1. 访问 https://supabase.com 注册/登录
2. 点击 "New Project" 创建项目
3. 记录项目 URL 和 Key（在 Settings → API）
4. 进入 SQL Editor，执行 `supabase/schema.sql` 创建表

### 第二步：配置微信小程序

1. 访问 https://mp.weixin.qq.com 登录
2. 开发 → 开发管理 → 开发设置
3. 记录 AppID 和 AppSecret
4. 服务器域名 → request 合法域名添加后端地址

### 第三步：部署后端

#### 方案 A：Railway（推荐，免费额度）

1. 访问 https://railway.app 注册 GitHub 账号
2. New Project → Deploy from GitHub repo
3. 选择 turtle-soup-backend 仓库
4. 添加环境变量（在 Variables 标签页）
5. 自动部署，获得域名

#### 方案 B：Vercel（免费）

1. 访问 https://vercel.com 注册
2. 导入 GitHub 仓库
3. 框架选 Other，Build Command 填 `npm run build`，Output 填 `dist`
4. 添加环境变量
5. 部署

#### 方案 C：自有服务器

```bash
# SSH 登录服务器
ssh user@your-server

# 安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 克隆代码
git clone your-repo-url
cd turtle-soup-backend

# 配置环境变量
cp .env.example .env
nano .env

# 安装依赖并构建
npm install
npm run build

# 用 pm2 守护进程
npm install -g pm2
pm2 start dist/index.js --name turtle-soup-api
pm2 save
pm2 startup
```

### 第四步：更新小程序配置

修改 `turtle-soup-miniprogram/src/services/api.ts`：

```typescript
const BASE_URL = 'https://your-deployed-backend-url'  // 替换为实际地址
```

### 第五步：测试

1. 微信开发者工具导入 `dist/` 目录
2. 编译运行
3. 点击登录 → 检查后端日志
4. 测试各功能

## 常见问题

### Q: 微信登录失败？
A: 检查 AppID 和 AppSecret 是否正确，确认服务器域名已添加到白名单。

### Q: 跨域报错？
A: 检查 `.env` 中 FRONTEND_URL 是否正确配置。

### Q: 数据库连接失败？
A: 检查 Supabase URL 和 Key 是否正确，确认已执行 schema.sql。

### Q: 如何更新题目？
A: 直接在 Supabase 控制台的 Table Editor 中操作 puzzles 表。
