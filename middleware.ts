import authMiddleware from '@/middleware/auth'

export default authMiddleware

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|sw.js|sitemap.xml|robots.txt|manifest.json|manifest.webmanifest|images|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',], 
}
