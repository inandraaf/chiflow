import Link from 'next/link'
import { Logo } from '@/components/Logo'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[1fr_460px]">
      {/* Brand panel — hidden on small screens */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-rail p-10 lg:flex">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-[0.07]" />

        <Link
          href="/"
          aria-label="Chiflow"
          className="relative flex w-fit items-center rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-brand-line/60"
        >
          <Logo variant="horizontal" height={28} theme="dark" />
        </Link>

        <div className="relative max-w-md">
          <h2 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-rail-ink">
            Ketahui berapa lama uang Anda bertahan.
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-rail-ink-2">
            Chiflow menghitung runway dari saldo riil dan pola pengeluaran Anda,
            lalu mengingatkan tagihan berulang sebelum jatuh tempo.
          </p>

          <ul className="mt-8 flex flex-col gap-3">
            {[
              'Runway dihitung otomatis dari transaksi',
              'Tagihan berulang dengan pengingat jatuh tempo',
              'Riwayat snapshot untuk melihat tren',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-[3px] grid size-4 shrink-0 place-items-center rounded-full bg-brand/20 text-brand">
                  <svg viewBox="0 0 12 12" className="size-2.5" fill="none">
                    <path
                      d="M2 6.2 4.6 8.8 10 3.4"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="text-[13.5px] leading-relaxed text-rail-ink-2">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[12px] text-rail-ink-2/70">
          © {new Date().getFullYear()} Chiflow
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-canvas px-5 py-10 sm:px-8">
        <div className="w-full max-w-[360px]">
          <Link
            href="/"
            aria-label="Chiflow"
            className="mb-8 flex w-fit items-center gap-2.5 rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-brand/40 lg:hidden"
          >
            <Logo variant="default" height={30} />
            <span className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
              Chiflow
            </span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  )
}
