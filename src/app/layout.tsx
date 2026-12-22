import type { Metadata } from 'next';
import { headers } from 'next/headers';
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
    <html lang="en-AU">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Poppins:wght@300;400;500;600;700;800&family=Roboto+Slab:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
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
            <main className="flex-1">{children}</main>
            <Footer site={site} />
            <FloatingActions orderOnlineUrl={site.orderOnlineUrl} />
            <ChristmasEffects />
            <GlobalScripts html={scripts.footerScripts} position="footer" />
          </>
        )}
      </body>
    </html>
  );
}
