/**
 * Certificado energético que pinta la ficha (2026-12-10, regla 171 del CRM).
 *
 * Fuente de verdad: el ENCARGO del CRM, leído por `encargos_web_view`
 * (`edi_cee_estado` + letras y valores). Las columnas antiguas de
 * `property_metadata` (energy_label…) solo se usan como respaldo para fichas
 * sin encargo en el CRM — el CRM ya no las escribe.
 *
 *   vigente     → letra de consumo y de emisiones (la de emisiones cae a la
 *                 de consumo si falta, mismo criterio que los portales)
 *   en_tramite  → «En trámite»
 *   exento      → «Exento»
 *   sin_datos   → se pinta G, igual que Idealista (decisión JC 2026-12-10)
 */

export type WebCeeEstado = 'vigente' | 'en_tramite' | 'exento' | 'sin_datos';

export interface WebEnergyCertificate {
    estado: WebCeeEstado;
    energy_label: string | null;
    energy_consumption: number | null;
    emissions_label: string | null;
    emissions_value: number | null;
}

const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

function letra(raw: unknown): string | null {
    if (typeof raw !== 'string') return null;
    const t = raw.trim().toUpperCase();
    return LETRAS.includes(t) ? t : null;
}

function estadoDe(raw: unknown): Exclude<WebCeeEstado, 'sin_datos'> | null {
    if (typeof raw !== 'string') return null;
    const t = raw.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    if (t === 'vigente') return 'vigente';
    if (t.includes('tramit')) return 'en_tramite';
    if (t.includes('exent')) return 'exento';
    return null;
}

function valor(raw: unknown): number | null {
    if (raw == null || raw === '') return null;
    const n = typeof raw === 'number' ? raw : Number(String(raw).trim().replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : null;
}

function fromParts(estadoRaw: unknown, consumoLetra: unknown, consumoValor: unknown, emisionesLetra: unknown, emisionesValor: unknown): WebEnergyCertificate | null {
    const l = letra(consumoLetra);
    const estado = estadoDe(estadoRaw) ?? (l ? 'vigente' : estadoDe(consumoLetra));
    if (!estado) return null;
    if (estado !== 'vigente' || !l) {
        if (estado === 'vigente') return null; // vigente sin letra = no consta
        return { estado, energy_label: null, energy_consumption: null, emissions_label: null, emissions_value: null };
    }
    return {
        estado: 'vigente',
        energy_label: l,
        energy_consumption: valor(consumoValor),
        emissions_label: letra(emisionesLetra) ?? l,
        emissions_value: valor(emisionesValor),
    };
}

export function resolveWebEnergyCertificate(
    encargo: Record<string, unknown> | null | undefined,
    legacyMeta?: Record<string, unknown> | null,
): WebEnergyCertificate {
    const e = encargo ?? null;
    const fromEncargo = e
        ? fromParts(e.edi_cee_estado, e.edi_clase_energetica, e.edi_consumo_energia, e.edi_calificacion_emisiones, e.edi_emisiones)
        : null;
    if (fromEncargo) return fromEncargo;
    // Respaldo: solo si la ficha NO tiene encargo en el CRM.
    if (!e && legacyMeta) {
        const legacy = fromParts(null, legacyMeta.energy_label, legacyMeta.energy_consumption, legacyMeta.emissions_label, legacyMeta.emissions_value);
        if (legacy) return legacy;
    }
    return { estado: 'sin_datos', energy_label: 'G', energy_consumption: null, emissions_label: 'G', emissions_value: null };
}
