import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const isAuth = !!token
    const isAuthPage = req.nextUrl.pathname.startsWith('/auth')

    // Jika sudah login dan akses halaman auth, redirect ke dashboard
    if (isAuth && isAuthPage) {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }

    // Jika belum login dan akses halaman yang dilindungi, redirect ke login
    if (!isAuth && !isAuthPage && req.nextUrl.pathname !== '/') {
      return NextResponse.redirect(new URL('/auth/login', req.url))
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const isAuthPage = req.nextUrl.pathname.startsWith('/auth')
        const isPublic = req.nextUrl.pathname === '/' || req.nextUrl.pathname.startsWith('/api') || req.nextUrl.pathname.startsWith('/images')

        // Halaman auth dan public tidak perlu token
        if (isAuthPage || isPublic) {
          return true
        }

        // Halaman lain perlu token
        return !!token
      },
    },
  }
)

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
}
