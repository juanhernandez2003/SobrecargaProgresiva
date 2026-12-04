package com.juanhernandez.sobrecarga.dominio;

public enum ResultadoSobrecarga {
    /** RN-27: no hay sesión anterior, queda como referencia. */
    PRIMERA_VEZ,
    /** RN-26: superó el peso máximo o el volumen (o las reps totales a peso corporal). */
    LOGRADA,
    /** RN-26: igualó o quedó por debajo en ambos criterios. */
    NO_LOGRADA
}
