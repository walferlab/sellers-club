import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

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
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
      // Force Supabase to bypass the Next.js cache so it always reads live data
      global: {
        fetch: (url, options) => {
          return fetch(url, { ...options, cache: 'no-store' })
        }
      }
    }
  )

  // Retrieve the securely logged-in user
  const { data: { user } } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // 1. Protect /dashboard routes from unauthenticated users
  if (!user && pathname.startsWith('/dashboard')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    
    // Preserve any refreshed auth cookies before redirecting
    const redirectResponse = NextResponse.redirect(url)
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value)
    })
    return redirectResponse
  }

  // 2. Redirect logged-in users away from the login/signup pages
  if (user && (pathname === '/login' || pathname === '/signup')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    
    const redirectResponse = NextResponse.redirect(url)
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value)
    })
    return redirectResponse
  }

  // 3. Gate the rest of /dashboard behind onboarding completion
  if (user && pathname.startsWith('/dashboard')) {
    const onOnboardingPage = pathname === '/dashboard/onboarding'

    // Fetch the live seller row without cache interference
    const { data: seller, error } = await supabase
      .from('sellers')
      .select('full_name, phone_no')
      .eq('id', user.id)
      .maybeSingle()
      
    if (error) {
      console.error('Middleware DB Error:', error.message)
    }

    // The user needs onboarding if EITHER full_name OR phone_no is missing/null
    const needsOnboarding = !seller?.full_name || !seller?.phone_no

    // If they need onboarding and are trying to access the dashboard, force them to onboarding
    if (needsOnboarding && !onOnboardingPage) {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard/onboarding'
      
      const redirectResponse = NextResponse.redirect(url)
      response.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie.name, cookie.value)
      })
      return redirectResponse
    }

    // If they have completed onboarding but try to visit the onboarding page, push them to dashboard
    if (!needsOnboarding && onOnboardingPage) {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      
      const redirectResponse = NextResponse.redirect(url)
      response.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie.name, cookie.value)
      })
      return redirectResponse
    }
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}