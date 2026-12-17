import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { describeError } from '../lib/errors'
import { Button, Field, inputCls } from '../components/ui'
import { Logo } from '../components/Layout'

export function Login() {
  const { signIn } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (busy) return

    setBusy(true)
    setError(null)

    try {
      await signIn(email.trim(), password)
    } catch (err) {
      const message = (err as Error)?.message ?? ''

      setError(
        /invalid login|invalid credentials/i.test(message)
          ? 'The email address or password is incorrect. Please try again.'
          : describeError(err)
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-full bg-paper lg:grid-cols-2">

      {/* Welcome panel */}
      <section className="relative hidden min-h-screen overflow-hidden bg-shelf p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">

        <div className="relative z-10">
          <Logo light />
        </div>

        <div className="relative z-10 mb-12 max-w-lg">
          <span className="mb-5 inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/80">
            YOUR LIBRARY, ORGANIZED
          </span>

          <h1 className="font-display text-4xl font-semibold leading-tight xl:text-5xl">
            Every book.
            <br />
            Every reader.
            <br />
            One place.
          </h1>

          <p className="mt-6 max-w-md text-base leading-7 text-white/70">
            A simpler way to manage your collection, keep track of readers,
            and make every checkout and return easier.
          </p>
        </div>

        {/* Decorative book spines */}
        <div
          className="absolute -bottom-5 right-8 flex items-end gap-2 opacity-80"
          aria-hidden="true"
        >
          {[180, 235, 155, 275, 205, 165, 245].map((height, index) => (
            <div
              key={index}
              style={{ height }}
              className={`w-9 rounded-t-sm ${
                [
                  'bg-brass',
                  'bg-white/20',
                  'bg-[#7a3b2e]',
                  'bg-white/30',
                  'bg-[#2f4a6d]',
                  'bg-brass/70',
                  'bg-white/15',
                ][index]
              }`}
            />
          ))}
        </div>

        <p className="relative z-10 text-xs text-white/50">
          OpenShelf · Library Management
        </p>
      </section>

      {/* Sign-in panel */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10">

        <div className="w-full max-w-md">

          <div className="mb-10 lg:hidden">
            <Logo />
          </div>

          <div className="mb-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-shelf">
              Welcome back
            </p>

            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
              Sign in to OpenShelf
            </h2>

            <p className="mt-3 text-sm leading-6 text-muted">
              Enter your library account details to continue.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
              >
                {error}
              </div>
            )}

            <Field label="Email address" htmlFor="email" required>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  required
                  disabled={busy}
                  placeholder="you@example.com"
                  className={`${inputCls} pl-10`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </Field>

            <Field label="Password" htmlFor="password" required>
              <div className="relative">
                <LockKeyhole
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  disabled={busy}
                  placeholder="Enter your password"
                  className={`${inputCls} pl-10 pr-11`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  disabled={busy}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted transition hover:bg-paper hover:text-ink disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </Field>

            <Button
              type="submit"
              loading={busy}
              disabled={!email.trim() || !password}
              className="mt-2 h-11 w-full"
            >
              {busy ? 'Signing in...' : 'Sign in'}
            </Button>

          </form>

          <div className="mt-8 border-t border-line pt-6">
            <p className="text-center text-xs leading-5 text-muted">
              Accounts and staff permissions are managed by your library
              administrator. Contact them if you need help accessing your
              account.
            </p>
          </div>

          <p className="mt-8 text-center text-xs text-muted/70">
            OpenShelf · Library Management
          </p>

        </div>
      </section>
    </main>
  )
}
