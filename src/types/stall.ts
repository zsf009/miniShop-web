/**
 * 摊位，对应后端 StallDTO。
 *
 * updatedAt 后端是时间类型，JSON 里是 ISO-8601 字符串（如 "2026-12-03T09:33:27.507"），
 * 所以声明为 string 而非 Date —— 声明成 Date 会在运行时骗过类型检查。
 * 本期页面不展示它，但列表排序由后端依赖它完成。
 */
export interface Stall {
  id: number
  ownerId: number
  stallName: string
  mainBusiness: string
  updatedAt: string
}

/** PUT /api/stalls/mine 请求体 */
export interface StallSaveRequest {
  stallName: string
  mainBusiness: string
}
