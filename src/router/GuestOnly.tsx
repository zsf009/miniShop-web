import { Navigate } from 'react-router'
import type { ReactNode } from 'react'
import { readSession, homePathOf } from '../utils/session'

/** 仅未登录可见。已登录访问 /login 时重定向到自己角色的首页 */
export default function GuestOnly({ children }: { children: ReactNode }) {
  const session = readSession()

  if (session) {
    return <Navigate to={homePathOf(session.role)} replace />
  }
  return <>{children}</>
}
