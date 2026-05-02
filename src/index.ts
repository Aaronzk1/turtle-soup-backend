import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

// 加载环境变量
dotenv.config()

import authRoutes from './routes/auth'
import userRoutes from './routes/user'
import roomRoutes from './routes/room'
import gameRoutes from './routes/game'
import puzzleRoutes from './routes/puzzle'
import leaderboardRoutes from './routes/leaderboard'
import friendRoutes from './routes/friend'
import shopRoutes from './routes/shop'
import supabaseRoutes from './routes/supabase'

const app = express()
const PORT = process.env.PORT || 3000

// 中间件
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json())

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 路由
app.use('/api/auth', authRoutes)
app.use('/api/user', userRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/games', gameRoutes)
app.use('/api/puzzles', puzzleRoutes)
app.use('/api/leaderboard', leaderboardRoutes)
app.use('/api/users', friendRoutes)  // /api/users/:userId/friends
app.use('/api/shop', shopRoutes)
app.use('/api/supabase', supabaseRoutes)

// 全局错误处理
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err)
  res.status(500).json({
    code: -1,
    message: process.env.NODE_ENV === 'production' ? '服务器内部错误' : err.message,
  })
})

app.listen(PORT, () => {
  console.log(`🐢 海龟汤后端服务运行在 http://localhost:${PORT}`)
  console.log(`📝 环境: ${process.env.NODE_ENV || 'development'}`)
})

export default app
