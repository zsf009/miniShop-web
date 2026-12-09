import { Navigate } from 'react-router'
import type { ReactNode } from 'react'
import { readSession } from '../utils/session'

/**
 * 登录守卫：任意已登录角色都可通过。
 *
 * 与 RequireRole 的区别：RequireRole 只收单一角色，角色不符会被重定向回自己的
 * 首页。店铺详情页消费者和老板都要能进（老板看自己的摊位是编辑态，其余人是
 * 只读态），用 RequireRole 表达不了，所以单独一个守卫，不去改已验证过的那个。
 */
export default function RequireLogin({ children }: { children: ReactNode }) {
  const session = readSession()

  if (!session) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}
