import { NextResponse } from 'next/server';

// ─── Server-side Webhook Proxy ──────────────────────────────────────────────
// All webhook calls from the frontend are routed through this endpoint.
// This avoids CORS, mixed-content, and tunnel-warning issues because the
// fetch happens server-side (Netlify function → tunnel URL) instead of
// browser → tunnel URL.

export async function POST(request: Request) {
  try {
    const { targetUrl, payload } = await request.json();

    if (!targetUrl || typeof targetUrl !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid targetUrl' },
        { status: 400 }
      );
    }

    // Validate it looks like a URL
    try {
      new URL(targetUrl);
    } catch {
      return NextResponse.json(
        { error: 'targetUrl is not a valid URL' },
        { status: 400 }
      );
    }

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Pass through the tunnel bypass header for localtunnel
        'Bypass-Tunnel-Reminder': 'true',
      },
      body: JSON.stringify(payload || {}),
    });

    // Try to parse the response as JSON, fall back to text
    let responseBody;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      responseBody = await response.json();
    } else {
      responseBody = { text: await response.text() };
    }

    return NextResponse.json(
      {
        success: response.ok,
        status: response.status,
        data: responseBody,
      },
      { status: response.ok ? 200 : 502 }
    );
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Webhook proxy error:', errMsg);
    return NextResponse.json(
      { error: `Webhook proxy failed: ${errMsg}` },
      { status: 502 }
    );
  }
}
