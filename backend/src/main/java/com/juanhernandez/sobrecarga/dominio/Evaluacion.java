package com.juanhernandez.sobrecarga.dominio;

/**
 * Resultado de comparar un ejercicio de hoy contra la sesión anterior.
 *
 * @param superoPeso      el peso máximo de hoy supera al anterior
 * @param superoVolumen   el volumen de hoy supera al anterior (o las reps totales, si {@code comparaPorReps})
 * @param comparaPorReps  ambas sesiones fueron a peso corporal (volumen 0), así que se comparan reps totales
 * @param volumenFaltante kg de volumen que faltan para superar la sesión anterior (0 si no aplica)
 * @param repsNecesarias  reps necesarias en una serie adicional para superarla (RN-29); null si no aplica
 * @param pesoReferencia  peso con el que se calcularon las reps necesarias (el de la última serie de hoy)
 */
public record Evaluacion(
        ResultadoSobrecarga resultado,
        double volumenAnterior,
        double volumenHoy,
        double pesoMaxAnterior,
        double pesoMaxHoy,
        int repsAnterior,
        int repsHoy,
        boolean superoPeso,
        boolean superoVolumen,
        boolean comparaPorReps,
        double volumenFaltante,
        Integer repsNecesarias,
        Double pesoReferencia) {

    public boolean lograda() {
        return resultado == ResultadoSobrecarga.LOGRADA;
    }
}
