import type { NextConfig } from "next";
import { API_BASE_URL } from "./src/lib/api-base";

/** Origine du backend — sert aux rewrites et à la frame cachée qui ouvre les
 *  téléchargements iOS (une iframe est régie par `frame-src`, pas par `connect-src`). */
const rawBackendOrigin = API_BASE_URL.replace(/\/api\/?$/, "").trim();

// Garantir que l'origine commence bien par http:// ou https:// — sans ça,
// Next.js rejette le rewrite au build ("destination does not start with /...").
const backendOrigin = /^https?:\/\//i.test(rawBackendOrigin)
  ? rawBackendOrigin
  : `https://${rawBackendOrigin}`;

const hilltopVastTagOrigin = (() => {
  try {
    const url = new URL(
      process.env.NEXT_PUBLIC_HILLTOP_VAST_TAG_URL?.trim()
        || "https://loyal-product.com/dBmhF.zKdpGsN/vkZHGlUU/veUmH9AuYZSUnl_kuP-T/cZ1aNPDKQd4vN/DmEEtdNHzOUA0_NDD/gu0dNtQJ",
    );
    return url.protocol === "https:" ? url.origin : "";
  } catch {
    return "";
  }
})();

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: [
      '@phosphor-icons/react',
      'gsap',
    ],
  },
  turbopack: {},
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    qualities: [75, 85, 90],
    // Le loader custom sert des buckets TMDB prédécoupés. Les largeurs par
    // défaut de Next (640, 750, 828…) font croire au navigateur qu'une image
    // w780 mesure 640px : il télécharge alors 200 Ko pour une vignette de 165px.
    // Alignement des largeurs annoncées sur les tailles réellement servies.
    deviceSizes: [185, 342, 500, 780, 1280],
    imageSizes: [16, 32, 48, 64, 96, 128],
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "img.static-ottera.com" },
      { protocol: "https", hostname: "img2.static-ottera.com" },
      { protocol: "https", hostname: "cdnapisec.kaltura.com" },
      { protocol: "https", hostname: "a.espncdn.com" },
      { protocol: "https", hostname: "secure.espncdn.com" },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/nextauth/:path*',
        destination: '/api/nextauth/:path*',
      },
      {
        source: '/api/auth/signin/:path*',
        destination: '/api/nextauth/signin/:path*',
      },
      {
        source: '/api/auth/callback/:path*',
        destination: '/api/nextauth/callback/:path*',
      },
      {
        source: '/api/auth/session',
        destination: '/api/nextauth/session',
      },
      {
        source: '/api/auth/csrf',
        destination: '/api/nextauth/csrf',
      },
      {
        source: '/api/auth/providers',
        destination: '/api/nextauth/providers',
      },
      {
        source: '/api/:path*',
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        // Apply to all routes
        source: '/(.*)',
        headers: [
          // Allow iframes from streaming providers
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com https://imasdk.googleapis.com https://s0.2mdn.net https://*.2mdn.net https://massivesalad.com https://*.kora-plus.li https://kora-plus.li https://*.dynproclaim.net https://*.kora-api.org https://*.yasirtv.com https://*.albaplayer.com https://*.gstatic.com https://www.gstatic.com https://www.youtube.com https://s.ytimg.com https://vercel.live https://pagead2.googlesyndication.com https://*.googlesyndication.com https://googleads.g.doubleclick.net https://*.googleadservices.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://*.adtrafficquality.google https://js.pusher.com https://*.pusher.com https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com",
              "frame-src 'self' " + backendOrigin + " https://www.googletagmanager.com https://imasdk.googleapis.com http://imasdk.googleapis.com https://*.2mdn.net https://massivesalad.com https://liveball.sx https://*.liveball.sx https://liveball.im https://*.liveball.im https://*.dynproclaim.net https://dynproclaim.net http://*.dynproclaim.net https://*.kora-api.org https://kora-plus.li https://*.kora-plus.li http://kora-plus.li http://*.kora-plus.li https://*.koraplus.com https://*.kooora.com https://*.kooorah.com https://*.yasirtv.com https://*.albaplayer.com https://*.yallapro.com https://*.yallapro.cfd https://*.yalla-shoot.com https://*.yalla-shoot.io https://*.yallashoot.com https://*.footlive.me https://*.sportinglive.co https://*.kora-star.tv https://*.korastar.tv https://*.streamiz.com https://*.streamiz.lol https://*.livetv902.me https://vidlink.pro https://*.vidlink.pro https://vidapi.xyz https://*.vidapi.xyz https://doodstream.com https://*.doodstream.com https://d000d.com https://*.d000d.com https://d0000d.com https://*.d0000d.com https://playmogo.com https://*.playmogo.com https://*.dood.to https://*.dood.so https://*.dood.cx https://*.dood.la https://*.dood.ws https://*.dood.sh https://*.dood.watch https://*.ds2play.com https://*.ds2video.com https://www.youtube.com https://animekai.to https://vidzy.cc https://*.vidzy.cc http://vidzy.cc http://*.vidzy.cc https://luluvid.com https://*.luluvid.com https://fsvid.lol https://*.fsvid.lol https://trakx.lol https://*.trakx.lol https://vidsrc.in https://*.vidsrc.in https://vidsrc.xyz https://*.vidsrc.xyz https://embed.su https://*.embed.su https://uqload.is https://*.uqload.is https://uqload.vc https://*.uqload.vc https://uqload.ws https://*.uqload.ws https://uqload.to https://*.uqload.to https://uqload.co https://*.uqload.co https://uqload.net https://*.uqload.net https://uqload.com https://*.uqload.com https://uqload.io https://*.uqload.io https://streamtape.com https://*.streamtape.com https://www.google.com https://*.google.com https://vercel.live https://googleads.g.doubleclick.net https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://*.adtrafficquality.google https://luluvdo.com https://*.luluvdo.com https://vidmoly.org https://*.vidmoly.org https://savefiles.com https://*.savefiles.com https://waaw1.tv https://*.waaw1.tv https://vidara.to https://*.vidara.to https://morencius.com https://*.morencius.com https://hanerix.com https://*.hanerix.com https://firestream.site https://*.firestream.site https://tipfly.xyz https://*.tipfly.xyz https://rebeccapracticeloss.com https://*.rebeccapracticeloss.com",
              "media-src 'self' blob: data: https: http: https://*.dynproclaim.net https://*.kora-api.org https://*.yasirtv.com https://*.albaplayer.com https://kora-plus.li https://*.kora-plus.li http://kora-plus.li http://*.kora-plus.li https://*.koraplus.com https://*.kooora.com https://*.kooorah.com https://*.yallapro.com https://*.yalla-shoot.com https://*.yalla-shoot.io https://*.yallashoot.com https://*.footlive.me https://*.sportinglive.co https://*.kora-star.tv https://*.korastar.tv https://*.streamiz.com https://vidzy.cc https://*.vidzy.cc http://vidzy.cc http://*.vidzy.cc https://luluvid.com https://*.luluvid.com https://vidlink.pro https://*.vidlink.pro https://vidapi.xyz https://*.vidapi.xyz https://*.uqload.is https://*.uqload.vc https://*.uqload.ws https://*.uqload.to https://*.uqload.co https://*.uqload.net https://*.uqload.com https://*.uqload.io https://*.gstatic.com https://s0.2mdn.net https://*.amagi.tv https://*.france24.com https://*.lcp.fr https://*.yacast.fr https://*.getaj.net https://*.wurl.com https://*.ott.tv5monde.com https://*.akamaized.net https://*.pluto.tv https://*.cloudfront.net https://*.hayuhi.online",
              "img-src 'self' data: blob: https: https://image.tmdb.org https://images.unsplash.com https://*.tmdb.org https://vidzy.cc https://*.vidzy.cc https://luluvid.com https://*.luluvid.com https://*.gstatic.com https://s0.2mdn.net https://vercel.live https://vercel.com https://*.googlesyndication.com https://*.googleadservices.com https://*.doubleclick.net https://*.googleusercontent.com https://*.i.ibb.co https://upload.wikimedia.org https://i.imgur.com https://jiotvimages.cdn.jio.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://*.adtrafficquality.google https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://*.googletagmanager.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.gstatic.com https://*.gstatic.com https://*.kora-plus.li https://kora-plus.li https://*.dynproclaim.net",
              `connect-src 'self' ${backendOrigin} https://static.cloudflareinsights.com https://imasdk.googleapis.com https://*.2mdn.net https://*.google.com https://*.doubleclick.net https://*.googlesyndication.com https://*.googleadservices.com https://massivesalad.com https://*.dynproclaim.net https://*.kora-api.org https://*.yasirtv.com https://*.albaplayer.com https://kora-plus.li https://*.kora-plus.li http://kora-plus.li http://*.kora-plus.li https://*.koraplus.com https://*.kooora.com https://*.kooorah.com https://*.yallapro.com https://*.yalla-shoot.com https://*.yalla-shoot.io https://*.yallashoot.com https://*.footlive.me https://*.sportinglive.co https://*.kora-star.tv https://*.korastar.tv https://*.streamiz.com http://localhost:4000 https://chillers.onrender.com https://*.chillers.onrender.com https://www.chillers.site https://*.chillers.site https://vercel.live https://api.themoviedb.org https://image.tmdb.org https://*.tmdb.org https://*.uqload.is https://*.uqload.vc https://*.uqload.ws https://*.uqload.to https://*.uqload.co https://*.uqload.net https://*.uqload.com https://*.uqload.io https://doodstream.com https://*.doodstream.com https://d000d.com https://*.d000d.com https://d0000d.com https://*.d0000d.com https://vidzy.cc https://*.vidzy.cc http://vidzy.cc http://*.vidzy.cc https://luluvid.com https://*.luluvid.com https://pagead2.googlesyndication.com https://ep1.adtrafficquality.google https://*.adtrafficquality.google https://*.amagi.tv https://*.france24.com https://*.lcp.fr https://*.yacast.fr https://*.getaj.net https://*.wurl.com https://*.ott.tv5monde.com https://*.akamaized.net https://*.pluto.tv https://*.cloudfront.net https://*.nhkworld.jp http://amdlive-ch01.ctnd.com.edgesuite.net https://*.hayuhi.online https://*.sofast.tv https://*.stingray.com https://*.aynascope.net wss://tracker.webtorrent.dev wss://tracker.openwebtorrent.com https://tracker.openwebtorrent.com wss://tracker.btorrent.xyz wss://tracker.files.fm:7073 https://tracker.opentrackr.org:1337 wss://*.pusher.com https://*.pusher.com wss://*.pusherapp.com https://*.pusherapp.com https://www.google-analytics.com https://*.google-analytics.com https://*.googletagmanager.com https://analytics.google.com https://*.analytics.google.com https://stats.g.doubleclick.net https://www.silent-basis.pro https://*.silent-basis.pro ${hilltopVastTagOrigin}`,
              "font-src 'self' data: https://vercel.live https://fonts.gstatic.com https://*.gstatic.com https://fonts.googleapis.com",
            ].join('; '),
          },
          // Don't block the page from being used normally
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          // Allow fullscreen API on mobile
          {
            key: 'Permissions-Policy',
            value: 'autoplay=*, fullscreen=*, picture-in-picture=*, encrypted-media=*, gyroscope=*, accelerometer=*',
          },
        ],
      },
      {
        source: '/live/sp/:matchId*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=30, stale-while-revalidate=300',
          },
        ],
      },
      {
        source: '/live/lb/:matchId*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=30, stale-while-revalidate=300',
          },
        ],
      },
      {
        // Le document proxifié par embed-proxy embarque le JS du lecteur
        // amont : la CSP globale ci-dessus le double (connect-src restreint) et
        // le navigateur applique l'intersection → fetch/XHR du player bloqués.
        // Next : la dernière règle qui matche un même chemin ÉCRASE la précédente
        // pour la même clé — on sert la CSP permissive du route handler.
        source: '/api/live/embed-proxy',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:; script-src * 'unsafe-inline' 'unsafe-eval' data: blob:; style-src * 'unsafe-inline' data:; font-src * data:; media-src * data: blob:; connect-src * data: blob:; img-src * data: blob:; frame-src *;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
