import { AppShell } from '../AppShell';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';

export default function AppShellExample() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppShell>
          <div className="p-6">
            <h2 className="text-2xl font-bold mb-4">Dashboard Content</h2>
            <p className="text-muted-foreground">This is the main content area.</p>
          </div>
        </AppShell>
      </AuthProvider>
    </ThemeProvider>
  );
}
