import { NextResponse } from 'next/server'
import { getDataMode } from '@mab/server'
import { sessionFromRequest } from '@/lib/auth'

export async function GET(request: Request) {
  const session = sessionFromRequest(request)
  return session
    ? NextResponse.json({ profile: session, dataMode: getDataMode() })
    : NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
