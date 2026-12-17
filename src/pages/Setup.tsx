import { AlertTriangle, CheckCircle2, Database, KeyRound } from 'lucide-react'
import { Logo } from '../components/Layout'
import { Card } from '../components/ui'

const environmentExample = `VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`

export function Setup() {
  return (
    <main className="flex min-h-full items-center justify-center bg-paper px-5 py-12">
      <div className="w-full max-w-2xl">

        <div className="mb-8">
          <Logo />
        </div>

        <Card className="overflow-hidden">
          <div className="border-b border-line bg-white p-6 sm:p-8">
            <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
              <Database className="size-6" />
            </div>

            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-shelf">
              Initial configuration
            </p>

            <h1 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Connect OpenShelf to Supabase
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              OpenShelf needs your Supabase project settings before it can
              load the library. Add the two environment variables below
              to configure the connection.
            </p>
          </div>

          <div className="space-y-7 p-6 sm:p-8">

            <section>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex size-7 items-center justify-center rounded-full bg-shelf text-xs font-semibold text-white">
                  1
                </span>
                <h2 className="font-semibold text-ink">
                  Find your Supabase project settings
                </h2>
              </div>

              <p className="ml-10 text-sm leading-6 text-muted">
                Open your Supabase project and find its project URL and
                publishable API key in the API settings.
              </p>
            </section>

            <section>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex size-7 items-center justify-center rounded-full bg-shelf text-xs font-semibold text-white">
                  2
                </span>
                <h2 className="font-semibold text-ink">
                  Add the environment variables
                </h2>
              </div>

              <pre className="ml-10 overflow-x-auto rounded-xl bg-ink p-4 text-xs leading-6 text-white/90 sm:text-sm">
                {environmentExample}
              </pre>

              <p className="ml-10 mt-3 text-xs leading-5 text-muted">
                For local development, put these values in a
                <code className="mx-1 rounded bg-paper px-1.5 py-0.5 text-ink">
                  .env.local
                </code>
                file in the project's root directory.
              </p>
            </section>

            <section>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex size-7 items-center justify-center rounded-full bg-shelf text-xs font-semibold text-white">
                  3
                </span>
                <h2 className="font-semibold text-ink">
                  Restart the application
                </h2>
              </div>

              <p className="ml-10 text-sm leading-6 text-muted">
                After adding the variables, restart the local development
                server so Vite can load the new configuration.
              </p>
            </section>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700" />
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    Configuration complete
                  </p>
                  <p className="mt-1 text-xs leading-5 text-emerald-800">
                    Once both variables are correctly configured and the
                    application restarts, OpenShelf can connect to your
                    Supabase project.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <KeyRound className="mt-0.5 size-5 shrink-0 text-amber-700" />
              <div>
                <p className="text-sm font-semibold text-amber-900">
                  Keep your credentials safe
                </p>
                <p className="mt-1 text-xs leading-5 text-amber-800">
                  Use only the publishable key in this browser application.
                  Never put your Supabase service-role key in frontend code
                  or commit it to GitHub.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-line pt-5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-muted" />
              <p className="text-xs leading-5 text-muted">
                This page does not create a Supabase project or configure
                database permissions. Those must be set up separately.
              </p>
            </div>

          </div>
        </Card>

        <p className="mt-6 text-center text-xs text-muted">
          OpenShelf · Library Management
        </p>
      </div>
    </main>
  )
}
