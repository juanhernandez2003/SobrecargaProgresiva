package com.juanhernandez.sobrecarga.modelo;

import com.juanhernandez.sobrecarga.dominio.Unidad;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Una serie registrada. El descanso es el que vino DESPUÉS de ella (RN-22). */
@Entity
@Table(name = "serie", indexes = {
        @Index(name = "ix_serie_sesion", columnList = "sesion_id"),
        @Index(name = "ix_serie_ejercicio", columnList = "ejercicio_id")
})
public class Serie {

    /** Lo genera el teléfono (UUID). */
    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "sesion_id", nullable = false, length = 36)
    private String sesionId;

    @Column(name = "ejercicio_id", nullable = false, length = 36)
    private String ejercicioId;

    @Column(nullable = false)
    private int numero;

    /** Siempre en kg, con precisión completa (RN-39). */
    @Column(nullable = false)
    private double peso;

    @Column(nullable = false)
    private int reps;

    @Column(name = "descanso_seg")
    private Integer descansoSeg;

    /** RN-64: en la primera serie de un ejercicio, el descanso desde la última serie del ejercicio anterior. */
    @Column(name = "transicion_seg")
    private Integer transicionSeg;

    @Column(nullable = false)
    private boolean adicional;

    /**
     * RN-69: cómo se armó el peso cuando suma partes en distintas unidades ("20:KG+25:LB"). {@code peso} es el
     * total en kg. Null en una serie normal.
     */
    @Column(length = 120)
    private String desglose;

    /** Unidad en que se registró (RN-39). Nullable para que filas antiguas migren solas: null = kg. */
    @Enumerated(EnumType.STRING)
    @Column(length = 2)
    private Unidad unidad;

    @Column(name = "registrada_en", nullable = false)
    private Instant registradaEn;

    /** RN-50: lado izquierdo de una serie unilateral (peso en kg). Null en una serie normal. */
    @Column(name = "peso_izq")
    private Double pesoIzq;

    @Column(name = "reps_izq")
    private Integer repsIzq;

    @Enumerated(EnumType.STRING)
    @Column(name = "unidad_izq", length = 2)
    private Unidad unidadIzq;

    /** Bajadas del dropset, en orden (RN-47). Vacía en una serie normal. */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "serie_drop", joinColumns = @JoinColumn(name = "serie_id"))
    @OrderColumn(name = "orden")
    private List<DropSerie> drops = new ArrayList<>();

    protected Serie() {
    }

    public Serie(String id, String sesionId, String ejercicioId, Instant registradaEn) {
        this.id = id;
        this.sesionId = sesionId;
        this.ejercicioId = ejercicioId;
        this.registradaEn = registradaEn;
    }

    public void actualizar(int numero, double peso, int reps, Integer descansoSeg, boolean adicional, Unidad unidad,
                           List<DropSerie> drops, LadoSerie izquierda) {
        this.pesoIzq = izquierda == null ? null : izquierda.peso();
        this.repsIzq = izquierda == null ? null : izquierda.reps();
        this.unidadIzq = izquierda == null ? null : Unidad.oKg(izquierda.unidad());
        this.drops.clear();
        if (drops != null) {
            this.drops.addAll(drops);
        }
        this.unidad = Unidad.oKg(unidad);
        this.numero = numero;
        this.peso = peso;
        this.reps = reps;
        this.descansoSeg = descansoSeg;
        this.adicional = adicional;
    }

    public String getId() {
        return id;
    }

    public String getSesionId() {
        return sesionId;
    }

    public String getEjercicioId() {
        return ejercicioId;
    }

    public int getNumero() {
        return numero;
    }

    public void setNumero(int numero) {
        this.numero = numero;
    }

    public double getPeso() {
        return peso;
    }

    public int getReps() {
        return reps;
    }

    public Integer getDescansoSeg() {
        return descansoSeg;
    }

    public boolean isAdicional() {
        return adicional;
    }

    public Unidad getUnidad() {
        return Unidad.oKg(unidad);
    }

    public Instant getRegistradaEn() {
        return registradaEn;
    }

    /** RN-50: null si la serie no es unilateral. */
    public LadoSerie getIzquierda() {
        return pesoIzq == null || repsIzq == null ? null : new LadoSerie(pesoIzq, repsIzq, Unidad.oKg(unidadIzq));
    }

    public Integer getTransicionSeg() {
        return transicionSeg;
    }

    public void cambiarTransicion(Integer transicionSeg) {
        this.transicionSeg = transicionSeg;
    }

    public String getDesglose() {
        return desglose;
    }

    public void cambiarDesglose(String desglose) {
        this.desglose = desglose;
    }

    public List<DropSerie> getDrops() {
        return Collections.unmodifiableList(drops);
    }
}
