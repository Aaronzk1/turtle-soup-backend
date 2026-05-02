/**
 * 认证路由
 * POST /api/auth/login - 微信登录
 * POST /api/auth/refresh - 刷新 token
 */
import { Router } from 'express'
import { code2Session } from '../services/wechat'
import { db } from '../services/supabase'
import { generateToken } from '../middleware/auth'
import { success, fail, serverError } from '../utils/response'
import { AuthRequest, authMiddleware } from '../middleware/auth'

const router = Router()

/**
 * 微信登录
 * body: { code: string }
 * 
 * 流程：
 * 1. 用 code 调用微信 code2Session 获取 openid
 * 2. 用 openid 查询/创建用户
 * 3. 生成 JWT token 返回
 */
router.post('/login', async (req, res) => {
  try {
    const { code } = req.body
    if (!code) {
      return fail(res, 'code 不能为空')
    }

    // 1. 调用微信 code2Session
    const wxSession = await code2Session(code)
    if (!wxSession.openid) {
      return fail(res, '微信登录失败: ' + (wxSession.errmsg || 'unknown'))
    }

    // 2. 查询或创建用户
    let user = await db.users.findByOpenid(wxSession.openid)
    
    if (!user) {
      // 新用户，创建账号
      user = await db.users.create({
        openid: wxSession.openid,
        nickname: '侦探新手',
        avatar: '',
      })
    }

    // 3. 生成 token
    const token = generateToken(user.id, wxSession.openid)

    return success(res, {
      token,
      user: {
        id: user.id,
        nickname: user.nickname,
        avatar: user.avatar,
        level: user.level,
        coins: user.coins,
        diamonds: user.diamonds,
      },
      isNewUser: !user,
    })
  } catch (error) {
    return serverError(res, error)
  }
})

/**
 * 获取当前用户信息（验证 token 有效性）
 */
router.get('/me', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = await db.users.findById(req.userId!)
    return success(res, {
      id: user.id,
      nickname: user.nickname,
      avatar: user.avatar,
      level: user.level,
      coins: user.coins,
      diamonds: user.diamonds,
    })
  } catch (error) {
    return serverError(res, error)
  }
})

export default router
