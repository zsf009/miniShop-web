import type { Stall } from './stall'

/**
 * 菜品，对应后端 ProductDTO。
 *
 * ⚠️ price 是 string（如 "8.00"）而不是 number，这是刻意的：
 * 1. 金额两位小数，JSON 数字经 JSON.parse 会变成 JS 双精度浮点，8.00 解析后是 8，
 *    尾随零丢失，直接展示就成了「¥8」
 * 2. 金额计算全部由后端负责，前端只展示。类型定成 string 后，谁写 p1 + p2 得到
 *    的是 "8.0012.00" 这种一眼就错的结果，而 number 会静默算出带浮点误差的值
 * 后端侧由 Jackson 把 BigDecimal 统一序列化为字符串保证固定两位小数。
 */
export interface Product {
  id: number
  stallId: number
  categoryId: number
  name: string
  /** 单价，固定两位小数的字符串，如 "8.00"。前端原样展示，不做 toFixed */
  price: string
  /** 是否可售。false 时菜品仍展示，加删除线与「售完」标记 */
  available: boolean
}

/**
 * 菜品分组，对应后端 ProductCategoryDTO。
 *
 * sort 仅用于说明后端的排序依据，前端不参与重排 —— 接口返回的顺序就是展示顺序。
 */
export interface ProductCategory {
  id: number
  stallId: number
  name: string
  sort: number
  products: Product[]
}

/** 新增分组接口的响应：后端不返回下级菜品，插入列表时由前端补 products: [] */
export type ProductCategorySummary = Omit<ProductCategory, 'products'>

/** GET /stalls/Details 的响应：摊位基本信息 + 分组及其下菜品 */
export interface StallDetails {
  stall: Stall
  categories: ProductCategory[]
}

/**
 * POST /stalls/categories 请求体。
 * 不带 stallId —— 归属由后端从 token 里的 accountId 推出（对齐 PUT /stalls/mine）。
 * sort 也由后端生成（当前摊位最大 sort + 1）。
 */
export interface CategorySaveRequest {
  name: string
}

/** POST /stalls/products 请求体。同样不带 stallId */
export interface ProductSaveRequest {
  categoryId: number
  name: string
  /** 原样传字符串，不做数值转换，避免经过浮点 */
  price: string
  available: boolean
}
