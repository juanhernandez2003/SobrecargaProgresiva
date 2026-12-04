package com.juanhernandez.sobrecarga.dominio;

/** Lo único que la regla de sobrecarga necesita de una serie: peso (kg) y repeticiones. */
public record SerieDato(double peso, int reps) {

    public double volumen() {
        return peso * reps;
    }
}
