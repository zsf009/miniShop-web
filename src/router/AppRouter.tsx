import { BrowserRouter, Routes, Route } from 'react-router'
import GuestOnly from './GuestOnly'
import RequireLogin from './RequireLogin'
import RequireRole from './RequireRole'
import RootRedirect from './RootRedirect'
import LoginPage from '../pages/login/LoginPage'
import OwnerHomePage from '../pages/owner/OwnerHomePage'
import StallListPage from '../pages/stalls/StallListPage'
import StallDetailsPage from '../pages/stallDetails'

/** 路由表。react-router 7 起从 'react-router' 导入，不再用 react-router-dom */
export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/owner"
          element={
            <RequireRole role="OWNER">
              <OwnerHomePage />
            </RequireRole>
          }
        />
        <Route
          path="/stalls"
          element={
            <RequireRole role="CUSTOMER">
              <StallListPage />
            </RequireRole>
          }
        />
        {/* 消费者和老板都能看详情，老板看自己的摊位时是编辑态，所以不限角色 */}
        <Route
          path="/stallDetails"
          element={
            <RequireLogin>
              <StallDetailsPage />
            </RequireLogin>
          }
        />
        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  )
}
