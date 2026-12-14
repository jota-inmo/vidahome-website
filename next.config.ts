import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';
import { withSentryConfig } from "@sentry/nextjs";
import { legalDocumentUrl, type LegalDocument } from "./src/lib/legalDocs";

const withNextIntl = createNextIntlPlugin(
  './src/i18n/request.ts'
);

// Widget de Lawwwing: cdn.lawwwing.com sirve el cargador y el núcleo;
// api.addaw.org, el módulo de accesibilidad que el núcleo inyecta.
const LAWWWING_SCRIPT_HOSTS = 'https://cdn.lawwwing.com https://api.addaw.org';

const LEGAL_REDIRECTS: ReadonlyArray<{ slug: string; document: LegalDocument }> = [
  { slug: 'aviso-legal', document: 'legal-notice' },
  { slug: 'privacidad', document: 'privacy-notice' },
  { slug: 'cookies', document: 'cookie-policy' },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'fotos15.inmovilla.com',
      },
      {
        protocol: 'https',
        hostname: 'fotos15.apinmo.com',
      },
      {
        protocol: 'https',
        hostname: 'fotos16.apinmo.com',
      },
      {
        protocol: 'https',
        hostname: 'crm.inmovilla.com',
      },
      {
        protocol: 'https',
        hostname: 'yheqvroinbcrrpppzdzx.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '4mb',
    },
  },
  /**
   * Rewrites hacia el CRM (SaaS app) — el cliente ve vidahome.es en la
   * barra pero el HTML + API vienen del CRM. Patrón SaaS-ready: cada
   * tenant añade estas mismas 2 líneas a SU next.config con su propio
   * CRM_BASE_URL y queda onboarded sin duplicar código.
   */
  async rewrites() {
    const crmBase = process.env.CRM_BASE_URL || 'https://vidahome-encargo.vercel.app';
    return [
      {
        // :code* = confirm_code (code público corto). Antes :token* (uuid).
        // Splat que reenvía el path + query (?lang=) al CRM sin tocar.
        source: '/confirmar-visita/:code*',
        destination: `${crmBase}/confirmar-visita/:code*`,
      },
      {
        source: '/api/visita-confirm',
        destination: `${crmBase}/api/visita-confirm`,
      },
      // Static assets del CRM (SPA Vite). El HTML de /confirmar-visita
      // viene del CRM con `<script src="/assets/index-{hash}.js">` y
      // `<link href="/assets/index-{hash}.css">` — paths relativos.
      // Sin este rewrite el browser los pide a vidahome.es → 404 →
      // SPA no carga → pantalla blanca. Reportado JC 2026-05-12.
      // El web no usa `/assets/*` para nada propio (sus estáticos
      // viven en /public/ root), así que la captura es segura.
      {
        source: '/assets/:path*',
        destination: `${crmBase}/assets/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      // Textos legales: desde 2026-12 los sirve Lawwwing (Ponti & Partners).
      // Las antiguas /<locale>/legal/* llevan al mismo texto en Lawwwing.
      // 307 (no permanente): si Lawwwing cambia la URL, nadie la tiene cacheada.
      ...LEGAL_REDIRECTS.map(({ slug, document }) => ({
        source: `/:locale(es|en|fr|de|it|pl)/legal/${slug}`,
        destination: legalDocumentUrl(document, ':locale'),
        permanent: false,
      })),
      // ═══════════════════════════════════════════════════════════════
      // REDIRECCIONES CRM INMOVILLA → NUEVA WEB (URLs antiguas → nuevas)
      // ═══════════════════════════════════════════════════════════════
      // El CRM de Inmovilla sigue generando enlaces en formato antiguo
      // Estas redirecciones (301) los redirigen a la nueva estructura
      // sin perder SEO. Default locale es 'es'
      
      // /ficha.php?cod=XXXXX → /es/propiedades/XXXXX
      {
        source: '/ficha.php',
        has: [{ type: 'query', key: 'cod' }],
        destination: '/es/propiedades/:cod',
        permanent: true,
      },
      
      // /ficha.php?id=XXXXX → /es/propiedades/XXXXX
      {
        source: '/ficha.php',
        has: [{ type: 'query', key: 'id' }],
        destination: '/es/propiedades/:id',
        permanent: true,
      },
      
      // /listado.php → /es/propiedades
      {
        source: '/listado.php',
        destination: '/es/propiedades',
        permanent: true,
      },
      
      // /contacto.php → /es/contacto
      {
        source: '/contacto.php',
        destination: '/es/contacto',
        permanent: true,
      },
      
      // /index.php → / (automáticamente redirige a /es)
      {
        source: '/index.php',
        destination: '/',
        permanent: true,
      },
      
      // /propiedades/XXXXX → /es/propiedades/XXXXX
      // Por si acaso usan formato sin locale
      {
        source: '/propiedades/:cod',
        destination: '/es/propiedades/:cod',
        permanent: true,
      },
    ];
  },
  async headers() {
    // Auditoría 2026-09-05 (B-12): `script-src` tenía dos problemas.
    // (1) `https://wa.me` no sirve JS — el código solo lo usa como destino
    //     de navegación (`<a href>` / `window.open`, ver WhatsAppButton.tsx
    //     y PropertyDetailClient.tsx), nunca como `<script src>`. Era un
    //     error de copia (probablemente arrastrado de `connect-src`/otro
    //     proyecto) sin ningún efecto protector — se retira.
    // (2) `'unsafe-eval'` no lo necesita esta app en producción: no hay
    //     `next/script`, `eval(`, `new Function(`, ni SDK de terceros que
    //     lo requiera (verificado por grep — Google Maps se embebe como
    //     <iframe>, no como script; Sentry no lo necesita). Sí lo pide el
    //     propio dev server de Next (Fast Refresh usa eval-wrapped modules
    //     en `next dev`) — por eso queda gateado a no-producción, mismo
    //     patrón que el gate de Sentry más abajo en este archivo.
    // `'unsafe-inline'` se mantiene: quitarlo exige CSP por nonce (helper
    // de request + hidratación de cada <script>/<style> inline existente,
    // incl. los bloques JSON-LD) — reescritura transversal fuera del
    // alcance de este fix puntual. Riesgo aceptado y documentado, no
    // resuelto en silencio.
    const isProd = process.env.NODE_ENV === 'production';
    const scriptSrc = isProd
      ? `script-src 'self' 'unsafe-inline' ${LAWWWING_SCRIPT_HOSTS}`
      : `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${LAWWWING_SCRIPT_HOSTS}`;
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: `default-src 'self'; ${scriptSrc}; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://api.addaw.org; img-src 'self' data: https:; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://fotos15.inmovilla.com https://crm.inmovilla.com https://*.supabase.co wss://*.supabase.co https://api.ipify.org https://res.cloudinary.com https://*.ingest.de.sentry.io https://cdn.lawwwing.com https://api.lawwwing.com https://api.addaw.org; media-src 'self' https://*.supabase.co; frame-src 'self' https://www.google.com https://maps.google.com https://app.lawwwing.com https://www.youtube-nocookie.com; frame-ancestors 'none';`,
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'Cross-Origin-Resource-Policy',
            value: 'cross-origin',
          },
        ],
      },
    ];
  },
};

// Sentry's build-time plugin (source-map upload + `sentry-cli releases new`)
// needs SENTRY_AUTH_TOKEN, which is configured ONLY in Vercel's *production*
// environment. On preview/local builds that step failed with
// "Project not found" and aborted the whole build — that's why every
// non-production deploy errored (preview deploys were unusable for review).
// Gate the plugin to production: previews/local skip it and build cleanly;
// production keeps full source-map upload + release tagging unchanged.
const baseConfig = withNextIntl(nextConfig);

export default process.env.VERCEL_ENV === 'production'
  ? withSentryConfig(baseConfig, {
      org: "vidahome",
      project: "vidahome-website",
      silent: !process.env.CI,
      widenClientFileUpload: true,
    })
  : baseConfig;
