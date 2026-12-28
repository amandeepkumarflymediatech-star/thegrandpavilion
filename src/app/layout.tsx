import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Great_Vibes, Poppins, Roboto_Slab } from 'next/font/google';
import './globals.css';
import { siteData } from '@/lib/data';
import {
  getGlobalScripts,
  getHeadJsonLdForPathname,
  getSiteConfigDynamic,
} from '@/lib/content';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { FloatingActions } from '@/components/FloatingActions';
import { ChristmasEffects } from '@/components/ChristmasEffects';
import { JsonLd } from '@/components/JsonLd';
import { GlobalScripts } from '@/components/GlobalScripts';

export const dynamic = 'force-dynamic';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const greatVibes = Great_Vibes({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-display',
  display: 'swap',
});

const robotoSlab = Roboto_Slab({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-serif-accent',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteData.url),
  title: {
    default: 'The Grand Pavilion | Indian Restaurant in Warners Bay, NSW',
    template: '%s',
  },
  description: siteData.tagline,
  icons: {
    icon: siteData.favicon,
    apple: siteData.favicon,
  },
  verification: {
    google: siteData.googleSiteVerification,
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const hdrs = await headers();
  const pathname = hdrs.get('x-pathname') || '/';
  const isAdminRoute = pathname.startsWith('/admin');

  const [scripts, site, headSchemas] = await Promise.all([
    getGlobalScripts(),
    getSiteConfigDynamic(),
    isAdminRoute ? Promise.resolve([]) : getHeadJsonLdForPathname(pathname),
  ]);

  return (
    <html
      lang="en-AU"
      className={`${poppins.variable} ${greatVibes.variable} ${robotoSlab.variable}`}
    >
      <head>
        {pathname === '/' && (
          <>
            <link
              rel="preload"
              as="image"
              href="/wp-content/uploads/2026/07/Gemini_Generated_Image_olyqjxolyqjxolyq-scaled-mobile.webp"
              media="(max-width: 767px)"
              fetchPriority="high"
            />
            <link
              rel="preload"
              as="image"
              href="/wp-content/uploads/2026/07/Gemini_Generated_Image_olyqjxolyqjxolyq-scaled.webp"
              media="(min-width: 768px)"
              fetchPriority="high"
            />
          </>
        )}
        {!isAdminRoute && <JsonLd data={site.restaurantSchema} />}
        {!isAdminRoute && <JsonLd data={headSchemas} />}
        {!isAdminRoute && <GlobalScripts html={scripts.headerScripts} position="head" />}
      </head>
      <body className="flex min-h-screen flex-col bg-white text-neutral-800 antialiased">
        {isAdminRoute ? (
          children
        ) : (
          <>
            <Header site={site} />
            <main className="flex-1 pb-12 md:pb-0">{children}</main>
            <Footer site={site} />
            <FloatingActions orderOnlineUrl={site.orderOnlineUrl} phone={site.branch.phones[0]} />
            <ChristmasEffects />
            <GlobalScripts html={scripts.footerScripts} position="footer" />
          </>
        )}
      </body>
    </html>
  );
}
