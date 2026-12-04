package com.juanhernandez.sobrecarga.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

/** Un entrenamiento. Sin {@code finalizadaEn} está en curso (RN-09). */
@Entity
@Table(name = "sesion", indexes = {
        @Index(name = "ix_sesion_dia", columnList = "dia_rutina_id"),
        @Index(name = "ix_sesion_fecha", columnList = "fecha")
})
public class Sesion {

    /** Lo genera el teléfono (UUID) para poder crear sesiones sin conexión. */
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "dia_rutina_id", nullable = false, length = 36)
    private String diaRutinaId;

    /** RN-38: fecha local del teléfono al empezar. */
    @Column(nullable = false)
    private LocalDate fecha;

    @Column(name = "iniciada_en", nullable = false)
    private Instant iniciadaEn;

    @Column(name = "finalizada_en")
    private Instant finalizadaEn;

    protected Sesion() {
    }

    public Sesion(String id, String diaRutinaId, LocalDate fecha, Instant iniciadaEn) {
        this.id = id;
        this.diaRutinaId = diaRutinaId;
        this.fecha = fecha;
        this.iniciadaEn = iniciadaEn;
    }

    public Sesion(String id, String diaRutinaId, LocalDate fecha, Instant iniciadaEn, Instant finalizadaEn) {
        this(id, diaRutinaId, fecha, iniciadaEn);
        this.finalizadaEn = finalizadaEn;
    }

    public String getId() {
        return id;
    }

    public String getDiaRutinaId() {
        return diaRutinaId;
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public Instant getIniciadaEn() {
        return iniciadaEn;
    }

    public Instant getFinalizadaEn() {
        return finalizadaEn;
    }

    public boolean enCurso() {
        return finalizadaEn == null;
    }

    public void finalizar(Instant cuando) {
        this.finalizadaEn = cuando;
    }
}
