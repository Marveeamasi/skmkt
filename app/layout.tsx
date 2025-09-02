// app/layout.tsx
import './globals.css';
import type { Metadata } from 'next';
import { UserProvider } from '@/context/UserContext';

import localFont from 'next/font/local';

// Load all your fonts using next/font/local
const square = localFont({
  src: './fonts/square.ttf',
  variable: '--font-square',
});

const roboto = localFont({
  src: './fonts/roboto.ttf',
  variable: '--font-roboto',
});

const lobster = localFont({
  src: './fonts/lobster.ttf',
  variable: '--font-lobster',
});

const comic = localFont({
  src: './fonts/comic.ttf',
  variable: '--font-comic',
});

const poppins = localFont({
  src: './fonts/poppins.ttf',
  variable: '--font-poppins',
});

const bungee = localFont({
  src: './fonts/bungee.ttf',
  variable: '--font-bungee',
});

const caveat = localFont({
  src: './fonts/caveat.ttf',
  variable: '--font-caveat',
});

const comfortaa = localFont({
  src: './fonts/comfortaa.ttf',
  variable: '--font-comfortaa',
});

const edu = localFont({
  src: './fonts/edu.ttf',
  variable: '--font-edu',
});

const inter = localFont({
  src: './fonts/inter.ttf',
  variable: '--font-inter',
});

const lexend = localFont({
  src: './fonts/lexend.ttf',
  variable: '--font-lexend',
});

const londrina = localFont({
  src: './fonts/londrina.ttf',
  variable: '--font-londrina',
});

const playfair = localFont({
  src: './fonts/playfair.ttf',
  variable: '--font-playfair',
});

const luckiest = localFont({
  src: './fonts/luckiest.ttf',
  variable: '--font-luckiest',
});

const manrope = localFont({
  src: './fonts/manrope.ttf',
  variable: '--font-manrope',
});

const manufacturing = localFont({
  src: './fonts/manufacturing.ttf',
  variable: '--font-manufacturing',
});

const montserrat = localFont({
  src: './fonts/montserrat.ttf',
  variable: '--font-montserrat',
}); 

const newsreader = localFont({
  src: './fonts/newsreader.ttf',
  variable: '--font-newsreader',
});

const opensans = localFont({
  src: './fonts/opensans.ttf',
  variable: '--font-opensans',
});

const oswald = localFont({
  src: './fonts/oswald.ttf',
  variable: '--font-oswald',
});

const outfit = localFont({
  src: './fonts/outfit.ttf',
  variable: '--font-outfit',
});

const oxygen = localFont({
  src: './fonts/oxygen.ttf',
  variable: '--font-oxygen',
});

const pacifico = localFont({
  src: './fonts/pacifico.ttf',
  variable: '--font-pacifico',
});

const permanent = localFont({
  src: './fonts/permanent.ttf',
  variable: '--font-permanent',
});

const quicksand = localFont({
  src: './fonts/quicksand.ttf',
  variable: '--font-quicksand',
});

const bubbles = localFont({
  src: './fonts/bubbles.ttf',
  variable: '--font-bubbles',
});

const doodle = localFont({
  src: './fonts/doodle.ttf',
  variable: '--font-doodle',
});

const dirt = localFont({
  src: './fonts/dirt.ttf',
  variable: '--font-dirt',
});

const share = localFont({
  src: './fonts/share.ttf',
  variable: '--font-share',
});

const source = localFont({
  src: './fonts/source.ttf',
  variable: '--font-source',
});

const twinkle = localFont({
  src: './fonts/twinkle.ttf',
  variable: '--font-twinkle',
});

const urbanist = localFont({
  src: './fonts/urbanist.ttf',
  variable: '--font-urbanist',
});

const work = localFont({
  src: './fonts/work.ttf',
  variable: '--font-work',
});

const zilla = localFont({
  src: './fonts/zilla.ttf',
  variable: '--font-zilla',
});

const merriweather = localFont({
  src: './fonts/merriweather.ttf',
  variable: '--font-merriweather',
});

export const metadata: Metadata = {
  title: 'SkwerMkt - Connect and Grow',
  description: 'Join SkwerMkt to create your brand page, connect with customers, and find services tailored to your needs.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={[
        square.variable,
        roboto.variable,
        comic.variable,
        poppins.variable,
        bungee.variable,
        doodle.variable,
        caveat.variable,
        comfortaa.variable,
        edu.variable,
        inter.variable,
        lexend.variable,
        londrina.variable,
        lobster.variable,
        luckiest.variable,
        manrope.variable,
        manufacturing.variable,
        montserrat.variable,
        merriweather.variable,
        newsreader.variable,
        opensans.variable,
        oswald.variable,
        outfit.variable,
        oxygen.variable,
        playfair.variable,
        pacifico.variable,
        permanent.variable,
        quicksand.variable,
        bubbles.variable,
        dirt.variable,
        share.variable,
        source.variable,
        twinkle.variable,
        urbanist.variable,
        work.variable,
        zilla.variable,
      ].join(' ')}
    >
      <body>
        <UserProvider>
          {children}
        </UserProvider>
      </body>
    </html>
  );
}
