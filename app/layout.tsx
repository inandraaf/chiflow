import { Navbar } from '@/components/Navbar'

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
        <link rel="icon" href="/images/logo-chiflow.png" />
        <link rel="apple-touch-icon" href="/images/logo-chiflow.png" />
      </head>
      <body>
        <Navbar />
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/sw.js')
                  .then((registration) => {
                    console.log('Service Worker registered:', registration.scope)
                  })
                  .catch((error) => {
                    console.log('Service Worker registration failed:', error)
                  })
              }
            `,
          }}
        />
      </body>
    </html>
  )
}