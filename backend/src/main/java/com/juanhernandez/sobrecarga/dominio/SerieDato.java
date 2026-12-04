package com.juanhernandez.sobrecarga.dominio;

import java.util.List;

/**
 * Lo único que la regla de sobrecarga necesita de una serie: peso (kg), repeticiones y las bajadas de su dropset
 * (RN-48), que suman al volumen y a las reps totales pero no al peso máximo.
 */
public record SerieDato(double peso, int reps, List<SerieDato> drops) {

    public SerieDato {
        drops = drops == null ? List.of() : List.copyOf(drops);
    }

    public SerieDato(double peso, int reps) {
        this(peso, reps, List.of());
    }

    public double volumen() {
        return peso * reps + drops.stream().mapToDouble(SerieDato::volumen).sum();
    }

    public int repsTotales() {
        return reps + drops.stream().mapToInt(SerieDato::repsTotales).sum();
    }
}
