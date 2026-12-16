// api/khgt.js
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Ganti default URL di bawah dengan Base URL API KHGT kamu jika tidak memakai ENV
  const BASE_URL = process.env.KHGT_API_BASE || 'https://api-khgt.example.com';
  const { endpoint, ...queryParams } = req.query;

  if (!endpoint) {
    return res.status(400).json({ success: false, message: 'Parameter endpoint wajib diisi' });
  }

  try {
    const searchParams = new URLSearchParams(queryParams).toString();
    const targetUrl = `${BASE_URL}${endpoint}${searchParams ? `?${searchParams}` : ''}`;

    const fetchOptions = {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    };

    if (req.method === 'POST' && req.body) {
      fetchOptions.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }

    const response = await fetch(targetUrl, fetchOptions);
    const data = await response.json();

    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(response.status).json(data);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menghubungi API KHGT',
      error: error.message
    });
  }
}
