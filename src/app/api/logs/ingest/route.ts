import { NextResponse } from 'next/server';

// Global map to hold active SSE client connections per pipeline
// Using globalThis to persist across hot reloads in dev
const globalForSSE = globalThis as typeof globalThis & {
  logStreamControllers?: Map<string, {
    send: (data: Record<string, unknown>) => void;
    close: () => void;
  }>;
};

if (!globalForSSE.logStreamControllers) {
  globalForSSE.logStreamControllers = new Map();
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pipelineId = 'pipeline-core-01', stage, level, message, status, progress, videoUrl, data } = body;

    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });

    // Broadcast to all connected SSE clients for this pipeline
    const activeClient = globalForSSE.logStreamControllers?.get(pipelineId);

    if (activeClient) {
      activeClient.send({
        type: 'log',
        timestamp,
        stage: stage || 'n8n',
        level: level || 'INFO',
        message: message || '',
        // Optional pipeline state updates
        ...(status && { status }),
        ...(progress !== undefined && { progress }),
        ...(videoUrl && { videoUrl }),
        ...(data && { data }),
      });
    }

    return NextResponse.json({
      success: true,
      status: 'broadcasted',
      clientConnected: !!activeClient,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: `Failed to parse log: ${errMsg}` },
      { status: 400 }
    );
  }
}
