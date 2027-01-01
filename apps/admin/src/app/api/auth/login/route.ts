import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authenticateAdmin, createSessionToken } from '@mab/server'
import { SESSION_COOKIE } from '@/lib/auth'

const schema = z.object({ email: z.string().trim().email(), password: z.string().min(1) })
const attempts = new Map<string, { count: number; resetAt: number }>()

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const current = attempts.get(ip)
  const timestamp = Date.now()
  if (current && current.resetAt > timestamp && current.count >= 20) {
    return NextResponse.json({ error: 'Too many sign-in attempts. Please wait a few minutes.' }, { status: 429 })
  }
  try {
    const input = schema.parse(await request.json())
    const profile = await authenticateAdmin(input.email, input.password)
    if (!profile) {
      attempts.set(ip, current && current.resetAt > timestamp ? { count: current.count + 1, resetAt: current.resetAt } : { count: 1, resetAt: timestamp + 10 * 60_000 })
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 })
    }
    attempts.delete(ip)
    const response = NextResponse.json({ ok: true, profile })
    response.cookies.set(SESSION_COOKIE, createSessionToken(profile), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 12,
      path: '/',
    })
    return response
  } catch (error) {
    const message = error instanceof z.ZodError ? 'Enter a valid email and password.' : 'Unable to sign in right now.'
    return NextResponse.json({ error: message }, { status: error instanceof z.ZodError ? 400 : 500 })
  }
}
