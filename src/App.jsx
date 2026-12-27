import React, { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import ThemeColor from '@/components/ThemeColor';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { Navigate } from 'react-router-dom';
import ProtectedRoute from '@/components/ProtectedRoute';
import AppLayout from '@/components/AppLayout';
import TabNavigationProvider from '@/components/TabNavigationProvider';
import PageTransition from '@/components/PageTransition';
import { LanguageProvider } from '@/lib/LanguageContext';
import { Loader2 } from 'lucide-react';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';

const Home = lazy(() => import('@/pages/Home'));
const Plan = lazy(() => import('@/pages/Plan'));
const PlanDetail = lazy(() => import('@/pages/PlanDetail'));
const PayFair = lazy(() => import('@/pages/PayFair'));
const Explore = lazy(() => import('@/pages/Explore'));
const Chat = lazy(() => import('@/pages/Chat'));
const Settings = lazy(() => import('@/pages/Settings'));
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy'));

function PageFallback() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
    </div>
  );
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Let the local sign-in/welcome screen offer guest access too.
      if (!['/login', '/register', '/forgot-password', '/reset-password'].includes(location.pathname)) return <Navigate to="/login" replace />;
    }
  }

  // Render the main app
  return (
      <Suspense fallback={<PageFallback />}>
          <Routes location={location} key={location.pathname}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<PageTransition><Home /></PageTransition>} />
                <Route path="/plan" element={<PageTransition><Plan /></PageTransition>} />
                <Route path="/plan/:id" element={<PageTransition><PlanDetail /></PageTransition>} />
                <Route path="/pay-fair" element={<PageTransition><PayFair /></PageTransition>} />
                <Route path="/explore" element={<PageTransition><Explore /></PageTransition>} />
                <Route path="/chat" element={<PageTransition><Chat /></PageTransition>} />
                <Route path="/settings" element={<PageTransition><Settings /></PageTransition>} />
                <Route path="/privacy-policy" element={<PageTransition><PrivacyPolicy /></PageTransition>} />
              </Route>
            </Route>
            <Route path="*" element={<PageNotFound />} />
          </Routes>
      </Suspense>
  );
};


function App() {

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange storageKey="vazhi-theme-v2">
      <ThemeColor />
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <LanguageProvider><TabNavigationProvider><AuthenticatedApp /></TabNavigationProvider></LanguageProvider>
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App