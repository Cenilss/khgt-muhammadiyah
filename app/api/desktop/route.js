import { NextResponse } from 'next/server';
import https from 'node:https';

const RAW_BASE = (process.env.KHGT_API_BASE || 'https://api-khgt.muhammadiyah.or.id').trim();
const BASE_URL = RAW_BASE.replace(/^["']|["']$/g, '').replace(/\/$/, '');

function requestUpstream(targetUrl, { method = 'GET', body = null, rejectUnauthorized = true } = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(targetUrl);
    const payload = body ? JSON.stringify(body) : null;

    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method,
        rejectUnauthorized,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              }
            : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode || 200, data: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode || 502, data: { success: false, raw } });
          }
        });
      }
    );

    req.setTimeout(10000, () => {
      req.destroy(new Error('Upstream timeout (10s)'));
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function fetchWithTlsFallback(targetUrl, options) {
  try {
    return await requestUpstream(targetUrl, { ...options, rejectUnauthorized: true });
  } catch (err) {
    // Fallback otomatis jika server tujuan memiliki intermediate SSL certificate yang tidak lengkap
    if (
      err?.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
      err?.code === 'CERT_HAS_EXPIRED' ||
      err?.code === 'SELF_SIGNED_CERT_IN_CHAIN'
    ) {
      return await requestUpstream(targetUrl, { ...options, rejectUnauthorized: false });
    }
    throw err;
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const endpoint = searchParams.get('endpoint');

  if (!endpoint) {
    return NextResponse.json({ success: false, message: 'Parameter endpoint wajib diisi' }, { status: 400 });
  }

  const forwardParams = new URLSearchParams();
  searchParams.forEach((value, key) => {
    if (key !== 'endpoint') {
      forwardParams.append(key, value);
    }
  });

  const qs = forwardParams.toString();
  const targetUrl = `${BASE_URL}${endpoint}${qs ? `?${qs}` : ''}`;

  try {
    const { status, data } = await fetchWithTlsFallback(targetUrl, { method: 'GET' });
    return NextResponse.json(data, { status });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: 'Gagal menghubungi API KHGT',
        error: error.message,
        code: error.code || error?.cause?.code || null,
        target: targetUrl,
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { searchParams } = new URL(request.url);
  const endpoint = searchParams.get('endpoint');

  if (!endpoint) {
    return NextResponse.json({ success: false, message: 'Parameter endpoint wajib diisi' }, { status: 400 });
  }

  const targetUrl = `${BASE_URL}${endpoint}`;

  try {
    const body = await request.json();
    const { status, data } = await fetchWithTlsFallback(targetUrl, { method: 'POST', body });
    return NextResponse.json(data, { status });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: 'Gagal menghubungi API KHGT',
        error: error.message,
        code: error.code || error?.cause?.code || null,
        target: targetUrl,
      },
      { status: 500 }
    );
  }
}