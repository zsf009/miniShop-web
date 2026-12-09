import { http } from './http'
import type {
  CategorySaveRequest,
  Product,
  ProductCategorySummary,
  ProductSaveRequest,
} from '../types/product'

/**
 * POST /api/minishop/stalls/categories — 在自己的摊位下新增菜品分组。
 *
 * 请求体只传 name：摊位归属由后端从 Authorization 头里的 JWT 推出，前端传
 * stallId 也会被忽略（成例同 PUT /stalls/mine）。响应是新建分组的最新值，
 * 不含下级菜品。
 */
export function createCategory(
  params: CategorySaveRequest,
  signal?: AbortSignal,
): Promise<ProductCategorySummary> {
  return http.post<ProductCategorySummary>('/stalls/categories', {
    body: { name: params.name.trim() },
    signal,
  })
}

/**
 * POST /api/minishop/stalls/products — 在指定分组下新增菜品。
 *
 * price 原样作为字符串提交，不转 number —— 转一次浮点就可能把 "8.10" 变成
 * 8.099999999999999。后端用 BigDecimal 接收，字符串形式反序列化是精确的。
 */
export function createProduct(
  params: ProductSaveRequest,
  signal?: AbortSignal,
): Promise<Product> {
  return http.post<Product>('/stalls/products', {
    body: {
      categoryId: params.categoryId,
      name: params.name.trim(),
      price: params.price.trim(),
      available: params.available,
    },
    signal,
  })
}
