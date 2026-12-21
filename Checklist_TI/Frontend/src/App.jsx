import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/AppLayout'
import { GuestOnlyRoute } from './components/GuestOnlyRoute'
import { PasswordChangeRoute } from './components/PasswordChangeRoute'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PublicLayout } from './components/PublicLayout'
import { SessionGate } from './components/SessionGate'
import { ADMIN_ONLY, CAN_EDIT_TASKS } from './constants/roles'
import { ActionLogPage } from './pages/ActionLogPage'
import { ChangePasswordPage } from './pages/ChangePasswordPage'
import { CreatePasswordPage } from './pages/CreatePasswordPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { LoginPage } from './pages/LoginPage'
import { NewTaskPage } from './pages/NewTaskPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { TaskPage } from './pages/TaskPage'
import { TasksPage } from './pages/TasksPage'
import { UsersPage } from './pages/UsersPage'

// URLs stay in Portuguese because the user sees them (and the recovery email
// already links to /redefinir-senha).
export default function App() {
  return (
    <SessionGate>
      <Routes>
        {/* No navbar, always light */}
        <Route element={<PublicLayout />}>
          <Route element={<GuestOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
          </Route>
          <Route element={<PasswordChangeRoute />}>
            <Route path="/criar-senha" element={<CreatePasswordPage />} />
          </Route>
          {/* Open to anyone with the email link, logged in or not. */}
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        </Route>

        {/* Logged in: navbar and the chosen theme */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<TasksPage />} />
            <Route path="/tarefas/:taskNumber" element={<TaskPage />} />
            <Route path="/alterar-senha" element={<ChangePasswordPage />} />

            <Route element={<ProtectedRoute roles={CAN_EDIT_TASKS} />}>
              <Route path="/tarefas/nova" element={<NewTaskPage />} />
            </Route>

            <Route element={<ProtectedRoute roles={ADMIN_ONLY} />}>
              <Route path="/usuarios" element={<UsersPage />} />
              <Route path="/registro" element={<ActionLogPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </SessionGate>
  )
}
