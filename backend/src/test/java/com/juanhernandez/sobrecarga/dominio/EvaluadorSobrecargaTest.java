package com.juanhernandez.sobrecarga.dominio;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

/**
 * Casos de la regla de sobrecarga (RN-25 a RN-29). Los mismos casos están en
 * frontend/src/dominio/sobrecarga.test.ts: si agregas uno aquí, agrégalo allá.
 */
class EvaluadorSobrecargaTest {

    private static List<SerieDato> series(int cantidad, double peso, int reps) {
        List<SerieDato> lista = new ArrayList<>();
        for (int i = 0; i < cantidad; i++) {
            lista.add(new SerieDato(peso, reps));
        }
        return lista;
    }

    @Test
    void sinSesionAnteriorEsPrimeraVez() {
        Evaluacion e = EvaluadorSobrecarga.evaluar(List.of(), series(3, 40, 10));
        assertEquals(ResultadoSobrecarga.PRIMERA_VEZ, e.resultado());
        assertEquals(1200, e.volumenHoy(), 1e-9);
        assertNull(e.repsNecesarias());
    }

    @Test
    void subirPesoConMenosRepsEsProgreso() {
        // 3x12 @ 40 -> 3x8 @ 45: el volumen baja (1440 -> 1080) pero sube el peso máximo.
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 40, 12), series(3, 45, 8));
        assertEquals(ResultadoSobrecarga.LOGRADA, e.resultado());
        assertTrue(e.superoPeso());
        assertFalse(e.superoVolumen());
    }

    @Test
    void masVolumenConMismoPesoEsProgreso() {
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 40, 10), List.of(
                new SerieDato(40, 11), new SerieDato(40, 10), new SerieDato(40, 10)));
        assertEquals(ResultadoSobrecarga.LOGRADA, e.resultado());
        assertTrue(e.superoVolumen());
        assertFalse(e.superoPeso());
    }

    @Test
    void igualarNoEsProgreso() {
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 40, 10), series(3, 40, 10));
        assertEquals(ResultadoSobrecarga.NO_LOGRADA, e.resultado());
        assertEquals(0, e.volumenFaltante(), 1e-9);
        assertEquals(1, e.repsNecesarias()); // floor(0/40) + 1
    }

    @Test
    void menosRepsMuestraFaltanteYRepsNecesarias() {
        // 1200 -> 1080: faltan 120 kg -> floor(120/40)+1 = 4 reps
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 40, 10), series(3, 40, 9));
        assertEquals(ResultadoSobrecarga.NO_LOGRADA, e.resultado());
        assertEquals(120, e.volumenFaltante(), 1e-9);
        assertEquals(4, e.repsNecesarias());
        assertEquals(40.0, e.pesoReferencia(), 1e-9);
    }

    @Test
    void faltan180con40kgSon5Reps() {
        // anterior = 480 + 480 + 440 = 1400; hoy = 20 + 400 + 400 + 400 = 1220 -> faltan 180, última serie a 40 kg
        List<SerieDato> anterior = List.of(new SerieDato(40, 12), new SerieDato(40, 12), new SerieDato(40, 11));
        List<SerieDato> hoy = List.of(new SerieDato(20, 1), new SerieDato(40, 10), new SerieDato(40, 10), new SerieDato(40, 10));
        Evaluacion e = EvaluadorSobrecarga.evaluar(anterior, hoy);
        assertEquals(180, e.volumenFaltante(), 1e-9);
        assertEquals(5, e.repsNecesarias()); // floor(4.5) + 1
    }

    @Test
    void faltan160con40kgSon5RepsPorqueIgualarNoCuenta() {
        // anterior 1360, hoy 1200 -> faltan 160 -> floor(4) + 1 = 5
        List<SerieDato> anterior = List.of(new SerieDato(40, 12), new SerieDato(40, 11), new SerieDato(40, 11));
        Evaluacion e = EvaluadorSobrecarga.evaluar(anterior, series(3, 40, 10));
        assertEquals(160, e.volumenFaltante(), 1e-9);
        assertEquals(5, e.repsNecesarias());
    }

    @Test
    void conDiscosDeDosYMedioCalculaBien() {
        // anterior 3 x 10 @ 22.5 = 675; hoy 3 x 9 @ 22.5 = 607.5 -> faltan 67.5 -> floor(3) + 1 = 4
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 22.5, 10), series(3, 22.5, 9));
        assertEquals(67.5, e.volumenFaltante(), 1e-9);
        assertEquals(4, e.repsNecesarias());
    }

    @Test
    void usaElPesoDeLaUltimaSerieDeHoy() {
        // anterior 1200; hoy 40x5 + 40x8 + 30x10 = 820 -> faltan 380 con 30 kg -> floor(12.67) + 1 = 13
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 40, 10), List.of(
                new SerieDato(40, 5), new SerieDato(40, 8), new SerieDato(30, 10)));
        assertEquals(380, e.volumenFaltante(), 1e-9);
        assertEquals(13, e.repsNecesarias());
        assertEquals(30.0, e.pesoReferencia(), 1e-9);
    }

    @Test
    void pesoCorporalComparaRepsTotales() {
        Evaluacion igual = EvaluadorSobrecarga.evaluar(series(3, 0, 10), series(3, 0, 10));
        assertEquals(ResultadoSobrecarga.NO_LOGRADA, igual.resultado());
        assertTrue(igual.comparaPorReps());
        assertEquals(1, igual.repsNecesarias());

        Evaluacion mejor = EvaluadorSobrecarga.evaluar(series(3, 0, 10), List.of(
                new SerieDato(0, 11), new SerieDato(0, 10), new SerieDato(0, 10)));
        assertEquals(ResultadoSobrecarga.LOGRADA, mejor.resultado());
    }

    @Test
    void lastrarUnEjercicioDePesoCorporalEsProgreso() {
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 0, 10), series(3, 5, 6));
        assertEquals(ResultadoSobrecarga.LOGRADA, e.resultado());
        assertTrue(e.superoPeso());
    }

    @Test
    void sinSeriesHoyNoHayRepsNecesariasSiElPesoEsCero() {
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 40, 10), List.of());
        assertEquals(ResultadoSobrecarga.NO_LOGRADA, e.resultado());
        assertEquals(1200, e.volumenFaltante(), 1e-9);
        assertNull(e.repsNecesarias());
    }

    @Test
    void elDropsetSumaVolumenYRepsPeroNoPesoMaximo() {
        // RN-48: 3x10 @ 40 = 1200; hoy igual + bajada de 30 x 6 en la última = 1380
        List<SerieDato> hoy = new ArrayList<>(series(2, 40, 10));
        hoy.add(new SerieDato(40, 10, List.of(new SerieDato(30, 6))));
        Evaluacion e = EvaluadorSobrecarga.evaluar(series(3, 40, 10), hoy);
        assertEquals(ResultadoSobrecarga.LOGRADA, e.resultado());
        assertTrue(e.superoVolumen());
        assertFalse(e.superoPeso());
        assertEquals(1380, e.volumenHoy(), 1e-9);
        assertEquals(36, e.repsHoy());
        assertEquals(40, e.pesoMaxHoy(), 1e-9);
    }

    private static SerieDato uni(double pesoDer, int repsDer, double pesoIzq, int repsIzq) {
        return new SerieDato(pesoDer, repsDer, List.of(), new SerieDato(pesoIzq, repsIzq));
    }

    @Test
    void unilateralSumaLosDosLadosYElPesoMaximoEsElMayor() {
        // RN-51: 3 × (D 10×10, I 10×10) = 600; hoy el izquierdo subió a 12 kg aunque con menos reps
        List<SerieDato> anterior = List.of(uni(10, 10, 10, 10), uni(10, 10, 10, 10), uni(10, 10, 10, 10));
        List<SerieDato> hoy = List.of(uni(10, 10, 12, 8), uni(10, 10, 12, 8), uni(10, 10, 12, 8));
        Evaluacion e = EvaluadorSobrecarga.evaluar(anterior, hoy);
        assertEquals(ResultadoSobrecarga.LOGRADA, e.resultado());
        assertTrue(e.superoPeso());
        assertFalse(e.superoVolumen());
        assertEquals(588, e.volumenHoy(), 1e-9);
        assertEquals(12, e.pesoMaxHoy(), 1e-9);
        assertEquals(54, e.repsHoy());
    }

    @Test
    void unilateralCalculaLasRepsNecesariasPorLado() {
        // RN-51: faltan 200 kg; una serie adicional mueve 10 + 10 kg por rep de cada lado → floor(200/20)+1 = 11
        List<SerieDato> anterior = List.of(uni(10, 10, 10, 10), uni(10, 10, 10, 10), uni(10, 10, 10, 10));
        Evaluacion e = EvaluadorSobrecarga.evaluar(anterior, List.of(uni(10, 10, 10, 10), uni(10, 10, 10, 10)));
        assertEquals(ResultadoSobrecarga.NO_LOGRADA, e.resultado());
        assertTrue(e.porLado());
        assertEquals(200, e.volumenFaltante(), 1e-9);
        assertEquals(11, e.repsNecesarias());
        assertEquals(10, e.pesoReferencia(), 1e-9);
    }

    @Test
    void unilateralAPesoCorporalRepartelasRepsEntreLosLados() {
        // 3 × (D 10, I 10) = 60 reps; hoy 50 → faltan 11 → 6 por lado
        List<SerieDato> anterior = List.of(uni(0, 10, 0, 10), uni(0, 10, 0, 10), uni(0, 10, 0, 10));
        List<SerieDato> hoy = List.of(uni(0, 10, 0, 10), uni(0, 10, 0, 10), uni(0, 5, 0, 5));
        Evaluacion e = EvaluadorSobrecarga.evaluar(anterior, hoy);
        assertTrue(e.comparaPorReps());
        assertEquals(6, e.repsNecesarias());
    }
}
