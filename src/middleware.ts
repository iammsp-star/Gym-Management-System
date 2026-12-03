import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const roleRoutes: Record<string, string> = {
  member: '/member/home',
  reception: '/reception/attendance',
  trainer: '/trainer/members',
  malik: '/malik/report',
};

const publicPaths = ['/', '/login', '/join', '/api'];

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (publicPaths.some((path) => pathname.startsWith(path))) {
    return NextResponse.next({ request });
  }

  // Demo mode session check via cookies
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    const demoRole = request.cookies.get('demo_role')?.value;
    const demoUserId = request.cookies.get('demo_user_id')?.value;

    if (!demoRole || !demoUserId || !roleRoutes[demoRole]) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      return NextResponse.redirect(url);
    }

    const expectedPath = roleRoutes[demoRole];
    const isCorrectRoute = pathname.startsWith(`/${demoRole}`) || pathname === expectedPath;
    if (!isCorrectRoute) {
      const url = request.nextUrl.clone();
      url.pathname = expectedPath;
      return NextResponse.redirect(url);
    }

    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  const userRole = user.user_metadata?.role as string;

  if (!userRole || !roleRoutes[userRole]) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('error', 'no_role');
    return NextResponse.redirect(url);
  }

  const expectedPath = roleRoutes[userRole];
  const isCorrectRoute = pathname.startsWith(`/${userRole}`) || pathname === expectedPath;

  if (!isCorrectRoute && pathname !== '/') {
    const url = request.nextUrl.clone();
    url.pathname = expectedPath;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public|icons|manifest.json|sw.js).*)',
  ],
};
