import type { Result } from '../types/api'
import { clearSession, readToken, setLogoutReason } from '../utils/session'

/**
 * 请求基地址。
 * 开发期留空，走 vite.config.ts 中 server.proxy 的 /api 转发，避免硬编码后端地址。
 * 生产部署若非同域，通过 .env 文件的 VITE_API_BASE_URL 指定。
 */
const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? ''

/** 默认超时（毫秒） */
const DEFAULT_TIMEOUT = 10_000

/** 基础路径 */
const REL_PATH = '/api/minishop'

/**
 * 业务失败：请求已到达后端并返回了 Result，但 code !== 200。
 * message 为后端给出的面向用户的提示，可直接展示。
 */
export class ApiError extends Error {
  readonly code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

/**
 * 登录态失效（code=401）。
 *
 * 继承 ApiError，所以页面里已有的 `instanceof ApiError` 分支仍能捕获它。
 * 后端的两种 message：「请先登录」（缺头 / 格式错 / 签名无效）、
 * 「登录已过期，请重新登录」（token 过期）。
 */
export class UnauthorizedError extends ApiError {
  constructor(message: string) {
    super(401, message)
    this.name = 'UnauthorizedError'
  }
}

/** 网络失败：请求未到达后端、超时，或响应不是预期的 Result 结构 */
export class NetworkError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause })
    this.name = 'NetworkError'
  }
}

export type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  /** 查询参数，值为 null / undefined 的键会被忽略 */
  params?: Record<string, QueryValue>
  /** 请求体，会被 JSON 序列化；GET 请求不要传 */
  body?: unknown
  /** 调用方传入的取消信号，与内部超时信号合并 */
  signal?: AbortSignal
  /** 覆盖默认超时 */
  timeout?: number
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

function buildUrl(path: string, params?: Record<string, QueryValue>): string {
  const url = `${BASE_URL}${REL_PATH}${path}`
  if (!params) return url

  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) continue
    search.append(key, String(value))
  }
  const query = search.toString()
  return query ? `${url}?${query}` : url
}

function buildHeaders(hasBody: boolean): Record<string, string> | undefined {
  const headers: Record<string, string> = {}
  if (hasBody) headers['Content-Type'] = 'application/json'

  // 所有请求统一附带 token。白名单路径（/api/sessions、/api/stalls）带了也无害，
  // 后端不校验；逐个路径判断要不要带反而容易漏。
  const token = readToken()
  if (token) headers.Authorization = `Bearer ${token}`

  return Object.keys(headers).length > 0 ? headers : undefined
}

function isResult(value: unknown): value is Result<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { code?: unknown }).code === 'number'
  )
}

/**
 * 登录态失效的统一处理：清本地登录态，记下原因，整页跳登录页。
 *
 * 用 location.replace 而不是 react-router 的 navigate：
 * 1. 请求层拿不到 router 实例（路由是声明式的 BrowserRouter）
 * 2. replace 不留历史记录，后退键回不到失效后的页面
 * 3. 整页刷新顺带清掉所有残留的组件状态，这正是登录态失效时想要的
 */
function handleUnauthorized(message: string): void {
  clearSession()
  setLogoutReason(message)
  // 已经在登录页就不要再跳，避免循环
  if (window.location.pathname !== '/login') {
    window.location.replace('/login')
  }
}

/**
 * 发起请求并解包 Result<T>：code === 200 时返回 data，否则抛 ApiError。
 * code === 401 额外触发登录态清理与跳转。
 * 网络层失败抛 NetworkError，与业务失败区分开，便于上层分别提示。
 */
export async function request<T>(
  method: Method,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { params, body, signal, timeout = DEFAULT_TIMEOUT } = options
  const timeoutSignal = AbortSignal.timeout(timeout)

  /** 中断归类：调用方主动取消时原样抛出，超时与其他失败归为 NetworkError */
  const toFailure = (error: unknown, what: string): unknown => {
    if (signal?.aborted) return error
    if (timeoutSignal.aborted) {
      return new NetworkError(`请求超时（${timeout}ms）：${method} ${path}`, error)
    }
    return new NetworkError(`${what}：${method} ${path}`, error)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      headers: buildHeaders(body !== undefined),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal,
    })
  } catch (error) {
    throw toFailure(error, '网络请求失败')
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch (error) {
    // 响应体读取同样可能被取消或超时，需与解析失败区分
    throw toFailure(error, `响应解析失败（HTTP ${response.status}）`)
  }

  if (!isResult(payload)) {
    throw new NetworkError(
      `响应结构不符合 Result（HTTP ${response.status}）：${method} ${path}`,
      payload,
    )
  }

  if (payload.code === 401) {
    const message = payload.message || '请先登录'
    handleUnauthorized(message)
    throw new UnauthorizedError(message)
  }

  if (payload.code !== 200) {
    throw new ApiError(payload.code, payload.message || `请求失败：${method} ${path}`)
  }

  return payload.data as T
}
export const http = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'body'>) =>
    request<T>('GET', path, options),
  post: <T>(path: string, options?: RequestOptions) => request<T>('POST', path, options),
  put: <T>(path: string, options?: RequestOptions) => request<T>('PUT', path, options),
  del: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, options),
}
