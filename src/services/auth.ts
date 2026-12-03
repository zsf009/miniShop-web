import { http } from './http'
import type { LoginRequest, Session } from '../types/auth'

/**
 * POST /api/sessions — 登录。
 *
 * 账号去首尾空格，密码原样传（空格可能是密码的一部分，后端也不去空格）。
 * 失败由 http 层抛 ApiError（code=400，message 可直接展示）。
 */
export function login(params: LoginRequest, signal?: AbortSignal): Promise<Session> {
  return http.post<Session>('/api/sessions', {
    body: {
      account: params.account.trim(),
      password: params.password,
      role: params.role,
    },
    signal,
  })
}
