import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ProfileProvider } from '@/components/profile/ProfileContext';

export const metadata: Metadata = {
  title: 'AirIndx — Planetary Air Quality Index & Telemetry Platform',
  description: 'Global 3D atmospheric telemetry, real-time air quality index monitoring, meteorological inversion modeling, and AI health intelligence.',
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
    <html lang="en" className="h-full dark">
      <body className="min-h-full flex flex-col font-sans antialiased bg-[#060913] text-slate-100">
        <ProfileProvider>
          {children}
        </ProfileProvider>
      </body>
    </html>
  );
}
