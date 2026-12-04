package com.juanhernandez.sobrecarga.dominio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.juanhernandez.sobrecarga.dominio.CicloRutina.DiaOrden;
import java.util.List;
import org.junit.jupiter.api.Test;

/** RN-07 y RN-24. */
class CicloRutinaTest {

    private final List<DiaOrden> ppl = List.of(
            new DiaOrden("push", 1), new DiaOrden("pull", 2), new DiaOrden("legs", 3));

    @Test
    void sinSesionesTocaElPrimerDia() {
        assertEquals("push", CicloRutina.diaSugerido(ppl, null).orElseThrow());
    }

    @Test
    void tocaElSiguienteDelUltimo() {
        assertEquals("pull", CicloRutina.diaSugerido(ppl, 1).orElseThrow());
        assertEquals("legs", CicloRutina.diaSugerido(ppl, 2).orElseThrow());
    }

    @Test
    void despuesDelUltimoVuelveAlPrimero() {
        assertEquals("push", CicloRutina.diaSugerido(ppl, 3).orElseThrow());
    }

    @Test
    void siElUltimoDiaFueArchivadoTomaElSiguientePorPosicion() {
        List<DiaOrden> sinPull = List.of(new DiaOrden("push", 1), new DiaOrden("legs", 3));
        assertEquals("legs", CicloRutina.diaSugerido(sinPull, 2).orElseThrow());
    }

    @Test
    void sinDiasNoHaySugerencia() {
        assertTrue(CicloRutina.diaSugerido(List.of(), 1).isEmpty());
    }

    @Test
    void descansoOlvidadoNoSeRegistra() {
        assertEquals(95, ReglasRegistro.normalizarDescanso(95));
        assertEquals(1800, ReglasRegistro.normalizarDescanso(1800));
        assertNull(ReglasRegistro.normalizarDescanso(1801));
        assertNull(ReglasRegistro.normalizarDescanso(-3));
        assertNull(ReglasRegistro.normalizarDescanso(null));
    }

    @Test
    void nombresSeNormalizan() {
        assertEquals("press banca", ReglasRegistro.normalizarNombre("  Press   BANCA "));
        assertEquals("Press BANCA", ReglasRegistro.limpiarNombre("  Press   BANCA "));
    }
}
