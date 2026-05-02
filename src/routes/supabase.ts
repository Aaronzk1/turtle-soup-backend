/**
 * Supabase 代理路由
 * 前端通过此路由间接访问 Supabase，避免暴露 key
 */
import { Router } from 'express'
import { supabase } from '../services/supabase'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { success, fail, serverError } from '../utils/response'

const router = Router()

// 通用查询代理
router.post('/query', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { table, action = 'select', filters = {}, data, options = {} } = req.body

    if (!table) return fail(res, 'table 不能为空')

    let query: any

    switch (action) {
      case 'select':
        query = supabase.from(table).select(options.select || '*', { count: options.count })
        break
      case 'insert':
        query = supabase.from(table).insert(data)
        break
      case 'update':
        query = supabase.from(table).update(data)
        break
      case 'delete':
        query = supabase.from(table).delete()
        break
      default:
        return fail(res, '无效的 action')
    }

    // 应用过滤条件
    for (const [key, value] of Object.entries(filters)) {
      if (typeof value === 'object' && value !== null) {
        // 支持复杂过滤: { operator: value }
        for (const [op, val] of Object.entries(value as any)) {
          query = query[op](key, val)
        }
      } else {
        query = query.eq(key, value)
      }
    }

    // 应用排序
    if (options.order) {
      query = query.order(options.order.column, { ascending: options.order.ascending ?? false })
    }

    // 应用分页
    if (options.range) {
      query = query.range(options.range.from, options.range.to)
    }

    // 单条查询
    if (options.single) {
      query = query.single()
    }

    const { data: result, error, count } = await query

    if (error) throw error

    return success(res, { data: result, count })
  } catch (error) {
    return serverError(res, error)
  }
})

// RPC 代理（调用 Supabase 函数）
router.post('/rpc', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { functionName, params = {} } = req.body

    if (!functionName) return fail(res, 'functionName 不能为空')

    const { data, error } = await supabase.rpc(functionName, params)

    if (error) throw error

    return success(res, data)
  } catch (error) {
    return serverError(res, error)
  }
})

// 上传文件代理
router.post('/upload', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { bucket, path, file } = req.body

    if (!bucket || !path || !file) {
      return fail(res, 'bucket, path, file 不能为空')
    }

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, Buffer.from(file, 'base64'), {
        contentType: req.headers['content-type'] || 'application/octet-stream',
      })

    if (error) throw error

    // 获取公开 URL
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path)

    return success(res, { path: data?.path, url: urlData.publicUrl })
  } catch (error) {
    return serverError(res, error)
  }
})

export default router
