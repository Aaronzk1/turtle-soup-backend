/**
 * 商城路由
 */
import { Router } from 'express'
import { db } from '../services/supabase'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { success, fail, serverError } from '../utils/response'

const router = Router()

// 获取商品列表
router.get('/products', async (req, res) => {
  try {
    const { category } = req.query
    const products = await db.shop.getProducts(category as string)
    return success(res, products)
  } catch (error) {
    return serverError(res, error)
  }
})

// 购买商品
router.post('/purchase', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { productId } = req.body
    if (!productId) return fail(res, 'productId 不能为空')

    const result = await db.shop.purchase(req.userId!, productId)
    return success(res, result)
  } catch (error: any) {
    return fail(res, error.message)
  }
})

// 获取我的物品
router.get('/my-items', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const items = await db.shop.getMyItems(req.userId!)
    return success(res, items)
  } catch (error) {
    return serverError(res, error)
  }
})

export default router
