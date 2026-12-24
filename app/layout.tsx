import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'KUJI CLUB | 온라인 쿠지', description: '두근거리는 나만의 온라인 쿠지' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="ko"><body>{children}</body></html>; }
