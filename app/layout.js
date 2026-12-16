import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata = {
  title: 'Waktu Sholat & Kalender KHGT Muhammadiyah',
  description: 'Jadwal sholat dinamis & kalender 3-in-1 (Masehi, Hijriah KHGT, Pasaran Jawa)',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-screen transition-colors duration-200 font-sans">
        {children}
      </body>
    </html>
  );
}
