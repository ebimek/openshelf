import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { describeError } from '../lib/errors'
import { Button, Field, inputCls } from '../components/ui'
import { Logo } from '../components/Layout'

export function Login() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    try { await signIn(email.trim(), password) } catch (err) { setError(/invalid login/i.test(String((err as Error).message)) ? 'Incorrect email or password.' : describeError(err)) }
    setBusy(false)
  }

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-shelf p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo light />
        <div className="relative z-10 max-w-md">
          <h1 className="font-display text-4xl font-semibold leading-tight">Every book, every reader, every loan — on one shelf.</h1>
          <p className="mt-4 text-white/70">Catalog your collection, manage members, and keep checkouts and returns moving.</p>
        </div>
        <div className="absolute -bottom-6 right-10 flex items-end gap-2 opacity-90" aria-hidden>
          {[180, 220, 150, 260, 200, 170, 240].map((h, i) => (
            <div key={i} style={{ height: h }} className={`w-10 rounded-t-sm ${['bg-brass', 'bg-white/20', 'bg-[#7a3b2e]', 'bg-white/30', 'bg-[#2f4a6d]', 'bg-brass/70', 'bg-white/15'][i]}`} />
          ))}
        </div>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div className="lg:hidden"><Logo /></div>
          <div>
            <h2 className="font-display text-2xl font-semibold">Sign in</h2>
            <p className="mt-1 text-sm text-muted">Use your library account to continue.</p>
          </div>
          {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Field label="Email" htmlFor="email"><input id="email" type="email" autoComplete="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="password"><input id="password" type="password" autoComplete="current-password" required className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <Button type="submit" loading={busy} className="w-full">Sign in</Button>
          <p className="text-center text-xs text-muted">Accounts and staff roles are managed by your library administrator.</p>
        </form>
      </div>
    </div>
  )
}
