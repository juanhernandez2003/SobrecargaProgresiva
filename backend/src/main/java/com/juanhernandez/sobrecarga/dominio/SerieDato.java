package com.juanhernandez.sobrecarga.dominio;

import java.util.List;

/**
 * Lo único que la regla de sobrecarga necesita de una serie: peso (kg) y repeticiones; las bajadas de su dropset
 * (RN-48), que suman al volumen y a las reps totales pero no al peso máximo; y, si es unilateral (RN-51), el lado
 * izquierdo, que suma al volumen, a las reps y también cuenta para el peso máximo.
 */
public record SerieDato(double peso, int reps, List<SerieDato> drops, SerieDato izquierda) {

    public SerieDato {
        drops = drops == null ? List.of() : List.copyOf(drops);
    }

    public SerieDato(double peso, int reps) {
        this(peso, reps, List.of(), null);
    }

    public SerieDato(double peso, int reps, List<SerieDato> drops) {
        this(peso, reps, drops, null);
    }

    public boolean unilateral() {
        return izquierda != null;
    }

    public double volumen() {
        return peso * reps + drops.stream().mapToDouble(SerieDato::volumen).sum()
                + (izquierda == null ? 0 : izquierda.volumen());
    }

    public int repsTotales() {
        return reps + drops.stream().mapToInt(SerieDato::repsTotales).sum()
                + (izquierda == null ? 0 : izquierda.repsTotales());
    }

    public double pesoMaximo() {
        return izquierda == null ? peso : Math.max(peso, izquierda.peso());
    }
}
