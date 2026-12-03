import { http } from './http'
import type { Stall, StallSaveRequest } from '../types/stall'

/**
 * GET /api/stalls/mine — 查自己的摊位。
 *
 * 身份取自 Authorization 头里的 JWT，不再从路径传 ownerId（改了也没用，
 * 服务端只认 token 里的身份）。
 *
 * 摊位尚未填写时后端返回 code=200 + data=null，这是正常情况，
 * 原样返回 null，不在这里转成抛错。
 */
export function getMyStall(signal?: AbortSignal): Promise<Stall | null> {
  return http.get<Stall | null>('/api/stalls/mine', { signal })
}

/** PUT /api/stalls/mine — 保存自己的摊位，返回库里最新值 */
export function saveMyStall(
  params: StallSaveRequest,
  signal?: AbortSignal,
): Promise<Stall> {
  return http.put<Stall>('/api/stalls/mine', {
    body: {
      stallName: params.stallName.trim(),
      mainBusiness: params.mainBusiness.trim(),
    },
    signal,
  })
}

/**
 * GET /api/stalls — 摊位列表，后端已按更新时间倒序，空列表返回 []。
 * 在后端白名单里，免 token 即可访问（「附近摊位发现」需求会改成免登录浏览）。
 */
export function getStallList(signal?: AbortSignal): Promise<Stall[]> {
  return http.get<Stall[]>('/api/stalls', { signal })
}
