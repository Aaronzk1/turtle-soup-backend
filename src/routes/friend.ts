/**
 * 好友路由
 * /api/users/:userId/friends
 */
import { Router } from 'express'
import { db } from '../services/supabase'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { success, fail, serverError } from '../utils/response'

const router = Router()

// 获取好友列表
router.get('/:userId/friends', authMiddleware, async (req: AuthRequest, res) => {
  try {
    // 只能查看自己的好友列表
    if (req.userId !== req.params.userId) {
      return fail(res, '无权查看', -1, 403)
    }
    const friends = await db.friends.list(req.userId!)
    return success(res, friends)
  } catch (error) {
    return serverError(res, error)
  }
})

// 添加好友
router.post('/:userId/friends', authMiddleware, async (req: AuthRequest, res) => {
  try {
    if (req.userId !== req.params.userId) {
      return fail(res, '无权操作', -1, 403)
    }
    const { friendId } = req.body
    if (!friendId) return fail(res, 'friendId 不能为空')

    await db.friends.add(req.userId!, friendId)
    return success(res)
  } catch (error: any) {
    return fail(res, error.message)
  }
})

// 删除好友
router.delete('/:userId/friends/:friendId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    if (req.userId !== req.params.userId) {
      return fail(res, '无权操作', -1, 403)
    }
    await db.friends.remove(req.userId!, req.params.friendId)
    return success(res)
  } catch (error) {
    return serverError(res, error)
  }
})

export default router
