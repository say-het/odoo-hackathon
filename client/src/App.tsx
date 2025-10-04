import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AppShell } from "@/components/AppShell";
import Login from "@/pages/Login";
import AdminDashboard from "@/pages/AdminDashboard";
import ManagerApprovals from "@/pages/ManagerApprovals";
import EmployeeExpenseCreate from "@/pages/EmployeeExpenseCreate";
import EmployeeExpenses from "@/pages/EmployeeExpenses";
import NotFound from "@/pages/not-found";

function ProtectedRoutes() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <AppShell>
      <Switch>
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/admin/users" component={() => <div className="p-6"><h1 className="text-2xl font-bold">User Management</h1></div>} />
        <Route path="/admin/expenses" component={() => <div className="p-6"><h1 className="text-2xl font-bold">All Expenses</h1></div>} />
        <Route path="/manager/approvals" component={ManagerApprovals} />
        <Route path="/employee/expenses" component={EmployeeExpenses} />
        <Route path="/employee/create" component={EmployeeExpenseCreate} />
        <Route component={NotFound} />
      </Switch>
    </AppShell>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/login" component={Login} />
      <Route>
        <ProtectedRoutes />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
