package com.juanhernandez.sobrecarga.dominio;

import java.util.List;

/**
 * Regla de sobrecarga progresiva (RN-25 a RN-29, con dropsets RN-48). Lógica pura: sin base de datos ni Spring.
 *
 * <p>El frontend tiene una copia exacta en {@code frontend/src/dominio/sobrecarga.ts} para poder
 * mostrar el pop-up sin esperar a la red. Si cambias esta regla, cambia también esa copia y sus tests.
 */
public final class EvaluadorSobrecarga {

    /** Tolerancia para comparar decimales (2.5 kg, 1.25 kg…). */
    private static final double EPS = 1e-9;

    private EvaluadorSobrecarga() {
    }

    public static Evaluacion evaluar(List<SerieDato> anterior, List<SerieDato> hoy) {
        List<SerieDato> deHoy = hoy == null ? List.of() : hoy;
        double volHoy = redondear(volumen(deHoy));
        double maxHoy = pesoMaximo(deHoy);
        int repsHoy = repsTotales(deHoy);

        // RN-27: sin sesión anterior no hay contra qué comparar.
        if (anterior == null || anterior.isEmpty()) {
            return new Evaluacion(ResultadoSobrecarga.PRIMERA_VEZ, 0, volHoy, 0, maxHoy, 0, repsHoy,
                    false, false, false, 0, null, null);
        }

        double volAnt = redondear(volumen(anterior));
        double maxAnt = pesoMaximo(anterior);
        int repsAnt = repsTotales(anterior);

        // RN-26
        boolean superoPeso = maxHoy > maxAnt + EPS;
        boolean comparaPorReps = volAnt < EPS && volHoy < EPS;
        boolean superoVolumen = comparaPorReps ? repsHoy > repsAnt : volHoy > volAnt + EPS;
        boolean lograda = superoPeso || superoVolumen;

        double faltante = 0;
        Integer repsNecesarias = null;
        Double pesoReferencia = null;

        if (!lograda) {
            if (comparaPorReps) {
                // RN-29 a peso corporal: superar las reps totales por una.
                repsNecesarias = repsAnt - repsHoy + 1;
                pesoReferencia = 0.0;
            } else {
                faltante = redondear(volAnt - volHoy);
                double peso = deHoy.isEmpty() ? 0 : deHoy.get(deHoy.size() - 1).peso();
                if (peso > EPS) {
                    // RN-29: floor(faltante / peso) + 1. Igualar no cuenta, por eso el +1.
                    repsNecesarias = (int) Math.floor(faltante / peso + EPS) + 1;
                    pesoReferencia = peso;
                }
            }
        }

        return new Evaluacion(
                lograda ? ResultadoSobrecarga.LOGRADA : ResultadoSobrecarga.NO_LOGRADA,
                volAnt, volHoy, maxAnt, maxHoy, repsAnt, repsHoy,
                superoPeso, superoVolumen, comparaPorReps, faltante, repsNecesarias, pesoReferencia);
    }

    static double volumen(List<SerieDato> series) {
        return series.stream().mapToDouble(SerieDato::volumen).sum();
    }

    static double pesoMaximo(List<SerieDato> series) {
        return series.stream().mapToDouble(SerieDato::peso).max().orElse(0);
    }

    static int repsTotales(List<SerieDato> series) {
        return series.stream().mapToInt(SerieDato::repsTotales).sum();
    }

    private static double redondear(double valor) {
        return Math.round(valor * 100.0) / 100.0;
    }
}
