import { AuthProvider } from "@/shared/auth";
import { getSession } from "@/shared/auth/session";
import { ThemeProvider, type ThemePreference } from "@/shared/theme";
import { ToastProvider } from "@/shared/ui/toast";

import { PwaRegistrar } from "./pwa-registrar";
import { QueryProvider } from "./query-provider";

type AppProvidersProps = Readonly<{
  children: React.ReactNode;
  /** Preferencia de tema lida do cookie no `RootLayout`. */
  themePreference: ThemePreference | null;
}>;

export async function AppProviders({ children, themePreference }: AppProvidersProps) {
  const session = await getSession();

  return (
    <ThemeProvider initialPreference={themePreference}>
      <AuthProvider user={session}>
        <QueryProvider>
          <PwaRegistrar />
          <ToastProvider>{children}</ToastProvider>
        </QueryProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
