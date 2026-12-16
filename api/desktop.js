// api/desktop.js
export default async function handler(req, res) {
  const BASE_URL = process.env.KHGT_API_BASE || 'https://api-khgt.example.com';
  
  const lat = parseFloat(req.query.lat) || -7.7956;
  const lon = parseFloat(req.query.lon) || 110.3695;
  
  const now = new Date(Date.now() + 7 * 3600 * 1000);
  const dateStr = req.query.date || now.toISOString().split('T')[0];
  const year = parseInt(dateStr.split('-')[0], 10);
  const month = parseInt(dateStr.split('-')[1], 10) - 1;
  const day = parseInt(dateStr.split('-')[2], 10);

  try {
    const [todayRes, scheduleRes, yearRes] = await Promise.all([
      fetch(`${BASE_URL}/api/calendar/today?date=${dateStr}`).then(r => r.json()),
      fetch(`${BASE_URL}/api/sholat/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude: lat, longitude: lon, date: dateStr, mode: 'daily' })
      }).then(r => r.json()),
      fetch(`${BASE_URL}/api/calendar/${year}?type=masehi`).then(r => r.json())
    ]);

    let pasaran = '-';
    if (yearRes?.data) {
      for (const m of yearRes.data) {
        const found = m.days?.find(
          d => d.gregorian_date === day && d.gregorian_month === month && d.gregorian_year === year
        );
        if (found?.pasaran) {
          pasaran = found.pasaran;
          break;
        }
      }
    }

    const sched = scheduleRes?.data?.schedules?.[0] || {};
    const today = todayRes?.data || {};

    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json({
      date: dateStr,
      masehi: today.masehi_formatted || dateStr,
      hijriah: today.hijri_formatted || sched.hijri || '-',
      pasaran: pasaran,
      timezone: scheduleRes?.data?.timezone || 7,
      elevation: scheduleRes?.data?.elevation || 0,
      imsak: sched.imsak || '--:--',
      subuh: sched.subuh || '--:--',
      terbit: sched.terbit || '--:--',
      dhuha: sched.dhuha || '--:--',
      dzuhur: sched.dzuhur || '--:--',
      ashar: sched.ashar || '--:--',
      maghrib: sched.maghrib || '--:--',
      isya: sched.isya || '--:--'
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
