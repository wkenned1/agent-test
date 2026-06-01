import type { ReactNode } from 'react'
import { Outlet, createRootRoute, Scripts } from '@tanstack/react-router'
import { WalletCards } from 'lucide-react'
import '../styles.css'

function RootLayout() {
  const navItems = [
    { to: '/', label: 'Finance' },
    { to: '/tasks', label: 'Tasks' },
    { to: '/schedule', label: 'Schedule' },
    { to: '/education', label: 'Education' },
    { to: '/accounts', label: 'Accounts' },
    { to: '/transactions', label: 'Transactions' },
    { to: '/properties', label: 'Properties' },
    { to: '/personal-assets', label: 'Personal Property' },
    { to: '/imports', label: 'Imports' },
    { to: '/integrations', label: 'Integrations' },
  ]

  return (
    <RootDocument>
      <div className="min-h-screen bg-slate-50">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <a href="/" className="flex items-center gap-3 font-semibold text-slate-950">
              <div className="rounded-xl bg-slate-950 p-2 text-white">
                <WalletCards className="h-5 w-5" />
              </div>
              Personal Finance MVP
            </a>
            <nav className="flex items-center gap-2">
              {navItems.map((item) => (
                <a
                  key={item.to}
                  href={item.to}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-6 py-8">
          <Outlet />
        </main>
      </div>
    </RootDocument>
  )
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Personal Finance MVP</title>
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Personal Finance MVP' },
    ],
  }),
  component: RootLayout,
})
