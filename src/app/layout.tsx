import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { FooterWrapper } from '@/components/FooterWrapper';
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';

export const metadata: Metadata = {
  title: 'Tagoloan Community College - Activity Card & Attendance System',
  description: 'Tagoloan Community College digital activity card, student attendance tracking, and clearance portal with QR code scanning.',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#500b11',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-50 flex flex-col">
        <ServiceWorkerRegister />
        <Navbar />
        <main className="flex-1 flex flex-col">
          {children}
        </main>
        <FooterWrapper />
      </body>
    </html>
  );
}
