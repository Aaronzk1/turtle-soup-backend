/**
 * 房间路由
 */
import { Router } from 'express'
import { db } from '../services/supabase'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { success, fail, serverError } from '../utils/response'

const router = Router()

// 获取房间列表
router.get('/', async (req, res) => {
  try {
    const { status, page, limit } = req.query
    const result = await db.rooms.list({
      status: status as string,
      page: Number(page) || 1,
      limit: Number(limit) || 20,
    })
    return success(res, result)
  } catch (error) {
    return serverError(res, error)
  }
})

// 获取房间详情
router.get('/:id', async (req, res) => {
  try {
    const room = await db.rooms.findById(req.params.id)
    return success(res, room)
  } catch (error) {
    return serverError(res, error)
  }
})

// 创建房间
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { name, maxPlayers, puzzleId, isPrivate, password } = req.body
    if (!name) return fail(res, '房间名不能为空')

    const room = await db.rooms.create({
      name,
      hostUserId: req.userId!,
      maxPlayers: maxPlayers || 6,
      puzzleId,
      isPrivate,
      password,
    })
    return success(res, room)
  } catch (error) {
    return serverError(res, error)
  }
})

// 加入房间
router.post('/:id/join', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { password } = req.body
    const result = await db.rooms.join(req.params.id, req.userId!, password)
    return success(res, result)
  } catch (error: any) {
    return fail(res, error.message)
  }
})

// 离开房间
router.post('/:id/leave', authMiddleware, async (req: AuthRequest, res) => {
  try {
    await db.rooms.leave(req.params.id, req.userId!)
    return success(res)
  } catch (error) {
    return serverError(res, error)
  }
})

// 开始游戏（房主）
router.post('/:id/start', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const room = await db.rooms.findById(req.params.id)
    if (room.host_user_id !== req.userId!) {
      return fail(res, '只有房主可以开始游戏')
    }

    await db.rooms.update(req.params.id, { status: 'playing' })
    return success(res, { gameId: room.id })
  } catch (error) {
    return serverError(res, error)
  }
})

// 踢人（房主）
router.post('/:id/kick', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { userId } = req.body
    const room = await db.rooms.findById(req.params.id)
    if (room.host_user_id !== req.userId!) {
      return fail(res, '只有房主可以踢人')
    }

    await db.rooms.kickPlayer(req.params.id, userId)
    return success(res)
  } catch (error) {
    return serverError(res, error)
  }
})

export default router
