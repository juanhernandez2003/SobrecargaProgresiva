package com.juanhernandez.sobrecarga.modelo;

import com.juanhernandez.sobrecarga.dominio.Unidad;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

/** RN-54: un registro de peso corporal, uno por fecha. */
@Entity
@Table(name = "peso_corporal")
public class PesoCorporal {

    /** Fecha local del teléfono. */
    @Id
    private LocalDate fecha;

    /** Siempre en kg, con precisión completa (como RN-39). */
    @Column(nullable = false)
    private double peso;

    @Enumerated(EnumType.STRING)
    @Column(length = 2)
    private Unidad unidad;

    @Column(name = "registrado_en", nullable = false)
    private Instant registradoEn;

    protected PesoCorporal() {
    }

    public PesoCorporal(LocalDate fecha, double peso, Unidad unidad, Instant registradoEn) {
        this.fecha = fecha;
        this.registradoEn = registradoEn;
        actualizar(peso, unidad);
    }

    public void actualizar(double peso, Unidad unidad) {
        this.peso = peso;
        this.unidad = Unidad.oKg(unidad);
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public double getPeso() {
        return peso;
    }

    public Unidad getUnidad() {
        return Unidad.oKg(unidad);
    }

    public Instant getRegistradoEn() {
        return registradoEn;
    }
}
