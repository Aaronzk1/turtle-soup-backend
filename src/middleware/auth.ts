/**
 * JWT 认证中间件
 */
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key'

export interface AuthRequest extends Request {
  userId?: string
  user?: any
}

export interface JwtPayload {
  userId: string
  openid: string
  iat: number
  exp: number
}

/**
 * 生成 JWT token
 */
export function generateToken(userId: string, openid: string): string {
  return jwt.sign({ userId, openid }, JWT_SECRET, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as string,
  } as jwt.SignOptions)
}

/**
 * 验证 JWT token
 */
export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload
}

/**
 * 认证中间件 - 必须登录
 */
export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: -1, message: '未登录' })
  }

  const token = authHeader.slice(7)
  
  try {
    const payload = verifyToken(token)
    req.userId = payload.userId
    next()
  } catch (error) {
    return res.status(401).json({ code: -1, message: '登录已过期' })
  }
}

/**
 * 可选认证中间件 - 有 token 解析，没有跳过
 */
export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.slice(7)
      const payload = verifyToken(token)
      req.userId = payload.userId
    } catch {
      // token 无效，不阻塞
    }
  }
  
  next()
}
