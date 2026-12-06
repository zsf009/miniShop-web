import { BrowserRouter, Routes, Route } from 'react-router'
import GuestOnly from './GuestOnly'
import RequireRole from './RequireRole'
import RootRedirect from './RootRedirect'
import LoginPage from '../pages/login/LoginPage'
import OwnerHomePage from '../pages/owner/OwnerHomePage'
import StallListPage from '../pages/stalls/StallListPage'
import StallDetails from '../pages/stallDetails'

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
        <Route
          path="/stallDetails"
          element={
            <RequireRole role="CUSTOMER">
              <StallDetails />
            </RequireRole>
          }
        />
        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  )
}
