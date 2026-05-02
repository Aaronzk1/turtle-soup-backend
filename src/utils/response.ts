/**
 * 统一响应格式
 */
import { Response } from 'express'

export function success(res: Response, data: any = null, message = 'ok') {
  return res.json({ code: 0, message, data })
}

export function fail(res: Response, message: string, code = -1, status = 400) {
  return res.status(status).json({ code, message, data: null })
}

export function serverError(res: Response, error: any) {
  console.error('Server error:', error)
  const message = process.env.NODE_ENV === 'production' ? '服务器内部错误' : error.message
  return res.status(500).json({ code: -1, message, data: null })
}
