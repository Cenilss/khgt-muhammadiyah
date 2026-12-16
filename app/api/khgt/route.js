import { NextResponse } from 'next/server';

const BASE_URL = (process.env.KHGT_API_BASE || 'https://api-khgt.muhammadiyah.or.id').replace(/\/$/, '');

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
    const res = await fetch(targetUrl, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Gagal menghubungi API KHGT', error: error.message },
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
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Gagal menghubungi API KHGT', error: error.message },
      { status: 500 }
    );
  }
}
