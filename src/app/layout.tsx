import type { Metadata } from 'next';
import { Nunito_Sans } from 'next/font/google';
import { Providers } from './providers';
import './globals.css';

// A soft, very readable font for a dashboard full of forms and tables.
// Used through --font-sans in globals.css.
const nunito = Nunito_Sans({
  variable: '--font-nunito',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Exprovia Admin',
  description: 'Manage the content of every Exprovia website in one place.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={nunito.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
