import { useState, useCallback } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import OfflineBanner from "@/components/OfflineBanner";
import SplashScreen from "./pages/SplashScreen";
import "@/i18n";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import AdminGuard from "./components/AdminGuard";
import ApprovalGuard from "./components/ApprovalGuard";
import Expenses from "./pages/Expenses";
import AddExpense from "./pages/AddExpense";
import Income from "./pages/Income";
import AddIncome from "./pages/AddIncome";
import Reports from "./pages/Reports";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";
import Install from "./pages/Install";
import AdminUsers from "./pages/AdminUsers";
import Debts from "./pages/Debts";
import Budgets from "./pages/Budgets";
import Goals from "./pages/Goals";

const queryClient = new QueryClient();

function AuthenticatedRoutes() {
  const { session, loading } = useAuth();
  useOfflineSync();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return (
    <ApprovalGuard>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/expenses/add" element={<AddExpense />} />
        <Route path="/expenses/edit/:id" element={<AddExpense />} />
        <Route path="/income" element={<Income />} />
        <Route path="/income/add" element={<AddIncome />} />
        <Route path="/income/edit/:id" element={<AddIncome />} />
        <Route path="/debts" element={<Debts />} />
        <Route path="/budgets" element={<Budgets />} />
        <Route path="/goals" element={<Goals />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/admin/users" element={<AdminGuard><AdminUsers /></AdminGuard>} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/install" element={<Install />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </ApprovalGuard>
  );
}

const App = () => {
  const [showSplash, setShowSplash] = useState(true);
  const hideSplash = useCallback(() => setShowSplash(false), []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <OfflineBanner />
        {showSplash && <SplashScreen onDone={hideSplash} />}
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/*" element={<AuthenticatedRoutes />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
