package com.juanhernandez.sobrecarga.modelo;

import com.juanhernandez.sobrecarga.dominio.Unidad;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

/** Una bajada de un dropset (RN-47): peso menor y las reps que salieron, sin descanso tras la serie. */
@Embeddable
public class DropSerie {

    /** Siempre en kg (RN-39). */
    @Column(nullable = false)
    private double peso;

    @Column(nullable = false)
    private int reps;

    @Enumerated(EnumType.STRING)
    @Column(length = 2)
    private Unidad unidad;

    protected DropSerie() {
    }

    public DropSerie(double peso, int reps, Unidad unidad) {
        this.peso = peso;
        this.reps = reps;
        this.unidad = Unidad.oKg(unidad);
    }

    public double getPeso() {
        return peso;
    }

    public int getReps() {
        return reps;
    }

    public Unidad getUnidad() {
        return Unidad.oKg(unidad);
    }
}
