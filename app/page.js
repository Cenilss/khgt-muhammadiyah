'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const HIJRI_MONTH_NAMES_ID = [
  'Muharam', 'Safar', 'Rabiul Awal', 'Rabiul Akhir',
  'Jumadil Awal', 'Jumadil Akhir', 'Rajab', 'Syaban',
  'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah',
];

const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const SHORT_DAYS_ID = ['AH', 'SN', 'SL', 'RB', 'KM', 'JM', 'SB'];

const PRAYER_ITEMS = [
  { key: 'imsak', name: 'Imsak' },
  { key: 'subuh', name: 'Subuh' },
  { key: 'terbit', name: 'Terbit' },
  { key: 'dhuha', name: 'Dhuha' },
  { key: 'dzuhur', name: 'Dzuhur' },
  { key: 'ashar', name: 'Ashar' },
  { key: 'maghrib', name: 'Maghrib' },
  { key: 'isya', name: 'Isya' },
];

function toArabicDigits(num) {
  if (num === null || num === undefined || num === '') return '';
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => map[Number(d)]);
}

function getLocalDateString(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(dateObj, delta) {
  const copy = new Date(dateObj);
  copy.setDate(copy.getDate() + delta);
  return copy;
}

function startOfDay(dateObj) {
  return new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
}

function diffInDays(targetDate, baseDate) {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((startOfDay(targetDate) - startOfDay(baseDate)) / msPerDay);
}

function parseTimeToSeconds(timeStr) {
  if (!timeStr || timeStr === '--:--' || !timeStr.includes(':')) return null;
  const [hh, mm] = timeStr.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
  return hh * 3600 + mm * 60;
}

function secondsToClockStr(sec) {
  const totalMin = Math.floor(sec / 60) % (24 * 60);
  const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatCountdown(diffSec) {
  const safe = Math.max(0, Math.floor(diffSec));
  const h = String(Math.floor(safe / 3600)).padStart(2, '0');
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `-${h}:${m}:${s}`;
}

function evaluatePrayerStatus(now, todaySched, tomorrowSched) {
  if (!todaySched) {
    return {
      activeKey: '',
      isInPrayerWindow: false,
      topTag: 'STATUS WAKTU SHOLAT',
      topTitle: 'Memuat jadwal...',
      topSub: '',
      nextKey: '',
      nextHeading: 'MENUJU WAKTU SHOLAT',
      nextName: '-',
      nextTime: '--:--',
      countdown: '-00:00:00',
    };
  }

  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const imsakSec = parseTimeToSeconds(todaySched.imsak);
  const subuhSec = parseTimeToSeconds(todaySched.subuh);
  const terbitSec = parseTimeToSeconds(todaySched.terbit);
  const dhuhaSec = parseTimeToSeconds(todaySched.dhuha);
  const dhuhaEndSec = dhuhaSec !== null ? dhuhaSec + 2 * 3600 : null;
  const dzuhurSec = parseTimeToSeconds(todaySched.dzuhur);
  const asharSec = parseTimeToSeconds(todaySched.ashar);
  const maghribSec = parseTimeToSeconds(todaySched.maghrib);
  const isyaSec = parseTimeToSeconds(todaySched.isya);

  let activeState = {
    activeKey: '',
    isInPrayerWindow: false,
    topTag: 'DI LUAR WAKTU SHOLAT',
    topTitle: 'Menanti Waktu Sholat',
    topSub: '',
  };

  if (subuhSec !== null && nowSec < subuhSec) {
    activeState = {
      activeKey: 'isya',
      isInPrayerWindow: true,
      topTag: 'SUDAH MEMASUKI WAKTU SHOLAT',
      topTitle: "Sholat Isya'",
      topSub: `Berakhir saat Subuh (${todaySched.subuh})`,
    };
  } else if (subuhSec !== null && terbitSec !== null && nowSec >= subuhSec && nowSec < terbitSec) {
    activeState = {
      activeKey: 'subuh',
      isInPrayerWindow: true,
      topTag: 'SUDAH MEMASUKI WAKTU SHOLAT',
      topTitle: 'Sholat Subuh',
      topSub: `Berakhir saat Terbit (${todaySched.terbit})`,
    };
  } else if (terbitSec !== null && dhuhaSec !== null && nowSec >= terbitSec && nowSec < dhuhaSec) {
    activeState = {
      activeKey: '',
      isInPrayerWindow: false,
      topTag: 'WAKTU TERBIT (BUKAN WAKTU SHOLAT)',
      topTitle: 'Syuruq / Matahari Terbit',
      topSub: `Terbit pukul ${todaySched.terbit}`,
    };
  } else if (dhuhaSec !== null && dhuhaEndSec !== null && nowSec >= dhuhaSec && nowSec < dhuhaEndSec) {
    activeState = {
      activeKey: 'dhuha',
      isInPrayerWindow: true,
      topTag: 'SUDAH MEMASUKI WAKTU SHOLAT',
      topTitle: 'Sholat Sunnah Dhuha',
      topSub: `Berakhir pukul ${secondsToClockStr(dhuhaEndSec)} (2 jam)`,
    };
  } else if (dhuhaEndSec !== null && dzuhurSec !== null && nowSec >= dhuhaEndSec && nowSec < dzuhurSec) {
    activeState = {
      activeKey: '',
      isInPrayerWindow: false,
      topTag: 'DI LUAR WAKTU SHOLAT',
      topTitle: 'Waktu Dhuha Telah Berakhir',
      topSub: 'Menanti masuknya waktu Dzuhur',
    };
  } else if (dzuhurSec !== null && asharSec !== null && nowSec >= dzuhurSec && nowSec < asharSec) {
    activeState = {
      activeKey: 'dzuhur',
      isInPrayerWindow: true,
      topTag: 'SUDAH MEMASUKI WAKTU SHOLAT',
      topTitle: 'Sholat Dzuhur',
      topSub: `Berakhir saat Ashar (${todaySched.ashar})`,
    };
  } else if (asharSec !== null && maghribSec !== null && nowSec >= asharSec && nowSec < maghribSec) {
    activeState = {
      activeKey: 'ashar',
      isInPrayerWindow: true,
      topTag: 'SUDAH MEMASUKI WAKTU SHOLAT',
      topTitle: 'Sholat Ashar',
      topSub: `Berakhir saat Maghrib (${todaySched.maghrib})`,
    };
  } else if (maghribSec !== null && isyaSec !== null && nowSec >= maghribSec && nowSec < isyaSec) {
    activeState = {
      activeKey: 'maghrib',
      isInPrayerWindow: true,
      topTag: 'SUDAH MEMASUKI WAKTU SHOLAT',
      topTitle: 'Sholat Maghrib',
      topSub: `Berakhir saat Isya' (${todaySched.isya})`,
    };
  } else if (isyaSec !== null && nowSec >= isyaSec) {
    const nextSubuhStr = tomorrowSched?.subuh || todaySched.subuh || '--:--';
    activeState = {
      activeKey: 'isya',
      isInPrayerWindow: true,
      topTag: 'SUDAH MEMASUKI WAKTU SHOLAT',
      topTitle: "Sholat Isya'",
      topSub: `Berakhir saat Subuh (${nextSubuhStr})`,
    };
  }

  let nextState = {
    nextKey: '',
    nextHeading: 'MENUJU WAKTU SHOLAT',
    nextName: '-',
    nextTime: '--:--',
    countdown: '-00:00:00',
  };

  if (imsakSec !== null && nowSec < imsakSec) {
    nextState = {
      nextKey: 'imsak',
      nextHeading: 'MENUJU WAKTU IMSAK',
      nextName: 'Imsak',
      nextTime: todaySched.imsak,
      countdown: formatCountdown(imsakSec - nowSec),
    };
  } else if (subuhSec !== null && nowSec < subuhSec) {
    nextState = {
      nextKey: 'subuh',
      nextHeading: 'MENUJU WAKTU SHOLAT',
      nextName: 'Subuh',
      nextTime: todaySched.subuh,
      countdown: formatCountdown(subuhSec - nowSec),
    };
  } else if (dhuhaSec !== null && nowSec < dhuhaSec) {
    nextState = {
      nextKey: 'dhuha',
      nextHeading: 'MENUJU WAKTU SHOLAT SUNNAH',
      nextName: 'Dhuha',
      nextTime: todaySched.dhuha,
      countdown: formatCountdown(dhuhaSec - nowSec),
    };
  } else if (dzuhurSec !== null && nowSec < dzuhurSec) {
    nextState = {
      nextKey: 'dzuhur',
      nextHeading: 'MENUJU WAKTU SHOLAT',
      nextName: 'Dzuhur',
      nextTime: todaySched.dzuhur,
      countdown: formatCountdown(dzuhurSec - nowSec),
    };
  } else if (asharSec !== null && nowSec < asharSec) {
    nextState = {
      nextKey: 'ashar',
      nextHeading: 'MENUJU WAKTU SHOLAT',
      nextName: 'Ashar',
      nextTime: todaySched.ashar,
      countdown: formatCountdown(asharSec - nowSec),
    };
  } else if (maghribSec !== null && nowSec < maghribSec) {
    nextState = {
      nextKey: 'maghrib',
      nextHeading: 'MENUJU WAKTU SHOLAT',
      nextName: 'Maghrib',
      nextTime: todaySched.maghrib,
      countdown: formatCountdown(maghribSec - nowSec),
    };
  } else if (isyaSec !== null && nowSec < isyaSec) {
    nextState = {
      nextKey: 'isya',
      nextHeading: 'MENUJU WAKTU SHOLAT',
      nextName: "Isya'",
      nextTime: todaySched.isya,
      countdown: formatCountdown(isyaSec - nowSec),
    };
  } else {
    const targetTomorrow = tomorrowSched || todaySched;
    const tomImsakSec = parseTimeToSeconds(targetTomorrow.imsak);
    const tomSubuhSec = parseTimeToSeconds(targetTomorrow.subuh);

    if (tomImsakSec !== null) {
      nextState = {
        nextKey: 'imsak',
        nextHeading: 'MENUJU WAKTU IMSAK',
        nextName: 'Imsak (Besok)',
        nextTime: targetTomorrow.imsak,
        countdown: formatCountdown(24 * 3600 - nowSec + tomImsakSec),
      };
    } else if (tomSubuhSec !== null) {
      nextState = {
        nextKey: 'subuh',
        nextHeading: 'MENUJU WAKTU SHOLAT',
        nextName: 'Subuh (Besok)',
        nextTime: targetTomorrow.subuh,
        countdown: formatCountdown(24 * 3600 - nowSec + tomSubuhSec),
      };
    }
  }

  return { ...activeState, ...nextState };
}

function extractScheduleMap(raw) {
  const map = {};
  let elevation = null;

  if (!raw) return { map, elevation };

  elevation = raw?.data?.elevation ?? raw?.elevation ?? null;

  const list =
    raw?.data?.schedules ||
    (Array.isArray(raw?.data) ? raw.data : null) ||
    (Array.isArray(raw) ? raw : null);

  const normalizeEntry = (entry) => {
    if (!entry || typeof entry !== 'object') return null;
    const t = entry.times || entry.schedule || entry;
    if (!(t.subuh || t.fajr || t.dzuhur || t.dhuhr)) return null;
    const clean = (val) => (typeof val === 'string' ? val.slice(0, 5) : '--:--');
    return {
      imsak: clean(t.imsak),
      subuh: clean(t.subuh || t.fajr),
      terbit: clean(t.terbit || t.sunrise || t.syuruq),
      dhuha: clean(t.dhuha || t.duha),
      dzuhur: clean(t.dzuhur || t.dhuhr || t.zuhur),
      ashar: clean(t.ashar || t.asr),
      maghrib: clean(t.maghrib),
      isya: clean(t.isya || t.isha),
    };
  };

  if (Array.isArray(list)) {
    list.forEach((item) => {
      const dateKey = (item?.date || item?.gregorian_date_str || item?.tanggal || '').slice(0, 10);
      const norm = normalizeEntry(item);
      if (dateKey && norm) {
        map[dateKey] = norm;
      }
      if (elevation === null && item?.elevation !== undefined) {
        elevation = item.elevation;
      }
    });
  } else {
    const single = normalizeEntry(raw?.data || raw);
    if (single) {
      map['single'] = single;
    }
  }

  return { map, elevation };
}

function normalizeHijriMonthNum(hMonthObj, dayObj) {
  const idx = dayObj?.hijri_month ?? hMonthObj?.month ?? hMonthObj?.hijri_month;
  if (typeof idx === 'number') {
    if (idx >= 1 && idx <= 12) return idx;
    if (idx === 0) return 1;
  }
  const rawName = (
    dayObj?.hijri_month_name ||
    dayObj?.month_name ||
    hMonthObj?.month_name ||
    hMonthObj?.hijri_month_name ||
    hMonthObj?.name ||
    ''
  )
    .toLowerCase()
    .replace(/[^a-z]/g, '');

  if (rawName.includes('muhar')) return 1;
  if (rawName.includes('safar') || rawName.includes('shafar')) return 2;
  if (rawName.includes('rabiulawal') || rawName.includes('rabialawwal')) return 3;
  if (rawName.includes('rabiulakhir') || rawName.includes('rabialakhir')) return 4;
  if (rawName.includes('jumadilawal') || rawName.includes('jumadalawwal')) return 5;
  if (rawName.includes('jumadilakhir') || rawName.includes('jumadalakhir')) return 6;
  if (rawName.includes('rajab')) return 7;
  if (rawName.includes('syaban') || rawName.includes('shaban')) return 8;
  if (rawName.includes('ramad')) return 9;
  if (rawName.includes('syawal') || rawName.includes('shawwal')) return 10;
  if (rawName.includes('zulkaidah') || rawName.includes('dzulqadah') || rawName.includes('dhulqadah')) return 11;
  if (rawName.includes('zulhijah') || rawName.includes('dzulhijjah') || rawName.includes('dhulhijjah')) return 12;
  return null;
}

function resolveHijriMonthName(hMonthObj, dayObj) {
  const rawName =
    hMonthObj?.month_name ||
    hMonthObj?.hijri_month_name ||
    hMonthObj?.name ||
    hMonthObj?.title ||
    dayObj?.hijri_month_name ||
    dayObj?.month_name;
  if (rawName && typeof rawName === 'string') return rawName;

  const mNum = normalizeHijriMonthNum(hMonthObj, dayObj);
  if (mNum && mNum >= 1 && mNum <= 12) return HIJRI_MONTH_NAMES_ID[mNum - 1];
  return '';
}

/**
 * Klasifikasi Hari Besar Islam & Puasa Sunnah berdasarkan tanggal Hijriah KHGT & hari Masehi.
 * Mengembalikan daftar agenda pada tanggal tersebut beserta tipe ('major' | 'sunnah' | 'forbidden').
 */
function getIslamicEventsForDay(hijriMonthNum, hijriDate, gregorianYear, gregorianMonth, gregorianDate) {
  const events = [];
  if (!hijriMonthNum || !hijriDate) return events;

  const dObj = new Date(gregorianYear, gregorianMonth, gregorianDate);
  const dow = dObj.getDay(); // 0 = Ahad, 1 = Senin, 4 = Kamis

  // 1. Hari Besar Islam Utama
  if (hijriMonthNum === 1 && hijriDate === 1) {
    events.push({ title: 'Tahun Baru Islam 1 Muharam', type: 'major', short: '1 Muharam' });
  }
  if (hijriMonthNum === 3 && hijriDate === 12) {
    events.push({ title: 'Maulid Nabi Muhammad SAW', type: 'major', short: 'Maulid Nabi' });
  }
  if (hijriMonthNum === 7 && hijriDate === 27) {
    events.push({ title: "Isra' Mi'raj Nabi Muhammad SAW", type: 'major', short: "Isra' Mi'raj" });
  }
  if (hijriMonthNum === 8 && hijriDate === 15) {
    events.push({ title: 'Nisfu Syaban', type: 'major', short: 'Nisfu Syaban' });
  }
  if (hijriMonthNum === 9 && hijriDate === 1) {
    events.push({ title: 'Awal Ramadan (Puasa Wajib)', type: 'major', short: '1 Ramadan' });
  }
  if (hijriMonthNum === 9 && hijriDate === 17) {
    events.push({ title: "Nuzulul Qur'an", type: 'major', short: "Nuzulul Qur'an" });
  }
  if (hijriMonthNum === 10 && hijriDate === 1) {
    events.push({ title: 'Hari Raya Idul Fitri', type: 'major', short: 'Idul Fitri' });
  }
  if (hijriMonthNum === 12 && hijriDate === 10) {
    events.push({ title: 'Hari Raya Idul Adha', type: 'major', short: 'Idul Adha' });
  }

  // 2. Hari Tasyrik (Haram berpuasa: 11, 12, 13 Zulhijah)
  const isEidOrTasyrik =
    (hijriMonthNum === 10 && hijriDate === 1) ||
    (hijriMonthNum === 12 && hijriDate >= 10 && hijriDate <= 13);

  if (hijriMonthNum === 12 && hijriDate >= 11 && hijriDate <= 13) {
    events.push({ title: 'Hari Tasyrik (Haram Berpuasa)', type: 'forbidden', short: 'Tasyrik' });
  }

  // 3. Puasa Sunnah Tahunan Spesifik
  if (hijriMonthNum === 1 && hijriDate === 9) {
    events.push({ title: 'Puasa Sunnah Tasua', type: 'sunnah', short: 'Puasa Tasua' });
  }
  if (hijriMonthNum === 1 && hijriDate === 10) {
    events.push({ title: 'Puasa Sunnah Asyura', type: 'sunnah', short: 'Puasa Asyura' });
  }
  if (hijriMonthNum === 12 && hijriDate === 9) {
    events.push({ title: 'Puasa Sunnah Arafah', type: 'sunnah', short: 'Puasa Arafah' });
  }

  // 4. Puasa Sunnah Bulanan & Mingguan (di luar Ramadan, Idul Fitri, Idul Adha, & Hari Tasyrik)
  if (hijriMonthNum !== 9 && !isEidOrTasyrik) {
    // Ayyamul Bidh (13, 14, 15 Hijriah; kecuali 13 Zulhijah yang masuk Tasyrik)
    if (hijriDate >= 13 && hijriDate <= 15) {
      events.push({ title: 'Puasa Sunnah Ayyamul Bidh', type: 'sunnah', short: 'Ayyamul Bidh' });
    }
    // Puasa Senin & Kamis
    if (dow === 1) {
      events.push({ title: 'Puasa Sunnah Senin', type: 'sunnah', short: 'Puasa Senin' });
    } else if (dow === 4) {
      events.push({ title: 'Puasa Sunnah Kamis', type: 'sunnah', short: 'Puasa Kamis' });
    }
  }

  return events;
}

export default function HomePage() {
  const [isDark, setIsDark] = useState(true);
  const [location, setLocation] = useState({
    lat: -7.7956,
    lon: 110.3695,
    cityName: 'Mendeteksi lokasi...',
    elevation: '-',
  });
  const [tzInfo, setTzInfo] = useState({ name: 'Asia/Jakarta', badge: 'UTC+7' });
  const [clockStr, setClockStr] = useState('00:00:00');
  const [hijriToday, setHijriToday] = useState('Memuat Hijriah...');
  const [masehiPasaranToday, setMasehiPasaranToday] = useState('Memuat Masehi & Pasaran...');

  // Jadwal Sholat: simpan rentang -2 hari s.d. +5 hari + offset pilihan user (-2..+5)
  const [prayerOffset, setPrayerOffset] = useState(0);
  const [scheduleRangeMap, setScheduleRangeMap] = useState({});
  const [prayerStatus, setPrayerStatus] = useState(() => evaluatePrayerStatus(new Date(), null, null));

  // Navigasi Kalender Masehi (default selalu bulan & tahun hari ini)
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());

  // Navigasi Kalender Hijriah (auto-sinkron ke bulan Hijriah hari ini)
  const [hijriViewIndex, setHijriViewIndex] = useState(null);
  const hijriInitializedRef = useRef(false);

  const [yearCache, setYearCache] = useState({});
  const lastDateRef = useRef('');

  useEffect(() => {
    const html = document.documentElement;
    if (isDark) html.classList.add('dark');
    else html.classList.remove('dark');
  }, [isDark]);

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
    const offsetMin = -new Date().getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const absH = Math.floor(Math.abs(offsetMin) / 60);
    setTzInfo({ name: tz, badge: `UTC${sign}${absH}` });
  }, []);

  const fetchTodayHeader = useCallback(async () => {
    const dateStr = getLocalDateString();
    try {
      const res = await fetch(`/api/khgt?endpoint=/api/calendar/today&date=${dateStr}`).then((r) => r.json());
      if (res?.data?.hijri_formatted) {
        setHijriToday(res.data.hijri_formatted);
      }
    } catch (err) {
      console.error('Gagal memuat tanggal hari ini:', err);
    }
  }, []);

  const fetchPrayerRange = useCallback(async (lat, lon) => {
    const today = new Date();
    const startStr = getLocalDateString(addDays(today, -2));
    const endStr = getLocalDateString(addDays(today, 5));
    const todayStr = getLocalDateString(today);

    try {
      const rangeRes = await fetch(
        `/api/khgt?endpoint=/api/schedules&lat=${lat}&lng=${lon}&start_date=${startStr}&end_date=${endStr}`
      )
        .then((r) => r.json())
        .catch(() => null);

      const { map: parsedMap, elevation } = extractScheduleMap(rangeRes);

      if (elevation !== null && elevation !== undefined) {
        setLocation((prev) => ({ ...prev, elevation }));
      }

      if (Object.keys(parsedMap).length > 0 && !parsedMap.single) {
        setScheduleRangeMap(parsedMap);
        return;
      }

      const offsets = [-2, -1, 0, 1, 2, 3, 4, 5];
      const fallbackMap = {};
      await Promise.all(
        offsets.map(async (off) => {
          const dStr = getLocalDateString(addDays(today, off));
          const res = await fetch('/api/khgt?endpoint=/api/sholat/schedule', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lat, lng: lon, date: dStr, mode: 'daily' }),
          })
            .then((r) => r.json())
            .catch(() => null);
          const { map: m } = extractScheduleMap(res);
          const entry = m[dStr] || m.single;
          if (entry) fallbackMap[dStr] = entry;
        })
      );

      if (Object.keys(fallbackMap).length > 0) {
        setScheduleRangeMap(fallbackMap);
      } else if (parsedMap.single) {
        setScheduleRangeMap({ [todayStr]: parsedMap.single });
      }
    } catch (err) {
      console.error('Gagal memuat jadwal sholat:', err);
    }
  }, []);

  const detectLocation = useCallback(
    async (forceGPS = false) => {
      let currentLat = -7.7956;
      let currentLon = 110.3695;
      let currentCity = 'Yogyakarta (Default)';

      const saved = typeof window !== 'undefined' ? localStorage.getItem('khgt_user_loc') : null;
      if (saved && !forceGPS) {
        const parsed = JSON.parse(saved);
        currentLat = parsed.lat;
        currentLon = parsed.lon;
        currentCity = parsed.cityName;
        setLocation((prev) => ({ ...prev, lat: currentLat, lon: currentLon, cityName: currentCity }));
        fetchPrayerRange(currentLat, currentLon);
      }

      if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const lat = Number(pos.coords.latitude.toFixed(4));
            const lon = Number(pos.coords.longitude.toFixed(4));
            let cityName = 'Lokasi Perangkat';
            try {
              const geo = await fetch(
                `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=id`
              ).then((r) => r.json());
              cityName = [geo.locality || geo.city, geo.principalSubdivision].filter(Boolean).join(', ') || cityName;
            } catch {}

            localStorage.setItem('khgt_user_loc', JSON.stringify({ lat, lon, cityName }));
            setLocation((prev) => ({ ...prev, lat, lon, cityName }));
            fetchPrayerRange(lat, lon);
          },
          async () => {
            if (!saved) {
              try {
                const ip = await fetch('https://ipapi.co/json/').then((r) => r.json());
                if (ip.latitude && ip.longitude) {
                  currentLat = ip.latitude;
                  currentLon = ip.longitude;
                  currentCity = `${ip.city}, ${ip.region}`;
                }
              } catch {}
              setLocation((prev) => ({ ...prev, lat: currentLat, lon: currentLon, cityName: currentCity }));
              fetchPrayerRange(currentLat, currentLon);
            }
          },
          { timeout: 8000 }
        );
      } else {
        setLocation((prev) => ({ ...prev, lat: currentLat, lon: currentLon, cityName: currentCity }));
        fetchPrayerRange(currentLat, currentLon);
      }
    },
    [fetchPrayerRange]
  );

  // Fetch tahun aktif + tahun sebelumnya + tahun berikutnya
  useEffect(() => {
    const yearsToLoad = [viewYear - 1, viewYear, viewYear + 1];
    yearsToLoad.forEach((yr) => {
      if (yearCache[yr] || yr < 1900) return;
      fetch(`/api/khgt?endpoint=/api/calendar/${yr}&type=masehi`)
        .then((r) => r.json())
        .then((res) => {
          if (Array.isArray(res?.data)) {
            setYearCache((prev) => ({ ...prev, [yr]: res.data }));
          }
        })
        .catch(() => {});
    });
  }, [viewYear, yearCache]);

  // Gabungkan seluruh hari valid dari cache tahunan ke peta tanggal Masehi & daftar bulan Hijriah
  const { gregorianMap, hijriMonthsList } = useMemo(() => {
    const gMap = {};
    const hList = [];
    const seenHijriKeys = new Set();

    const sortedYears = Object.keys(yearCache)
      .map(Number)
      .sort((a, b) => a - b);

    sortedYears.forEach((yr) => {
      const monthsArr = yearCache[yr];
      if (!Array.isArray(monthsArr)) return;

      monthsArr.forEach((hMonth, mIdx) => {
        const validDays = (hMonth.days || []).filter(Boolean);
        if (validDays.length === 0) return;

        const firstValid = validDays[0];
        const hMonthName = resolveHijriMonthName(hMonth, firstValid);
        const hMonthNum = normalizeHijriMonthNum(hMonth, firstValid);
        const hYear = hMonth.hijri_year || hMonth.year || firstValid.hijri_year || '';
        const uniqueKey = `${hYear}-${hMonthName || mIdx}-${firstValid.gregorian_year}-${firstValid.gregorian_month}-${firstValid.gregorian_date}`;

        validDays.forEach((d) => {
          const key = `${d.gregorian_year}-${d.gregorian_month}-${d.gregorian_date}`;
          const resolvedMonthNum = normalizeHijriMonthNum(hMonth, d) || hMonthNum;
          const resolvedMonthName = resolveHijriMonthName(hMonth, d) || hMonthName;
          const events = getIslamicEventsForDay(
            resolvedMonthNum,
            d.hijri_date,
            d.gregorian_year,
            d.gregorian_month,
            d.gregorian_date
          );

          gMap[key] = {
            ...d,
            resolvedHijriMonth: resolvedMonthName,
            resolvedHijriMonthNum: resolvedMonthNum,
            resolvedHijriYear: d.hijri_year || hYear,
            events,
          };
        });

        if (!seenHijriKeys.has(uniqueKey)) {
          seenHijriKeys.add(uniqueKey);
          hList.push({
            key: uniqueKey,
            monthName: hMonthName || 'Bulan Hijriah',
            monthNum: hMonthNum,
            hijriYear: hYear,
            days: validDays,
          });
        }
      });
    });

    return { gregorianMap: gMap, hijriMonthsList: hList };
  }, [yearCache]);

  // --- HITUNG COUNTDOWN RAMADAN & COUNTDOWN H-5 HARI BESAR / PUASA SUNNAH ---
  const { ramadanCountdown, upcomingEventsH5 } = useMemo(() => {
    const now = new Date();
    const todayStart = startOfDay(now);

    const allDays = Object.values(gregorianMap)
      .map((item) => ({
        ...item,
        dateObj: new Date(item.gregorian_year, item.gregorian_month, item.gregorian_date),
      }))
      .sort((a, b) => a.dateObj - b.dateObj);

    if (allDays.length === 0) {
      return { ramadanCountdown: null, upcomingEventsH5: [] };
    }

    // 1. Countdown menuju 1 Ramadan terdekat (atau status sedang berada di bulan Ramadan)
    const todayItem = gregorianMap[`${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`];
    let ramadanInfo = null;

    if (todayItem?.resolvedHijriMonthNum === 9) {
      ramadanInfo = {
        isOngoing: true,
        hijriYear: todayItem.resolvedHijriYear,
        hijriDate: todayItem.hijri_date,
        label: `Hari ke-${todayItem.hijri_date} Ramadan ${todayItem.resolvedHijriYear} H`,
      };
    } else {
      const nextRamadanStart = allDays.find(
        (d) => d.resolvedHijriMonthNum === 9 && d.hijri_date === 1 && diffInDays(d.dateObj, todayStart) >= 0
      );
      if (nextRamadanStart) {
        const daysLeft = diffInDays(nextRamadanStart.dateObj, todayStart);
        ramadanInfo = {
          isOngoing: false,
          daysLeft,
          hijriYear: nextRamadanStart.resolvedHijriYear,
          dateFormatted: `${nextRamadanStart.gregorian_date} ${MONTH_NAMES_ID[nextRamadanStart.gregorian_month]} ${nextRamadanStart.gregorian_year}`,
          badge: daysLeft === 0 ? 'HARI H' : `H-${daysLeft}`,
        };
      }
    }

    // 2. Countdown H-5 (0 <= selisih hari <= 5) untuk Hari Besar Islam & Puasa Sunnah
    const h5Items = [];
    allDays.forEach((d) => {
      const delta = diffInDays(d.dateObj, todayStart);
      if (delta < 0 || delta > 5) return;
      if (!Array.isArray(d.events) || d.events.length === 0) return;

      const dayName = DAY_NAMES_ID[d.dateObj.getDay()];
      const dateStr = `${dayName}, ${d.gregorian_date} ${MONTH_NAMES_ID[d.gregorian_month]}`;
      const hijriStr = `${d.hijri_date} ${d.resolvedHijriMonth}`;

      d.events.forEach((ev) => {
        if (ev.type === 'forbidden') return;
        h5Items.push({
          id: `${d.gregorian_year}-${d.gregorian_month}-${d.gregorian_date}-${ev.title}`,
          title: ev.title,
          type: ev.type,
          daysLeft: delta,
          badge: delta === 0 ? 'HARI INI (H)' : `H-${delta}`,
          dateStr,
          hijriStr,
        });
      });
    });

    return { ramadanCountdown: ramadanInfo, upcomingEventsH5: h5Items };
  }, [gregorianMap]);

  // Pastikan default bulan Hijriah langsung mengunci pada bulan yang mengandung hari ini
  useEffect(() => {
    if (hijriInitializedRef.current || hijriMonthsList.length === 0) return;
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();

    const foundIdx = hijriMonthsList.findIndex((hm) =>
      hm.days.some((item) => item.gregorian_year === y && item.gregorian_month === m && item.gregorian_date === d)
    );
    if (foundIdx !== -1) {
      setHijriViewIndex(foundIdx);
      hijriInitializedRef.current = true;
    }
  }, [hijriMonthsList]);

  // Update Masehi + Pasaran Jawa pada Hero Card
  useEffect(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth();
    const d = today.getDate();
    const dayName = DAY_NAMES_ID[today.getDay()];

    const info = gregorianMap[`${y}-${m}-${d}`];
    const pasaran = info?.pasaran ? ` ${info.pasaran}` : '';
    setMasehiPasaranToday(`${dayName}${pasaran}, ${d} ${MONTH_NAMES_ID[m]} ${y}`);
  }, [gregorianMap]);

  // Jadwal sholat hari ini & esok
  const todayStrKey = getLocalDateString();
  const tomorrowStrKey = getLocalDateString(addDays(new Date(), 1));
  const todaySchedule = scheduleRangeMap[todayStrKey] || null;
  const tomorrowSchedule = scheduleRangeMap[tomorrowStrKey] || null;

  const selectedPrayerDateObj = useMemo(() => addDays(new Date(), prayerOffset), [prayerOffset]);
  const selectedPrayerDateStr = getLocalDateString(selectedPrayerDateObj);
  const displayedPrayerSchedule = scheduleRangeMap[selectedPrayerDateStr] || null;

  const selectedPrayerDateLabel = useMemo(() => {
    const dObj = selectedPrayerDateObj;
    const y = dObj.getFullYear();
    const m = dObj.getMonth();
    const d = dObj.getDate();
    const dayName = DAY_NAMES_ID[dObj.getDay()];
    const info = gregorianMap[`${y}-${m}-${d}`];
    const pasaran = info?.pasaran ? ` ${info.pasaran}` : '';
    const tag =
      prayerOffset === 0
        ? 'Hari Ini'
        : prayerOffset > 0
        ? `+${prayerOffset} Hari`
        : `${prayerOffset} Hari`;
    return `${tag} • ${dayName}${pasaran}, ${d} ${MONTH_NAMES_ID[m]} ${y}`;
  }, [selectedPrayerDateObj, prayerOffset, gregorianMap]);

  // Jam Real-time & Evaluasi Status Waktu Sholat Aktif + Countdown
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClockStr(now.toLocaleTimeString('en-GB', { hour12: false }));

      const currentDateStr = getLocalDateString(now);
      if (lastDateRef.current && lastDateRef.current !== currentDateStr) {
        fetchTodayHeader();
        fetchPrayerRange(location.lat, location.lon);
      }
      lastDateRef.current = currentDateStr;

      setPrayerStatus(evaluatePrayerStatus(now, todaySchedule, tomorrowSchedule));
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [todaySchedule, tomorrowSchedule, location.lat, location.lon, fetchTodayHeader, fetchPrayerRange]);

  useEffect(() => {
    fetchTodayHeader();
    detectLocation(false);
  }, [fetchTodayHeader, detectLocation]);

  const todayObj = new Date();

  // --- DATA KALENDER 1: VERSI MASEHI (SELALU 42 SEL = 6 BARIS PENUH) ---
  const masehiCells = useMemo(() => {
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthLastDate = new Date(viewYear, viewMonth, 0).getDate();
    const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
    const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
    const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;

    const cells = [];

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = prevMonthLastDate - i;
      const info = gregorianMap[`${prevYear}-${prevMonth}-${dayNum}`];
      cells.push({
        key: `m-prev-${prevYear}-${prevMonth}-${dayNum}`,
        day: dayNum,
        year: prevYear,
        month: prevMonth,
        isAdjacent: true,
        info,
      });
    }

    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
      const info = gregorianMap[`${viewYear}-${viewMonth}-${dayNum}`];
      cells.push({
        key: `m-curr-${viewYear}-${viewMonth}-${dayNum}`,
        day: dayNum,
        year: viewYear,
        month: viewMonth,
        isAdjacent: false,
        info,
      });
    }

    let nextDayNum = 1;
    while (cells.length < 42) {
      const info = gregorianMap[`${nextYear}-${nextMonth}-${nextDayNum}`];
      cells.push({
        key: `m-next-${nextYear}-${nextMonth}-${nextDayNum}`,
        day: nextDayNum,
        year: nextYear,
        month: nextMonth,
        isAdjacent: true,
        info,
      });
      nextDayNum++;
    }

    return cells;
  }, [viewYear, viewMonth, gregorianMap]);

  const hijriPairsInMasehiView = useMemo(() => {
    const pairs = [];
    const seenHPair = new Set();
    masehiCells.forEach((cell) => {
      if (cell.isAdjacent) return;
      const info = cell.info;
      if (info?.resolvedHijriMonth) {
        const label = `${info.resolvedHijriMonth.toUpperCase()} ${toArabicDigits(info.resolvedHijriYear)} H`.trim();
        if (!seenHPair.has(label)) {
          seenHPair.add(label);
          pairs.push(label);
        }
      }
    });
    return pairs;
  }, [masehiCells]);

  const masehiMonthEventsSummary = useMemo(() => {
    const list = [];
    masehiCells.forEach((cell) => {
      if (cell.isAdjacent || !cell.info?.events?.length) return;
      cell.info.events.forEach((ev) => {
        list.push({
          key: `${cell.key}-${ev.title}`,
          dateLabel: `${cell.day} ${MONTH_NAMES_ID[cell.month].slice(0, 3)} (${cell.info.hijri_date} ${cell.info.resolvedHijriMonth})`,
          title: ev.title,
          type: ev.type,
        });
      });
    });
    return list;
  }, [masehiCells]);

  const changeMasehiMonth = (delta) => {
    let nextM = viewMonth + delta;
    let nextY = viewYear;
    if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    } else if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    }
    setViewMonth(nextM);
    setViewYear(nextY);
  };

  const resetMasehiToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  };

  // --- DATA KALENDER 2: VERSI HIJRIAH (SELALU 42 SEL = 6 BARIS PENUH) ---
  const activeHijriMonth =
    hijriViewIndex !== null && hijriMonthsList[hijriViewIndex] ? hijriMonthsList[hijriViewIndex] : null;

  const hijriCells = useMemo(() => {
    if (!activeHijriMonth || activeHijriMonth.days.length === 0) return [];

    const first = activeHijriMonth.days[0];
    const firstDayIdx = new Date(first.gregorian_year, first.gregorian_month, first.gregorian_date).getDay();

    const prevMonthObj =
      hijriViewIndex !== null && hijriViewIndex > 0 ? hijriMonthsList[hijriViewIndex - 1] : null;
    const nextMonthObj =
      hijriViewIndex !== null && hijriViewIndex < hijriMonthsList.length - 1
        ? hijriMonthsList[hijriViewIndex + 1]
        : null;

    const cells = [];

    for (let i = firstDayIdx; i > 0; i--) {
      const targetDate = addDays(new Date(first.gregorian_year, first.gregorian_month, first.gregorian_date), -i);
      const y = targetDate.getFullYear();
      const m = targetDate.getMonth();
      const d = targetDate.getDate();
      const mapped = gregorianMap[`${y}-${m}-${d}`];
      const fallbackPrevDay = prevMonthObj?.days?.[prevMonthObj.days.length - i];
      const dayData = mapped || fallbackPrevDay || {
        gregorian_year: y,
        gregorian_month: m,
        gregorian_date: d,
        hijri_date: '',
        pasaran: '',
        events: [],
      };
      cells.push({
        key: `h-prev-${y}-${m}-${d}`,
        isAdjacent: true,
        data: dayData,
      });
    }

    activeHijriMonth.days.forEach((d, idx) => {
      const enriched = gregorianMap[`${d.gregorian_year}-${d.gregorian_month}-${d.gregorian_date}`] || d;
      cells.push({
        key: `h-curr-${d.hijri_date}-${idx}`,
        isAdjacent: false,
        data: enriched,
      });
    });

    const last = activeHijriMonth.days[activeHijriMonth.days.length - 1];
    let step = 1;
    while (cells.length < 42) {
      const targetDate = addDays(new Date(last.gregorian_year, last.gregorian_month, last.gregorian_date), step);
      const y = targetDate.getFullYear();
      const m = targetDate.getMonth();
      const d = targetDate.getDate();
      const mapped = gregorianMap[`${y}-${m}-${d}`];
      const fallbackNextDay = nextMonthObj?.days?.[step - 1];
      const dayData = mapped || fallbackNextDay || {
        gregorian_year: y,
        gregorian_month: m,
        gregorian_date: d,
        hijri_date: step,
        pasaran: '',
        events: [],
      };
      cells.push({
        key: `h-next-${y}-${m}-${d}`,
        isAdjacent: true,
        data: dayData,
      });
      step++;
    }

    return cells;
  }, [activeHijriMonth, hijriViewIndex, hijriMonthsList, gregorianMap]);

  const masehiPairsInHijriView = useMemo(() => {
    if (!activeHijriMonth) return [];
    const pairs = [];
    const seen = new Set();
    activeHijriMonth.days.forEach((d) => {
      const label = `${MONTH_NAMES_ID[d.gregorian_month]?.toUpperCase()} ${d.gregorian_year}`;
      if (!seen.has(label)) {
        seen.add(label);
        pairs.push(label);
      }
    });
    return pairs;
  }, [activeHijriMonth]);

  const hijriMonthEventsSummary = useMemo(() => {
    const list = [];
    hijriCells.forEach((cell) => {
      if (cell.isAdjacent || !cell.data?.events?.length) return;
      cell.data.events.forEach((ev) => {
        list.push({
          key: `${cell.key}-${ev.title}`,
          dateLabel: `${cell.data.hijri_date} ${activeHijriMonth?.monthName || ''} (${cell.data.gregorian_date} ${MONTH_NAMES_ID[cell.data.gregorian_month]?.slice(0, 3)})`,
          title: ev.title,
          type: ev.type,
        });
      });
    });
    return list;
  }, [hijriCells, activeHijriMonth]);

  const changeHijriMonth = (delta) => {
    if (hijriViewIndex === null) return;
    const nextIdx = hijriViewIndex + delta;
    if (nextIdx >= 0 && nextIdx < hijriMonthsList.length) {
      setHijriViewIndex(nextIdx);
      const targetFirst = hijriMonthsList[nextIdx]?.days?.[0];
      if (targetFirst && !yearCache[targetFirst.gregorian_year + delta]) {
        setViewYear(targetFirst.gregorian_year);
      }
    }
  };

  const resetHijriToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();
    const foundIdx = hijriMonthsList.findIndex((hm) =>
      hm.days.some((item) => item.gregorian_year === y && item.gregorian_month === m && item.gregorian_date === d)
    );
    if (foundIdx !== -1) setHijriViewIndex(foundIdx);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Top Bar: Lokasi & Toggle Tema */}
      <header className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-semibold text-sm sm:text-base">{location.cityName}</h1>
              <button
                onClick={() => detectLocation(true)}
                title="Perbarui Lokasi GPS"
                className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition"
              >
                Perbarui GPS
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Koordinat: {location.lat}, {location.lon} • Elevasi: {location.elevation} mdpl
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {tzInfo.badge}
          </span>
          <button
            onClick={() => setIsDark((prev) => !prev)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            aria-label="Toggle Theme"
          >
            {isDark ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {/* Hero Section: Jam Real-Time, Tanggal 3-in-1 & Kartu Status + Countdown Sholat */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <span className="inline-block text-xs font-medium uppercase tracking-wider bg-white/15 px-2.5 py-1 rounded-full mb-2">
              Kalender Hijriah Global Tunggal
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{hijriToday}</h2>
            <p className="text-emerald-100 text-sm sm:text-base mt-1 font-medium">{masehiPasaranToday}</p>
          </div>

          <div className="mt-6 pt-4 border-t border-white/15 flex items-baseline justify-between">
            <div className="font-mono text-4xl sm:text-5xl font-bold tracking-tight">{clockStr}</div>
            <div className="text-xs sm:text-sm text-emerald-100 font-mono">{tzInfo.name}</div>
          </div>
        </div>

        {/* Kartu Kanan: Atas = Sudah Memasuki Waktu Sholat | Bawah = Menuju Waktu Berikutnya + Hitung Mundur */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <span
              className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                prayerStatus.isInPrayerWindow
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}
            >
              {prayerStatus.topTag}
            </span>
            <h3 className="text-2xl font-bold mt-2 leading-tight">{prayerStatus.topTitle}</h3>
            {prayerStatus.topSub && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{prayerStatus.topSub}</p>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {prayerStatus.nextHeading}
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-base font-bold text-slate-800 dark:text-slate-100">
                {prayerStatus.nextName}
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Pukul {prayerStatus.nextTime}
              </span>
            </div>
            <div className="font-mono text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-1.5">
              {prayerStatus.countdown}
            </div>
          </div>
        </div>
      </section>

      {/* Banner Countdown Bulan Ramadan & Countdown H-5 Hari Besar Islam / Puasa Sunnah */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Kartu Countdown Ramadan */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              Menuju Bulan Suci
            </span>
            <h3 className="text-lg font-bold">
              {ramadanCountdown?.isOngoing
                ? `Ramadan ${ramadanCountdown.hijriYear} H`
                : ramadanCountdown
                ? `1 Ramadan ${ramadanCountdown.hijriYear} H`
                : 'Ramadan KHGT'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ramadanCountdown?.isOngoing
                ? ramadanCountdown.label
                : ramadanCountdown
                ? `Bertepatan ${ramadanCountdown.dateFormatted}`
                : 'Menghitung kalender KHGT...'}
            </p>
          </div>

          <div className="text-right shrink-0">
            <div className="font-mono text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
              {ramadanCountdown?.isOngoing
                ? `${ramadanCountdown.hijriDate} RMD`
                : ramadanCountdown?.badge || '--'}
            </div>
            {!ramadanCountdown?.isOngoing && ramadanCountdown && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {ramadanCountdown.daysLeft} hari lagi
              </div>
            )}
          </div>
        </div>

        {/* Kartu Pengingat Countdown H-5 Hari Besar Islam & Puasa Sunnah */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm sm:text-base">Pengingat Hari Besar & Puasa Sunnah</h3>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                Muncul H-5
              </span>
            </div>
          </div>

          {upcomingEventsH5.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {upcomingEventsH5.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
                    item.type === 'major'
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : 'border-sky-500/35 bg-sky-500/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold truncate">{item.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.dateStr} • {item.hijriStr}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg ${
                      item.daysLeft === 0
                        ? 'bg-emerald-600 text-white'
                        : item.type === 'major'
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              Tidak ada Hari Besar Islam atau jadwal Puasa Sunnah dalam rentang H-5 ke depan.
            </p>
          )}
        </div>
      </section>

      {/* Grid 8 Waktu Sholat dengan Navigasi -2 Hari s.d. +5 Hari */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-base">Jadwal Sholat</h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">
                KHGT Muhammadiyah
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{selectedPrayerDateLabel}</p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPrayerOffset((prev) => Math.max(-2, prev - 1))}
              disabled={prayerOffset <= -2}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition"
              title="Mundur 1 hari (maksimal -2 hari)"
            >
              &larr; Sebelumnya
            </button>
            <button
              onClick={() => setPrayerOffset(0)}
              disabled={prayerOffset === 0}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 disabled:opacity-50 transition"
            >
              Hari Ini
            </button>
            <button
              onClick={() => setPrayerOffset((prev) => Math.min(5, prev + 1))}
              disabled={prayerOffset >= 5}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition"
              title="Maju 1 hari (maksimal +5 hari)"
            >
              Berikutnya &rarr;
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {PRAYER_ITEMS.map((item) => {
            const isActive = prayerOffset === 0 && prayerStatus.activeKey === item.key;
            const isNext = prayerOffset === 0 && !isActive && prayerStatus.nextKey === item.key;
            return (
              <div
                key={item.key}
                className={`border rounded-xl p-3 text-center transition ${
                  isActive
                    ? 'border-emerald-500 ring-2 ring-emerald-500 bg-emerald-500/15'
                    : isNext
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60'
                }`}
              >
                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{item.name}</div>
                <div className="font-mono text-lg font-bold mt-1">
                  {displayedPrayerSchedule?.[item.key] || '--:--'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Legenda Indikator Kalender */}
      <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-slate-500 dark:text-slate-400 px-1">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
          <span>Hari Besar Islam</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" />
          <span>Puasa Sunnah</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
          <span>Hari Tasyrik (Haram Puasa)</span>
        </div>
      </div>

      {/* Dual Kalender Grid 6 Baris Tetap: Kiri (Versi Masehi) & Kanan (Versi Hijriah) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ================= KALENDER 1: VERSI MASEHI ================= */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between">
          <div>
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-teal-400 to-emerald-500" />

            <div className="pt-5 pb-4 px-4 text-center border-b border-slate-100 dark:border-slate-800/80">
              <h3 className="text-2xl font-extrabold tracking-tight">{MONTH_NAMES_ID[viewMonth]}</h3>
              <div className="mt-1.5">
                <span className="inline-block px-3 py-0.5 rounded-full text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {viewYear}
                </span>
              </div>
              <p className="mt-2.5 text-xs font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
                {hijriPairsInMasehiView.join(' - ') || 'MEMUAT BULAN HIJRIAH...'}
              </p>
            </div>

            <div className="grid grid-cols-7 gap-1.5 px-4 pt-3 pb-2 text-center text-xs font-bold tracking-wider border-b border-slate-100 dark:border-slate-800/60">
              {SHORT_DAYS_ID.map((dLabel, i) => (
                <div
                  key={dLabel}
                  className={
                    i === 0
                      ? 'text-rose-500'
                      : i === 5
                      ? 'text-emerald-500'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {dLabel}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5 p-4">
              {masehiCells.map((cell, idx) => {
                const { day, year, month, isAdjacent, info } = cell;
                const isToday =
                  !isAdjacent &&
                  todayObj.getFullYear() === year &&
                  todayObj.getMonth() === month &&
                  todayObj.getDate() === day;
                const dayOfWeek = idx % 7;
                const isFirstHijriDay = info?.hijri_date === 1;
                const events = info?.events || [];
                const hasMajor = events.some((e) => e.type === 'major');
                const hasSunnah = events.some((e) => e.type === 'sunnah');
                const hasForbidden = events.some((e) => e.type === 'forbidden');

                const numColor =
                  dayOfWeek === 0
                    ? 'text-rose-500'
                    : dayOfWeek === 5
                    ? 'text-emerald-500'
                    : 'text-slate-900 dark:text-slate-100';

                const tooltipText = events.map((e) => e.title).join(' • ');

                return (
                  <div
                    key={cell.key}
                    title={tooltipText || undefined}
                    className={`relative h-20 rounded-xl border p-1.5 flex flex-col justify-between transition ${
                      isToday
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500'
                        : isAdjacent
                        ? 'border-slate-200/40 dark:border-slate-800/40 bg-slate-50/30 dark:bg-slate-950/20 opacity-40'
                        : hasMajor
                        ? 'border-amber-500/60 bg-amber-500/10'
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {isFirstHijriDay && info?.resolvedHijriMonth && (
                      <span className="absolute -top-2 right-1.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-600 text-white shadow-sm">
                        {info.resolvedHijriMonth.slice(0, 3)}
                      </span>
                    )}

                    <div className="flex items-center justify-between leading-none">
                      <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                        {info ? toArabicDigits(info.hijri_date) : ''}
                      </span>

                      <div className="flex items-center gap-0.5">
                        {hasMajor && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                        {hasSunnah && <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />}
                        {hasForbidden && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
                      </div>
                    </div>

                    <div className={`text-center text-lg sm:text-xl font-extrabold leading-none ${numColor}`}>
                      {day}
                    </div>

                    <div className="text-center text-[9px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase truncate">
                      {info?.pasaran || ''}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Daftar Keterangan Hari Besar & Puasa Sunnah Bulan Ini */}
            {masehiMonthEventsSummary.length > 0 && (
              <div className="px-4 pb-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 p-3 space-y-1.5 max-h-36 overflow-y-auto">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Agenda & Puasa Sunnah Bulan Ini
                  </div>
                  {masehiMonthEventsSummary.map((ev) => (
                    <div key={ev.key} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            ev.type === 'major'
                              ? 'bg-amber-500'
                              : ev.type === 'forbidden'
                              ? 'bg-rose-500'
                              : 'bg-sky-500'
                          }`}
                        />
                        <span className="truncate font-medium">{ev.title}</span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        {ev.dateLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pb-4 pt-1 px-4 flex items-center justify-center gap-2">
            <button
              onClick={() => changeMasehiMonth(-1)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              &larr; Sebelumnya
            </button>
            <button
              onClick={resetMasehiToday}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 transition"
            >
              Hari Ini
            </button>
            <button
              onClick={() => changeMasehiMonth(1)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              Berikutnya &rarr;
            </button>
          </div>
        </div>

        {/* ================= KALENDER 2: VERSI HIJRIAH ================= */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between">
          <div>
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-teal-400 to-emerald-500" />

            <div className="pt-5 pb-4 px-4 text-center border-b border-slate-100 dark:border-slate-800/80">
              <h3 className="text-2xl font-extrabold tracking-tight">
                {activeHijriMonth ? activeHijriMonth.monthName : 'Memuat Hijriah...'}
              </h3>
              <div className="mt-1.5">
                <span className="inline-block px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  {activeHijriMonth ? `${toArabicDigits(activeHijriMonth.hijriYear)} H` : '...'}
                </span>
              </div>
              <p className="mt-2.5 text-xs font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
                {masehiPairsInHijriView.join(' - ') || 'MEMUAT BULAN MASEHI...'}
              </p>
            </div>

            <div className="grid grid-cols-7 gap-1.5 px-4 pt-3 pb-2 text-center text-xs font-bold tracking-wider border-b border-slate-100 dark:border-slate-800/60">
              {SHORT_DAYS_ID.map((dLabel, i) => (
                <div
                  key={`h-${dLabel}`}
                  className={
                    i === 0
                      ? 'text-rose-500'
                      : i === 5
                      ? 'text-emerald-500'
                      : 'text-slate-500 dark:text-slate-400'
                  }
                >
                  {dLabel}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5 p-4">
              {hijriCells.map((cell, idx) => {
                const { isAdjacent, data: d } = cell;
                const isToday =
                  !isAdjacent &&
                  todayObj.getFullYear() === d.gregorian_year &&
                  todayObj.getMonth() === d.gregorian_month &&
                  todayObj.getDate() === d.gregorian_date;

                const dayOfWeek = idx % 7;
                const isFirstMasehiDay = d.gregorian_date === 1;
                const events = d.events || [];
                const hasMajor = events.some((e) => e.type === 'major');
                const hasSunnah = events.some((e) => e.type === 'sunnah');
                const hasForbidden = events.some((e) => e.type === 'forbidden');

                const numColor =
                  dayOfWeek === 0
                    ? 'text-rose-500'
                    : dayOfWeek === 5
                    ? 'text-emerald-500'
                    : 'text-slate-900 dark:text-slate-100';

                const tooltipText = events.map((e) => e.title).join(' • ');

                return (
                  <div
                    key={cell.key}
                    title={tooltipText || undefined}
                    className={`relative h-20 rounded-xl border p-1.5 flex flex-col justify-between transition ${
                      isToday
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500'
                        : isAdjacent
                        ? 'border-slate-200/40 dark:border-slate-800/40 bg-slate-50/30 dark:bg-slate-950/20 opacity-40'
                        : hasMajor
                        ? 'border-amber-500/60 bg-amber-500/10'
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {isFirstMasehiDay && (
                      <span className="absolute -top-2 right-1.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-600 text-white shadow-sm">
                        {MONTH_NAMES_ID[d.gregorian_month]?.slice(0, 3)}
                      </span>
                    )}

                    <div className="flex items-center justify-between leading-none">
                      <span className="text-[11px] font-mono font-semibold text-slate-400 dark:text-slate-500">
                        {d.gregorian_date}
                      </span>

                      <div className="flex items-center gap-0.5">
                        {hasMajor && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                        {hasSunnah && <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />}
                        {hasForbidden && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
                      </div>
                    </div>

                    <div className={`text-center text-lg sm:text-xl font-extrabold leading-none ${numColor}`}>
                      {toArabicDigits(d.hijri_date)}
                    </div>

                    <div className="text-center text-[9px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase truncate">
                      {d.pasaran || ''}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Daftar Keterangan Hari Besar & Puasa Sunnah Bulan Hijriah Ini */}
            {hijriMonthEventsSummary.length > 0 && (
              <div className="px-4 pb-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/80 p-3 space-y-1.5 max-h-36 overflow-y-auto">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Agenda & Puasa Sunnah Bulan Ini
                  </div>
                  {hijriMonthEventsSummary.map((ev) => (
                    <div key={ev.key} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            ev.type === 'major'
                              ? 'bg-amber-500'
                              : ev.type === 'forbidden'
                              ? 'bg-rose-500'
                              : 'bg-sky-500'
                          }`}
                        />
                        <span className="truncate font-medium">{ev.title}</span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        {ev.dateLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="pb-4 pt-1 px-4 flex items-center justify-center gap-2">
            <button
              onClick={() => changeHijriMonth(-1)}
              disabled={hijriViewIndex === null || hijriViewIndex <= 0}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition"
            >
              &larr; Sebelumnya
            </button>
            <button
              onClick={resetHijriToday}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 transition"
            >
              Hari Ini
            </button>
            <button
              onClick={() => changeHijriMonth(1)}
              disabled={hijriViewIndex === null || hijriViewIndex >= hijriMonthsList.length - 1}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 transition"
            >
              Berikutnya &rarr;
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
