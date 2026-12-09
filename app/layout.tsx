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
      <body>
        <Navbar />
        {children}
      </body>
    </html>
  )
}