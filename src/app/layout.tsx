import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ProfileProvider } from '@/components/profile/ProfileContext';

export const metadata: Metadata = {
  title: 'AeroShield — Urban Air Quality & Winter Smog Assistant',
  description: 'Evidence-based urban air quality navigation, winter smog mitigation, and low-emission lifestyle routines powered by atmospheric telemetry and AI.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col font-sans antialiased bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
        <ProfileProvider>
          {children}
        </ProfileProvider>
      </body>
    </html>
  );
}
