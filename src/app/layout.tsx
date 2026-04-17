import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'LTB Pulse — Ontario LTB Hearing Wait Times',
  description:
    'Crowdsourced wait times for Ontario Landlord and Tenant Board hearings. ' +
    'See real timelines submitted by landlords and tenants across Ontario.',
  icons: { icon: '/favicon.ico' },
  openGraph: {
    title: 'LTB Pulse — Ontario LTB Hearing Wait Times',
    description:
      'Crowdsourced wait times for Ontario Landlord and Tenant Board hearings.',
    siteName: 'LTB Pulse',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ scrollBehavior: 'smooth' }}>
      <body>{children}</body>
    </html>
  )
}
