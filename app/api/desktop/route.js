import { NextResponse } from 'next/server';

const BASE_URL = (process.env.KHGT_API_BASE || 'https://api-khgt.muhammadiyah.or.id').replace(/\/$/, '');

function extractPrayerObject(raw) {
  if (!raw) return {};
  const candidates = [
    raw?.data?.schedules?.[0]?.times,
    raw?.data?.schedules?.[0]?.schedule,
    raw?.data?.schedules?.[0],
    raw?.data?.schedule,
    raw?.data?.times,
    raw?.data?.[0],
    raw?.data,
    raw,
  ];
  for (const c of candidates) {
    if (c && typeof c === 'object' && (c.subuh || c.fajr || c.dzuhur || c.dhuhr)) {
      const clean = (v) => (typeof v === 'string' ? v.slice(0, 5) : '--:--');
      return {
        imsak: clean(c.imsak),
        subuh: clean(c.subuh || c.fajr),
        terbit: clean(c.terbit || c.sunrise || c.syuruq),
        dhuha: clean(c.dhuha || c.duha),
        dzuhur: clean(c.dzuhur || c.dhuhr || c.zuhur),
        ashar: clean(c.ashar || c.asr),
        maghrib: clean(c.maghrib),
        isya: clean(c.isya || c.isha),
      };
    }
  }
  return {};
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const lat = parseFloat(searchParams.get('lat')) || -7.7956;
  const lon = parseFloat(searchParams.get('lon') || searchParams.get('lng')) || 110.3695;

  const nowWIB = new Date(Date.now() + 7 * 3600 * 1000);
  const dateStr = searchParams.get('date') || nowWIB.toISOString().split('T')[0];

  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10) - 1;
  const day = parseInt(dayStr, 10);

  try {
    const [todayRes, schedulesGetRes, yearRes, prevYearRes] = await Promise.all([
      fetch(`${BASE_URL}/api/calendar/today?date=${dateStr}`).then((r) => r.json()),
      fetch(
        `${BASE_URL}/api/schedules?lat=${lat}&lng=${lon}&start_date=${dateStr}&end_date=${dateStr}`,
        { headers: { Accept: 'application/json' } }
      )
        .then((r) => r.json())
        .catch(() => null),
      fetch(`${BASE_URL}/api/calendar/${year}?type=masehi`).then((r) => r.json()),
      month === 0
        ? fetch(`${BASE_URL}/api/calendar/${year - 1}?type=masehi`).then((r) => r.json())
        : Promise.resolve(null),
    ]);

    let times = extractPrayerObject(schedulesGetRes);
    let metaSource = schedulesGetRes?.data || {};

    if (!times.subuh || times.subuh === '--:--') {
      const postRes = await fetch(`${BASE_URL}/api/sholat/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ lat, lng: lon, latitude: lat, longitude: lon, date: dateStr, mode: 'daily' }),
      })
        .then((r) => r.json())
        .catch(() => null);
      times = extractPrayerObject(postRes);
      if (postRes?.data) metaSource = postRes.data;
    }

    let pasaran = '-';
    const combinedMonths = [
      ...(Array.isArray(prevYearRes?.data) ? prevYearRes.data : []),
      ...(Array.isArray(yearRes?.data) ? yearRes.data : []),
    ];

    for (const m of combinedMonths) {
      const found = m.days?.find(
        (d) => d && d.gregorian_date === day && d.gregorian_month === month && d.gregorian_year === year
      );
      if (found?.pasaran) {
        pasaran = found.pasaran;
        break;
      }
    }

    const today = todayRes?.data || {};

    return NextResponse.json(
      {
        date: dateStr,
        masehi: today.masehi_formatted || dateStr,
        hijriah: today.hijri_formatted || '-',
        pasaran,
        timezone: metaSource?.timezone ?? 7,
        elevation: metaSource?.elevation ?? 0,
        imsak: times.imsak || '--:--',
        subuh: times.subuh || '--:--',
        terbit: times.terbit || '--:--',
        dhuha: times.dhuha || '--:--',
        dzuhur: times.dzuhur || '--:--',
        ashar: times.ashar || '--:--',
        maghrib: times.maghrib || '--:--',
        isya: times.isya || '--:--',
      },
      {
        headers: {
          'Cache-Control': 's-maxage=1800, stale-while-revalidate=3600',
        },
      }
    );
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
