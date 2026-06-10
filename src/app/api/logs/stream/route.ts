// Global map shared with the ingestion route
const globalForSSE = globalThis as typeof globalThis & {
  logStreamControllers?: Map<string, {
    send: (data: Record<string, unknown>) => void;
    close: () => void;
  }>;
};

if (!globalForSSE.logStreamControllers) {
  globalForSSE.logStreamControllers = new Map();
}

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pipelineId = searchParams.get('pipelineId') || 'pipeline-core-01';

  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  const controller = {
    send: (data: Record<string, unknown>) => {
      try {
        writer.write(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      } catch {
        // Writer may have been closed if client disconnected
      }
    },
    close: () => {
      try {
        writer.close();
      } catch {
        // Already closed
      }
    },
  };

  // Register this client connection under the pipeline ID
  globalForSSE.logStreamControllers!.set(pipelineId, controller);

  // Send an initial heartbeat so the client knows the connection is alive
  writer.write(
    encoder.encode(
      `data: ${JSON.stringify({ type: 'connected', pipelineId, timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }) })}\n\n`
    )
  );

  // Cleanup when the client disconnects
  request.signal.addEventListener('abort', () => {
    globalForSSE.logStreamControllers?.delete(pipelineId);
    try {
      writer.close();
    } catch {
      // Already closed
    }
  });

  return new Response(responseStream.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable nginx buffering if behind a proxy
    },
  });
}
