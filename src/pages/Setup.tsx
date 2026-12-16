import { Logo } from '../components/Layout'
import { Card } from '../components/ui'

export function Setup() {
  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <Card className="w-full max-w-xl p-8">
        <Logo />
        <h1 className="mt-6 font-display text-2xl font-semibold">Connect OpenShelf to Supabase</h1>
        <p className="mt-2 text-sm text-muted">The app needs your project's public connection settings. Add these environment variables in Netlify (Project configuration → Environment variables) or in a local <code>.env</code> file, then redeploy.</p>
        <pre className="mt-5 overflow-x-auto rounded-xl bg-ink p-4 text-sm text-white/90">{`VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…`}</pre>
        <p className="mt-4 text-xs text-muted">Only use the publishable (anon) key. Never use the service-role key in a browser app.</p>
      </Card>
    </div>
  )
}
