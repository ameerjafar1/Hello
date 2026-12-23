import { useAuth } from '../../../hooks/useAuth.js'
import { BrandLogo } from '../../../components/ui/BrandLogo.jsx'
import { AuthVisualPanel } from '../components/AuthVisualPanel.jsx'
import { AuthForm } from '../components/AuthForm.jsx'
import { AuthenticatedWelcome } from '../components/AuthenticatedWelcome.jsx'

export function AuthPage() {
  const { isAuthenticated, initializing } = useAuth()

  return (
    <main className="eco-mesh-canvas min-h-screen w-full grid lg:grid-cols-[1.04fr_0.96fr]">
      <AuthVisualPanel />

      <section
        aria-label="Account access"
        className="relative flex min-h-[58vh] lg:min-h-screen flex-col justify-center px-5 py-8 sm:px-10 lg:px-12 xl:px-20"
      >
        <div className="relative z-10 mb-6 lg:hidden">
          <BrandLogo variant="dark" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[440px]">
          {initializing ? (
            <div className="flex items-center justify-center gap-3 rounded-[20px] border border-[var(--eco-border)] bg-white/95 p-10 text-[13px] text-[var(--eco-ink-500)] shadow-[var(--eco-shadow-card)]">
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--eco-border-strong)] border-t-[var(--eco-forest-700)]"
              />
              <span>Restoring your session…</span>
            </div>
          ) : isAuthenticated ? (
            <AuthenticatedWelcome />
          ) : (
            <AuthForm />
          )}
        </div>
      </section>
    </main>
  )
}
