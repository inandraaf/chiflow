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
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const stored = localStorage.getItem('chiflow-theme');
                // Default ke light mode kecuali user secara eksplisit pilih dark
                if (stored === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              })();
            `,
          }}
        />
      </head>
      <body>
        <Providers>
          {children}
        </Providers>
        <script
          id="sw-register"
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/sw.js').then(
                  (reg) => console.log('SW registered:', reg.scope),
                  (err) => console.error('SW registration failed:', err)
                );
              }
            `,
          }}
        />
      </body>
    </html>
  )
}