export const metadata = {
  title: 'Cashflow Runway & Recurring Bills',
  description: 'Track your cashflow, runway, and recurring bills',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}