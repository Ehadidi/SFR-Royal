import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = 'https://sefer-sa.com/api';

async function proxyRequest(request: NextRequest, path: string[]) {
  try {
    const pathString = path.join('/');
    const url = new URL(request.url);
    const searchParams = new URLSearchParams(url.search);
    
    // Handle Laravel _method override
    let method = request.method;
    const methodOverride = searchParams.get('_method')?.toUpperCase();
    if (methodOverride && ['PUT', 'PATCH', 'DELETE'].includes(methodOverride)) {
      method = methodOverride;
      searchParams.delete('_method');
    }
    
    // Build target URL
    const queryString = searchParams.toString();
    let targetURL = `${API_BASE_URL}/${pathString}`;
    if (queryString) {
      targetURL += `?${queryString}`;
    }

    // Forward all headers like Nuxt proxy - only exclude connection-level headers
    const headers: Record<string, string> = {};
    const excludedHeaders = new Set(['host', 'connection', 'content-length', 'transfer-encoding', 'cookie']);
    
    request.headers.forEach((value, key) => {
      if (!excludedHeaders.has(key.toLowerCase())) {
        headers[key] = value;
      }
    });

    // Prepare body - send raw bytes to preserve exact multipart boundary
    let body: BodyInit | undefined;
    
    if (method !== 'GET' && method !== 'HEAD') {
      const rawBody = await request.arrayBuffer();
      if (rawBody.byteLength > 0) {
        body = rawBody;
      }
    }

    console.log('Proxy:', method, targetURL);

    // Make the proxied request
    const response = await fetch(targetURL, {
      method,
      headers,
      body,
    });

    console.log('Proxy response:', response.status);

    // Get response data
    const responseText = await response.text();
    let responseData;
    
    try {
      responseData = JSON.parse(responseText);
    } catch {
      // If not JSON, return as error
      console.error('Non-JSON response:', responseText.substring(0, 200));
      return NextResponse.json(
        { error: 'Invalid response from server', details: responseText.substring(0, 500) },
        { status: 502 }
      );
    }

    console.log('Proxy data:', responseData);

    return NextResponse.json(responseData, {
      status: response.status,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { 
        error: 'Proxy request failed', 
        message: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest, 
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}

export async function POST(
  request: NextRequest, 
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}

export async function PUT(
  request: NextRequest, 
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}

export async function PATCH(
  request: NextRequest, 
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}

export async function DELETE(
  request: NextRequest, 
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}
