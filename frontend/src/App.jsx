import { useState } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";

import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import AskExplain from "./pages/AskExplain";
import Dashboard from "./pages/Dashboard";
import GenerateQuiz from "./pages/GenerateQuiz";
import Login from "./pages/Login";
import MyMaterials from "./pages/MyMaterials";
import MyProgress from "./pages/MyProgress";
import QuizHistory from "./pages/QuizHistory";
import StudyPlan from "./pages/StudyPlan";
import { clearAuthSession, getStoredAuthSession, storeAuthSession } from "./services/api";


function AppLayout({ currentUser, onLogout }) {
  return (
    <div className="app-shell">
      <Sidebar currentUser={currentUser} onLogout={onLogout} />
      <main className="app-main">
        <Header currentUser={currentUser} onLogout={onLogout} />
        <div className="page-shell">
          <Outlet />
        </div>
      </main>
    </div>
  );
}


function ProtectedRoute({ isAuthenticated, children }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}


export default function App() {
  const initialSession = getStoredAuthSession();
  const [authSession, setAuthSession] = useState(initialSession);

  function handleLogin(session) {
    storeAuthSession(session);
    setAuthSession({
      token: session.access_token,
      user: session.user,
    });
  }

  function handleLogout() {
    clearAuthSession();
    setAuthSession(null);
  }

  const isAuthenticated = Boolean(authSession?.token);

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login onLogin={handleLogin} />
        }
      />
      <Route
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <AppLayout currentUser={authSession?.user} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/materials" element={<MyMaterials />} />
        <Route path="/ask" element={<AskExplain />} />
        <Route path="/quiz" element={<GenerateQuiz />} />
        <Route path="/history" element={<QuizHistory />} />
        <Route path="/study-plan" element={<StudyPlan />} />
        <Route path="/progress" element={<MyProgress />} />
      </Route>
    </Routes>
  );
}
