package com.juanhernandez.sobrecarga.dominio;

/**
 * Formato de un ejercicio (RN-44). En TIEMPO, el campo "reps" de series y rangos guarda segundos, así la regla
 * de sobrecarga (RN-25 a RN-29) se aplica sin cambios a la plancha o al cardio (RN-46).
 */
public enum Medida {
    REPS(100, 200),
    TIEMPO(36_000, 36_000);

    private final int maxObjetivo;
    private final int maxRegistro;

    Medida(int maxObjetivo, int maxRegistro) {
        this.maxObjetivo = maxObjetivo;
        this.maxRegistro = maxRegistro;
    }

    /** RN-02 / RN-45: máximo del rango objetivo (100 reps o 10 h). */
    public int maxObjetivo() {
        return maxObjetivo;
    }

    /** RN-18 / RN-45: máximo de una serie (200 reps o 10 h). */
    public int maxRegistro() {
        return maxRegistro;
    }

    /** Ejercicios antiguos sin formato son de repeticiones. */
    public static Medida oReps(Medida m) {
        return m == null ? REPS : m;
    }
}
