/**
 * 用户路由
 */
import { Router } from 'express'
import { db } from '../services/supabase'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { success, fail, serverError } from '../utils/response'

const router = Router()

// 获取用户资料
router.get('/profile', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = await db.users.findById(req.userId!)
    return success(res, {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      level: user.level,
      exp: user.exp,
      coins: user.coins,
      diamonds: user.diamonds,
    })
  } catch (error) {
    return serverError(res, error)
  }
})

// 更新用户资料
router.put('/profile', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { nickname, avatar } = req.body
    const updates: Record<string, any> = {}
    if (nickname) updates.nickname = nickname
    if (avatar) updates.avatar = avatar

    const user = await db.users.update(req.userId!, updates)
    return success(res, {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
    })
  } catch (error) {
    return serverError(res, error)
  }
})

// 获取用户统计
router.get('/stats', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const stats = await db.users.getStats(req.userId!)
    return success(res, stats)
  } catch (error) {
    return serverError(res, error)
  }
})

// 每日签到
router.post('/checkin', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const result = await db.checkin.record(req.userId!)
    return success(res, result)
  } catch (error: any) {
    return fail(res, error.message)
  }
})

// 签到记录
router.get('/checkin/records', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const records = await db.checkin.getRecords(req.userId!)
    return success(res, records)
  } catch (error) {
    return serverError(res, error)
  }
})

// 搜索用户
router.get('/search', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { keyword } = req.query
    if (!keyword) return fail(res, 'keyword 不能为空')
    const users = await db.users.search(keyword as string)
    return success(res, users)
  } catch (error) {
    return serverError(res, error)
  }
})

export default router
