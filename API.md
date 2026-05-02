# 🐢 海龟汤 API 接口文档

**Base URL:** `https://你的后端地址/api`

**认证方式:** Bearer Token（Header: `Authorization: Bearer <token>`）

---

## 一、认证接口

### 1. 微信登录
```
POST /api/auth/login
```
**请求体：**
```json
{
  "code": "wx.login() 返回的 code"
}
```
**响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "uuid",
      "nickname": "侦探新手",
      "avatar": "",
      "level": 1,
      "coins": 500,
      "diamonds": 10
    },
    "isNewUser": true
  }
}
```

### 2. 获取当前用户
```
GET /api/auth/me
```
**需要认证：** ✅
**响应：**
```json
{
  "code": 0,
  "data": {
    "id": "uuid",
    "nickname": "侦探新手",
    "avatar": "",
    "level": 1,
    "coins": 500,
    "diamonds": 10
  }
}
```

---

## 二、用户接口

### 3. 获取用户资料
```
GET /api/user/profile
```
**需要认证：** ✅

### 4. 更新用户资料
```
PUT /api/user/profile
```
**需要认证：** ✅
**请求体：**
```json
{
  "nickname": "新昵称",
  "avatar": "头像URL"
}
```

### 5. 获取用户统计
```
GET /api/user/stats
```
**需要认证：** ✅
**响应：**
```json
{
  "code": 0,
  "data": {
    "totalGames": 32,
    "totalWins": 18,
    "winStreak": 3,
    "bestStreak": 7
  }
}
```

### 6. 每日签到
```
POST /api/user/checkin
```
**需要认证：** ✅
**响应：**
```json
{
  "code": 0,
  "data": {
    "streak": 5,
    "coinsReward": 100
  }
}
```

### 7. 签到记录
```
GET /api/user/checkin/records
```
**需要认证：** ✅

### 8. 搜索用户
```
GET /api/user/search?keyword=侦探
```
**需要认证：** ✅

---

## 三、房间接口

### 9. 获取房间列表
```
GET /api/rooms?status=waiting&page=1&limit=20
```
**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | string | 否 | waiting/playing/finished |
| page | number | 否 | 页码，默认1 |
| limit | number | 否 | 每页数量，默认20 |

**响应：**
```json
{
  "code": 0,
  "data": {
    "data": [
      {
        "id": "uuid",
        "name": "推理新手房",
        "max_players": 6,
        "status": "waiting",
        "host": { "id": "uuid", "nickname": "房主", "avatar": "" }
      }
    ],
    "total": 50
  }
}
```

### 10. 获取房间详情
```
GET /api/rooms/:id
```
**响应：**
```json
{
  "code": 0,
  "data": {
    "id": "uuid",
    "name": "推理新手房",
    "status": "waiting",
    "max_players": 6,
    "host": { "id": "uuid", "nickname": "房主" },
    "players": [
      {
        "id": "uuid",
        "user": { "id": "uuid", "nickname": "玩家1", "level": 5 },
        "is_host": true,
        "is_ready": true
      }
    ]
  }
}
```

### 11. 创建房间
```
POST /api/rooms
```
**需要认证：** ✅
**请求体：**
```json
{
  "name": "我的房间",
  "maxPlayers": 6,
  "puzzleId": 1,
  "isPrivate": false,
  "password": ""
}
```

### 12. 加入房间
```
POST /api/rooms/:id/join
```
**需要认证：** ✅
**请求体：**
```json
{
  "password": ""
}
```

### 13. 离开房间
```
POST /api/rooms/:id/leave
```
**需要认证：** ✅

### 14. 开始游戏（房主）
```
POST /api/rooms/:id/start
```
**需要认证：** ✅

### 15. 踢人（房主）
```
POST /api/rooms/:id/kick
```
**需要认证：** ✅
**请求体：**
```json
{
  "userId": "要踢的用户ID"
}
```

---

## 四、游戏接口

### 16. 提问
```
POST /api/games/:puzzleId/ask
```
**需要认证：** ✅
**请求体：**
```json
{
  "question": "这个人是男的吗？"
}
```
**响应：**
```json
{
  "code": 0,
  "data": {
    "answer": "是",
    "isRelevant": true
  }
}
```

### 17. 猜答案
```
POST /api/games/:puzzleId/guess
```
**需要认证：** ✅
**请求体：**
```json
{
  "answer": "她是个侏儒，够不到30楼的按钮"
}
```
**响应：**
```json
{
  "code": 0,
  "data": {
    "isCorrect": true,
    "correctAnswer": "她是个侏儒（身材矮小），够不到30楼的按钮..."
  }
}
```

### 18. 使用提示
```
POST /api/games/:puzzleId/hint
```
**需要认证：** ✅
**响应：**
```json
{
  "code": 0,
  "data": {
    "hints": ["她的身高有问题", "她能够到10楼的按钮", "有人的时候不需要自己按"]
  }
}
```

---

## 五、题目接口

### 19. 获取题目列表
```
GET /api/puzzles?category=逻辑推理&difficulty=3&page=1&limit=20
```

### 20. 获取每日挑战
```
GET /api/puzzles/daily
```

### 21. 题目详情
```
GET /api/puzzles/:id
```
**响应：**
```json
{
  "code": 0,
  "data": {
    "id": 1,
    "title": "午夜电梯",
    "soup": "一个女人住在30楼...",
    "answer": "她是个侏儒...",
    "hints": ["她的身高有问题", "..."],
    "difficulty": 3,
    "category": "逻辑推理",
    "likes": 256,
    "plays": 1024
  }
}
```

### 22. 收藏/取消收藏
```
POST /api/puzzles/:id/favorite
```
**需要认证：** ✅

### 23. 获取收藏列表
```
GET /api/puzzles/favorites
```
**需要认证：** ✅

---

## 六、排行榜接口

### 24. 获取排行榜
```
GET /api/leaderboard/level?limit=50
```
**参数 type 可选值：** `level` | `coins` | `wins` | `streak`

**响应：**
```json
{
  "code": 0,
  "data": [
    { "id": "uuid", "nickname": "推理大师", "avatar": "", "value": 50 },
    { "id": "uuid", "nickname": "侦探达人", "avatar": "", "value": 45 }
  ]
}
```

### 25. 我的排名
```
GET /api/leaderboard/level/me
```
**需要认证：** ✅

---

## 七、好友接口

### 26. 好友列表
```
GET /api/users/:userId/friends
```
**需要认证：** ✅

### 27. 添加好友
```
POST /api/users/:userId/friends
```
**需要认证：** ✅
**请求体：**
```json
{
  "friendId": "对方用户ID"
}
```

### 28. 删除好友
```
DELETE /api/users/:userId/friends/:friendId
```
**需要认证：** ✅

---

## 八、商城接口

### 29. 商品列表
```
GET /api/shop/products?category=avatar_frame
```
**category 可选值：** `avatar_frame` | `bubble` | `title` | `effect`

**响应：**
```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "name": "金色边框",
      "category": "avatar_frame",
      "price": 500,
      "currency_type": "coins",
      "icon": "图标URL"
    }
  ]
}
```

### 30. 购买商品
```
POST /api/shop/purchase
```
**需要认证：** ✅
**请求体：**
```json
{
  "productId": 1
}
```
**响应：**
```json
{
  "code": 0,
  "data": {
    "item": { "id": "uuid", "item_id": 1 },
    "remaining": 780
  }
}
```

### 31. 我的物品
```
GET /api/shop/my-items
```
**需要认证：** ✅

---

## 九、Supabase 代理接口

### 32. 通用查询
```
POST /api/supabase/query
```
**需要认证：** ✅
**请求体：**
```json
{
  "table": "puzzles",
  "action": "select",
  "filters": { "category": "逻辑推理" },
  "options": {
    "select": "id, title, difficulty",
    "order": { "column": "id", "ascending": false },
    "range": { "from": 0, "to": 19 }
  }
}
```

### 33. RPC 调用
```
POST /api/supabase/rpc
```
**需要认证：** ✅
**请求体：**
```json
{
  "functionName": "add_user_exp",
  "params": { "uid": "用户UUID", "exp_amount": 50 }
}
```

### 34. 文件上传
```
POST /api/supabase/upload
```
**需要认证：** ✅
**请求体：**
```json
{
  "bucket": "avatars",
  "path": "user-uuid/avatar.jpg",
  "file": "base64编码的文件内容"
}
```

---

## 错误响应格式

```json
{
  "code": -1,
  "message": "错误信息",
  "data": null
}
```

| HTTP 状态码 | 含义 |
|------------|------|
| 200 | 成功 |
| 400 | 请求参数错误 |
| 401 | 未登录 / Token 过期 |
| 403 | 无权限 |
| 500 | 服务器内部错误 |

---

## 前端调用示例

```typescript
// 登录
const login = async (code: string) => {
  const res = await request({ url: '/auth/login', method: 'POST', data: { code } })
  return res.data  // { token, user }
}

// 获取题目列表
const getPuzzles = async (page = 1) => {
  const res = await request({ url: `/puzzles?page=${page}` })
  return res.data
}

// 提问
const askQuestion = async (puzzleId: number, question: string) => {
  const res = await request({
    url: `/games/${puzzleId}/ask`,
    method: 'POST',
    data: { question }
  })
  return res.data  // { answer, isRelevant }
}
```
