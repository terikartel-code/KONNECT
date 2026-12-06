import React, { useState } from 'react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LoginScreen } from './components/auth/LoginScreen';
import { SplashScreen } from './components/auth/SplashScreen';
import { CallModal } from './components/calls/CallModal';
import { StudentShell } from './components/student/StudentShell';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { HallPassProvider, useHallPass } from './context/HallPassContext';

const HallPassRouter: React.FC = () => {
  const { state, currentUser, toastMessage } = useHallPass();
  const [showSplash, setShowSplash] = useState(true);

  return (
    <>
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {!currentUser ? (
        <LoginScreen />
      ) : currentUser.role === 'admin' && !state.adminStudentPreview ? (
        <AdminDashboard />
      ) : (
        <StudentShell />
      )}

      <CallModal />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold shadow-xl border border-zinc-700/40 dark:border-zinc-300 whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <HallPassProvider>
        <HallPassRouter />
      </HallPassProvider>
    </ErrorBoundary>
  );
}
