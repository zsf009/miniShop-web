/** 账号角色。用字符串字面量联合而非 enum —— tsconfig 开了 erasableSyntaxOnly */
export type Role = 'OWNER' | 'CUSTOMER'

/** POST /api/sessions 请求体 */
export interface LoginRequest {
  account: string
  password: string
  role: Role
}

/**
 * 登录态，对应后端 SessionDTO。不含密码。
 *
 * token 是服务端签名的 JWT，有效期 3 天。身份信息（accountId / account / role）
 * 同时也编码在 token 里，服务端只信 token 里的，不信前端传的。
 */
export interface Session {
  accountId: number
  account: string
  role: Role
  token: string
}
