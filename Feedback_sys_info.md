To implement this real-time feedback system, the frontend architecture relies on a Server-Sent Events (SSE) model managed entirely within a Next.js App Router environment. This eliminates the need for external WebSocket servers or heavy polling logic.

The architecture is divided into two distinct layers: the backend API gateway that ingests logs from n8n, and the React client component styled with Tailwind CSS that renders the live console for the FinelAi Platform OS.

Here is the complete architectural breakdown and code implementation.

Phase 1: The Next.js SSE Gateway (Backend API)
Since the browser cannot safely maintain a direct, long-lived connection to a local n8n instance, your Next.js server acts as the middleman. You need two specific route handlers.

1. The Ingestion Route (app/api/logs/ingest/route.js)
This route is strictly for n8n. The n8n workflow hits this endpoint via an HTTP Request node whenever a milestone occurs (e.g., "Starting FFmpeg render").

JavaScript
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    const { pipelineId, stage, level, message } = body;

    // Retrieve the active stream controller for this specific pipeline run
    const activeClient = global.logStreamControllers?.get(pipelineId);
    
    if (activeClient) {
      // Push the data payload to the connected React frontend
      activeClient.send({
        timestamp: new Date().toLocaleTimeString(),
        stage,
        level,
        message
      });
    }

    return NextResponse.json({ success: true, status: 'broadcasted' });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to parse log' }, { status: 400 });
  }
}
2. The Streaming Route (app/api/logs/stream/route.js)
This route is strictly for the React frontend. The browser connects to this endpoint and holds it open to receive the live text stream.

JavaScript
import { NextResponse } from 'next/server';

// Ensure the global map exists to hold active client connections
global.logStreamControllers = global.logStreamControllers || new Map();

export async function GET(request) {
  // Extract the specific pipeline ID the client wants to listen to
  const { searchParams } = new URL(request.url);
  const pipelineId = searchParams.get('pipelineId') || 'pipeline-core-01';

  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  const controller = {
    send: (data) => {
      writer.write(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
    },
    close: () => writer.close()
  };

  // Register this client connection
  global.logStreamControllers.set(pipelineId, controller);

  // Return the keep-alive stream
  return new NextResponse(responseStream.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}
Phase 2: The React Client Component
On the frontend, the UI uses the native browser EventSource API to connect to the streaming route. Tailwind CSS handles the terminal styling, and React hooks manage the state and auto-scrolling behavior.

components/LogConsole.jsx

JavaScript
'use client';

import { useEffect, useState, useRef } from 'react';

export default function LogConsole({ pipelineId = 'pipeline-core-01' }) {
  const [logs, setLogs] = useState([]);
  const consoleEndRef = useRef(null);

  useEffect(() => {
    // 1. Open the SSE connection to the Next.js gateway
    const eventSource = new EventSource(`/api/logs/stream?pipelineId=${pipelineId}`);

    // 2. Listen for incoming messages from n8n
    eventSource.onmessage = (event) => {
      const incomingLog = JSON.parse(event.data);
      setLogs((prevLogs) => [...prevLogs, incomingLog]);
    };

    // 3. Handle connection drops
    eventSource.onerror = (err) => {
      console.error('SSE connection lost. Reconnecting...', err);
      eventSource.close();
    };

    // Cleanup on component unmount
    return () => eventSource.close();
  }, [pipelineId]);

  // Auto-scroll to the bottom whenever a new log arrives
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="flex flex-col w-full max-w-4xl border border-gray-200 rounded-lg shadow-sm bg-white overflow-hidden">
      {/* Console Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          &gt;_ Console // Log_Stream
        </span>
        <span className="text-xs text-gray-400 font-mono">
          {pipelineId}
        </span>
      </div>

      {/* Terminal Output Area */}
      <div className="p-4 h-96 overflow-y-auto font-mono text-sm bg-gray-50">
        {logs.length === 0 ? (
          <p className="text-gray-400 italic">Waiting for pipeline execution...</p>
        ) : (
          logs.map((log, index) => (
            <div key={index} className="mb-2 leading-relaxed break-words">
              <span className="text-gray-400 mr-2">[{log.timestamp}]</span>
              
              <span className={`font-semibold mr-2 ${
                log.level === 'SUCCESS' ? 'text-green-600' :
                log.level === 'ERROR' ? 'text-red-600' :
                log.level === 'INFO' ? 'text-blue-600' :
                'text-purple-600'
              }`}>
                {log.stage}: [{log.level}]
              </span>
              
              <span className="text-gray-700">{log.message}</span>
            </div>
          ))
        )}
        {/* Invisible div to force scroll to bottom */}
        <div ref={consoleEndRef} />
      </div>
    </div>
  );
}
Phase 3: Integration and Data Flow
Component Mounting: You drop <LogConsole pipelineId="pipeline-core-01"/> into the Assembly Line view of the dashboard.

Connection Initialization: The React component immediately fires a GET request to /api/logs/stream. The Next.js server accepts this request but does not close it, leaving the pipeline open.

n8n Execution: The n8n workflow reaches a milestone and executes an HTTP Request to POST http://localhost:3000/api/logs/ingest with the JSON log data.

Data Relay: The Next.js ingestion route matches the pipeline ID, grabs the open stream connection from memory, and pushes the JSON string through.

UI Update: The React EventSource triggers onmessage, updates the logs array, and Tailwind renders the new line with color-coded tags based on the log level (INFO, SUCCESS, ERROR).