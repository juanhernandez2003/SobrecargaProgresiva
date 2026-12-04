package com.juanhernandez.sobrecarga.modelo;

import com.juanhernandez.sobrecarga.dominio.Unidad;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** Configuración de un ejercicio dentro de un día de rutina (RN-02). */
@Entity
@Table(name = "ejercicio_dia", indexes = @Index(name = "ix_ejercicio_dia_dia", columnList = "dia_id"))
public class EjercicioDia {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "dia_id", nullable = false, length = 36)
    private String diaId;

    @Column(name = "ejercicio_id", nullable = false, length = 36)
    private String ejercicioId;

    @Column(nullable = false)
    private int orden;

    @Column(name = "series_objetivo", nullable = false)
    private int seriesObjetivo;

    @Column(name = "reps_min", nullable = false)
    private int repsMin;

    @Column(name = "reps_max", nullable = false)
    private int repsMax;

    /** En kg (RN-39). */
    @Column(name = "peso_base", nullable = false)
    private double pesoBase;

    /** Unidad preferida del ejercicio (RN-02, RN-40). Null en filas antiguas = kg. */
    @Enumerated(EnumType.STRING)
    @Column(length = 2)
    private Unidad unidad;

    protected EjercicioDia() {
    }

    public EjercicioDia(String id, String diaId, String ejercicioId, int orden,
                        int seriesObjetivo, int repsMin, int repsMax, double pesoBase, Unidad unidad) {
        this.id = id;
        this.diaId = diaId;
        this.ejercicioId = ejercicioId;
        this.orden = orden;
        configurar(seriesObjetivo, repsMin, repsMax, pesoBase, unidad);
    }

    public final void configurar(int seriesObjetivo, int repsMin, int repsMax, double pesoBase, Unidad unidad) {
        this.unidad = Unidad.oKg(unidad);
        this.seriesObjetivo = seriesObjetivo;
        this.repsMin = repsMin;
        this.repsMax = repsMax;
        this.pesoBase = pesoBase;
    }

    public String getId() {
        return id;
    }

    public String getDiaId() {
        return diaId;
    }

    public String getEjercicioId() {
        return ejercicioId;
    }

    public int getOrden() {
        return orden;
    }

    public void setOrden(int orden) {
        this.orden = orden;
    }

    public int getSeriesObjetivo() {
        return seriesObjetivo;
    }

    public int getRepsMin() {
        return repsMin;
    }

    public int getRepsMax() {
        return repsMax;
    }

    public double getPesoBase() {
        return pesoBase;
    }

    public Unidad getUnidad() {
        return Unidad.oKg(unidad);
    }
}
