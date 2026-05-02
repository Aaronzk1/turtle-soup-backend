/**
 * 题目路由
 */
import { Router } from 'express'
import { db } from '../services/supabase'
import { authMiddleware, AuthRequest, optionalAuth } from '../middleware/auth'
import { success, fail, serverError } from '../utils/response'

const router = Router()

// 获取题目列表
router.get('/', async (req, res) => {
  try {
    const { category, difficulty, page, limit } = req.query
    const result = await db.puzzles.list({
      category: category as string,
      difficulty: Number(difficulty) || undefined,
      page: Number(page) || 1,
      limit: Number(limit) || 20,
    })
    return success(res, result)
  } catch (error) {
    return serverError(res, error)
  }
})

// 获取每日挑战
router.get('/daily', async (req, res) => {
  try {
    const puzzle = await db.puzzles.getDaily()
    return success(res, puzzle)
  } catch (error) {
    return serverError(res, error)
  }
})

// 获取收藏列表
router.get('/favorites', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const puzzles = await db.puzzles.getFavorites(req.userId!)
    return success(res, puzzles)
  } catch (error) {
    return serverError(res, error)
  }
})

// 获取题目详情
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)
    if (isNaN(id)) return fail(res, '无效的题目 ID')
    
    const puzzle = await db.puzzles.findById(id)
    return success(res, puzzle)
  } catch (error) {
    return serverError(res, error)
  }
})

// 收藏/取消收藏
router.post('/:id/favorite', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const puzzleId = Number(req.params.id)
    const isFavorited = await db.puzzles.toggleFavorite(req.userId!, puzzleId)
    return success(res, { isFavorited })
  } catch (error) {
    return serverError(res, error)
  }
})

export default router
