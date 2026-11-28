import './globals.css'
import Providers from './providers'

export const metadata = {
  title: 'TicketTixora - Platform Tiket Konser',
  description: 'Pesan tiket konser impianmu di sini.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}