import type { Metadata, Viewport } from 'next';
import { Google_Sans_Code, Google_Sans_Flex } from 'next/font/google';
import { Toaster } from 'sonner';

import { NavigationBar, NavigationRail, TopAppBar } from '@/components/layout/navigation';
import { SiteFooter } from '@/components/layout/site-footer';

import './globals.css';

const flex = Google_Sans_Flex({
  variable: '--font-flex',
  subsets: ['latin'],
  axes: ['ROND', 'wdth', 'opsz'],
  display: 'swap',
});

const code = Google_Sans_Code({
  variable: '--font-code-face',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Tugas Tracker',
  description: 'Track your courses, tasks and deadlines, with every deadline shown as a countdown.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6fbf4' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1511' },
  ],
};

// Applies a saved theme before first paint so the page never flashes the wrong one.
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')document.documentElement.classList.add(t)}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${flex.variable} ${code.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* display=block keeps icon ligature names ("home", "add") from flashing as text. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font, @next/next/google-font-display */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
        />
      </head>
      <body>
        <Toaster
          position="bottom-center"
          mobileOffset={{ bottom: 96 }}
          toastOptions={{
            style: {
              background: 'var(--md-inverse-surface)',
              color: 'var(--md-inverse-on-surface)',
              border: 'none',
              borderRadius: '4px',
              fontFamily: 'var(--font-sans)',
            },
            actionButtonStyle: {
              background: 'transparent',
              color: 'var(--md-inverse-primary)',
              fontWeight: 600,
            },
          }}
        />
        <NavigationRail />
        <div className="flex min-h-dvh flex-col md:pl-24">
          <TopAppBar />
          <main className="flex-1 px-4 pt-4 sm:px-6 md:pt-12 lg:px-10">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
          <SiteFooter />
        </div>
        <NavigationBar />
      </body>
    </html>
  );
}
