package com.juanhernandez.sobrecarga.dominio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

/** RN-68: pesos sumados en distintas unidades. */
class DesgloseTest {

    @Test
    void barraEnKgMasDiscosEnLbSumaElTotal() {
        double total = 20 + 25 * Unidad.KG_POR_LB;
        assertEquals("20:KG+25:LB", Desglose.validar("20:KG+25:LB", total));
        assertEquals("20:KG+25:LB", Desglose.validar(" 20.0 : kg + 25:LB ", total));
    }

    @Test
    void sinDesgloseOUnaSolaParteNoGuardaNada() {
        assertNull(Desglose.validar(null, 40));
        assertNull(Desglose.validar("", 40));
        assertNull(Desglose.validar("40:KG", 40));
    }

    @Test
    void siNoSumaElTotalSeRechaza() {
        assertThrows(IllegalArgumentException.class, () -> Desglose.validar("20:KG+25:LB", 45));
    }

    @Test
    void formatoInvalidoSeRechaza() {
        assertThrows(IllegalArgumentException.class, () -> Desglose.validar("20KG+25:LB", 31.34));
        assertThrows(IllegalArgumentException.class, () -> Desglose.validar("20:G+25:LB", 31.34));
        assertThrows(IllegalArgumentException.class, () -> Desglose.validar("-5:KG+25:LB", 6.34));
        assertThrows(IllegalArgumentException.class, () -> Desglose.validar("1:KG+1:KG+1:KG+1:KG+1:KG+1:KG+1:KG", 7));
    }
}
