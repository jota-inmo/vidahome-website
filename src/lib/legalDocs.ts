/**
 * Textos legales de la web: los sirve Lawwwing (Ponti & Partners, 2026-12-09).
 *
 * El widget (cargado en `app/[locale]/layout.tsx`) muestra el banner de
 * cookies y un pie con Aviso legal, Privacidad, Cookies, etc. Las páginas
 * propias `/legal/*` se retiraron para no duplicar textos; sus URLs
 * redirigen aquí (ver `redirects()` en `next.config.ts`).
 *
 * Los textos se editan en el panel de Lawwwing, no en este repo.
 */

export const LAWWWING_WIDGET_ID = '675d5193-fa2e-40ec-8f4b-8bac832e6f1e';

export const LAWWWING_WIDGET_SRC = `https://cdn.lawwwing.com/widgets/current/${LAWWWING_WIDGET_ID}/cookie-widget.min.js`;

const LAWWWING_DOCUMENTS_BASE =
  'https://app.lawwwing.com/documents/9e3057c3-1863-4f96-9226-6cf53d82e99f';

export type LegalDocument = 'legal-notice' | 'privacy-notice' | 'cookie-policy';

/**
 * URL pública (página completa, no iframe) de un texto legal en un idioma.
 * `locale` es uno de los locales de la web o, desde `next.config.ts`, el
 * parámetro de ruta `:locale`: por eso no se codifica.
 */
export function legalDocumentUrl(document: LegalDocument, locale: string): string {
  return `${LAWWWING_DOCUMENTS_BASE}/${document}/${locale}/`;
}
