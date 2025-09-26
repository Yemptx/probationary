import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const authorization = req.headers.get('Authorization');
  if (authorization) {
    // In a real app, you would set a session cookie here instead of just echoing.
    // For this POC, we rely on the client to send the header on subsequent requests.
    return NextResponse.json({ success: true, message: 'Auth header received.' });
  }
  return NextResponse.json({ success: false, message: 'No auth header.' }, { status: 400 });
}

export const dynamic = 'force-dynamic';
