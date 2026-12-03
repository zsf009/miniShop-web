import type { Role, Session } from '../types/auth'

/**
 * 登录态的本地持久化。
 *
 * 用 localStorage 而非 sessionStorage：需求要求关闭标签页后重新打开仍保持登录。
 *
 * 身份凭据是服务端签名的 JWT（`token`），**客户端改不动** —— 改 token 里的身份会
 * 导致签名校验失败返回 401。所有受保护接口的身份都从 token 取，不再从前端传。
 *
 * ⚠️ token 有效期 3 天，到期后任何受保护接口返回 401。这与需求文档「不设登录
 * 有效期」不一致，是经用户确认的技术方案（见后端文档 7.7）。
 * ⚠️ 「退出登录」只是客户端丢掉 token，服务端这枚 token 在到期前仍然有效 ——
 * 无状态方案的固有限制，本期不做黑名单。
 *
 * 不存密码。
 */

const STORAGE_KEY = 'minishop.session'
/** 一次性提示：登录态失效的原因，跳回登录页后显示一次就清掉 */
const LOGOUT_REASON_KEY = 'minishop.logoutReason'

const ROLES: readonly Role[] = ['OWNER', 'CUSTOMER']

function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

/**
 * 读取登录态。内容缺失或损坏时返回 null，不抛错。
 * 缺 token 的旧数据（JWT 接入前写入的）会被判定为无效，用户需重新登录。
 */
export function readSession(): Session | null {
  let raw: string | null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    // 隐私模式等场景下 localStorage 可能不可用
    return null
  }
  if (!raw) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null

    const { accountId, account, role, token } = parsed as Record<string, unknown>
    if (typeof accountId !== 'number' || !Number.isInteger(accountId) || accountId <= 0) {
      return null
    }
    if (typeof account !== 'string' || account === '') return null
    if (!isRole(role)) return null
    if (typeof token !== 'string' || token === '') return null

    return { accountId, account, role, token }
  } catch {
    return null
  }
}

/** 只取 token，供请求层拼 Authorization 头 */
export function readToken(): string | null {
  return readSession()?.token ?? null
}

/** 写入登录态 */
export function writeSession(session: Session): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // 写不进去不阻断登录流程，用户本次会话内仍可使用
  }
}

/** 清除登录态（退出登录，或 token 失效） */
export function clearSession(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 忽略
  }
}

/** 记录登录态失效原因，供登录页提示用户 */
export function setLogoutReason(reason: string): void {
  try {
    sessionStorage.setItem(LOGOUT_REASON_KEY, reason)
  } catch {
    // 忽略
  }
}

/**
 * 读取失效原因。**纯读，不清除** —— 这样可以安全地用在 useState 初始值里
 * （StrictMode 会双调用 initializer，有副作用的读取会导致第二次拿不到值）。
 * 清除由调用方在 effect 里显式做。
 */
export function readLogoutReason(): string | null {
  try {
    return sessionStorage.getItem(LOGOUT_REASON_KEY)
  } catch {
    return null
  }
}

/** 清除失效原因，避免下次进登录页重复显示 */
export function clearLogoutReason(): void {
  try {
    sessionStorage.removeItem(LOGOUT_REASON_KEY)
  } catch {
    // 忽略
  }
}

/** 角色对应的首页路径 */
export function homePathOf(role: Role): string {
  return role === 'OWNER' ? '/owner' : '/stalls'
}
