import { describe, it, expect } from 'vitest';
import { resolveWebEnergyCertificate } from './energy-certificate';

describe('resolveWebEnergyCertificate', () => {
    it('vigente: letras y valores del encargo', () => {
        expect(resolveWebEnergyCertificate({ edi_cee_estado: 'vigente', edi_clase_energetica: 'c', edi_consumo_energia: '98,4', edi_calificacion_emisiones: 'D', edi_emisiones: '21' }))
            .toEqual({ estado: 'vigente', energy_label: 'C', energy_consumption: 98.4, emissions_label: 'D', emissions_value: 21 });
    });
    it('vigente sin letra de emisiones → usa la de consumo', () => {
        expect(resolveWebEnergyCertificate({ edi_cee_estado: 'vigente', edi_clase_energetica: 'B' }).emissions_label).toBe('B');
    });
    it('en trámite / exento no pintan letras aunque estén guardadas', () => {
        expect(resolveWebEnergyCertificate({ edi_cee_estado: 'en_tramite', edi_clase_energetica: 'E' })).toMatchObject({ estado: 'en_tramite', energy_label: null });
        expect(resolveWebEnergyCertificate({ edi_cee_estado: 'exento' }).estado).toBe('exento');
    });
    it('formato antiguo del encargo («En trámite» en la letra)', () => {
        expect(resolveWebEnergyCertificate({ edi_clase_energetica: 'En trámite' }).estado).toBe('en_tramite');
    });
    it('sin certificado → G como Idealista', () => {
        expect(resolveWebEnergyCertificate({ edi_clase_energetica: null })).toMatchObject({ estado: 'sin_datos', energy_label: 'G', emissions_label: 'G' });
        expect(resolveWebEnergyCertificate(null)).toMatchObject({ estado: 'sin_datos', energy_label: 'G' });
    });
    it('respaldo property_metadata solo si no hay encargo', () => {
        expect(resolveWebEnergyCertificate(null, { energy_label: 'A', energy_consumption: 30 })).toMatchObject({ estado: 'vigente', energy_label: 'A' });
        expect(resolveWebEnergyCertificate({ edi_cee_estado: null }, { energy_label: 'A' }).estado).toBe('sin_datos');
    });
});
