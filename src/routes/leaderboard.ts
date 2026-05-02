/**
 * 排行榜路由
 */
import { Router } from 'express'
import { db } from '../services/supabase'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { success, serverError } from '../utils/response'

const router = Router()

// 获取排行榜
router.get('/:type', async (req, res) => {
  try {
    const { type } = req.params
    const { limit } = req.query
    
    if (!['level', 'coins', 'wins', 'streak'].includes(type)) {
      return res.status(400).json({ code: -1, message: '无效的排行榜类型' })
    }

    const data = await db.leaderboard.get(type as any, Number(limit) || 50)
    return success(res, data)
  } catch (error) {
    return serverError(res, error)
  }
})

// 获取我的排名
router.get('/:type/me', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { type } = req.params
    const rank = await db.leaderboard.getMyRank(req.userId!, type as any)
    return success(res, rank)
  } catch (error) {
    return serverError(res, error)
  }
})

export default router
