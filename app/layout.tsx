import './globals.css'
import { Providers } from '@/components/Providers'

export const metadata = {
  title: 'Chiflow',
  description: 'Cashflow Runway & Recurring Bills Tracker',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#2563eb" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Chiflow" />
        <link rel="icon" type="image/png" href="/images/logo-chiflow-default.png" />
        <link rel="apple-touch-icon" href="/images/logo-chiflow-default.png" />
      </head>
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}