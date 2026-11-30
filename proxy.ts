import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Runs before every portal request (Next.js 16 "proxy", formerly middleware).
//  - signed-out visitors are sent to /login
//  - accounts with a temporary password are sent to /change-password
// Role checks happen in the pages and server actions (utils/supabase/auth.ts)
// and in the database policies; this is the outer gate.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // Keep any refreshed session cookies when we redirect.
  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url))
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  const { pathname } = request.nextUrl

  if (!user) return redirectTo('/login')

  const mustChange = user.app_metadata?.must_change_password === true
  if (mustChange && pathname !== '/change-password') return redirectTo('/change-password')
  if (!mustChange && pathname === '/change-password') return redirectTo('/dashboard')

  return response
}

// Only portal routes. The public website, /login and static files are untouched.
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/students/:path*',
    '/staff/:path*',
    '/finance/:path*',
    '/results/:path*',
    '/academics/:path*',
    '/attendance/:path*',
    '/communication/:path*',
    '/settings/:path*',
    '/website-admin/:path*',
    '/admissions-portal/:path*',
    '/change-password',
  ],
}
