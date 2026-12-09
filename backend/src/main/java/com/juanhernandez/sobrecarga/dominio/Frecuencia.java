package com.juanhernandez.sobrecarga.dominio;

/** RN-58: cada cuánto se recuerda registrar el peso corporal o las fotos de progreso. */
public enum Frecuencia {
    NUNCA(0), SEMANAL(7), QUINCENAL(14), MENSUAL(28);

    private final int dias;

    Frecuencia(int dias) {
        this.dias = dias;
    }

    public int dias() {
        return dias;
    }
}
