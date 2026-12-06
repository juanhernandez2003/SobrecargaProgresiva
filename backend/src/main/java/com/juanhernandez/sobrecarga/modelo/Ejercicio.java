package com.juanhernandez.sobrecarga.modelo;

import com.juanhernandez.sobrecarga.dominio.Medida;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Catálogo de ejercicios. Único por nombre normalizado (RN-03). */
@Entity
@Table(name = "ejercicio")
public class Ejercicio {

    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false, length = 60)
    private String nombre;

    @Column(name = "nombre_normalizado", nullable = false, unique = true, length = 60)
    private String nombreNormalizado;

    /** RN-44: formato del ejercicio. Null en filas antiguas = repeticiones. */
    @Enumerated(EnumType.STRING)
    @Column(length = 6)
    private Medida medida;

    /** RN-50: se registra por lado (izquierdo y derecho). Null en filas antiguas = no. */
    @Column
    private Boolean unilateral;

    protected Ejercicio() {
    }

    public Ejercicio(String id, String nombre, String nombreNormalizado, Medida medida) {
        this.id = id;
        this.nombre = nombre;
        this.nombreNormalizado = nombreNormalizado;
        this.medida = Medida.oReps(medida);
    }

    public String getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getNombreNormalizado() {
        return nombreNormalizado;
    }

    public Medida getMedida() {
        return Medida.oReps(medida);
    }

    public boolean isUnilateral() {
        return Boolean.TRUE.equals(unilateral);
    }

    public void cambiarUnilateral(boolean unilateral) {
        this.unilateral = unilateral;
    }

    public void cambiarMedida(Medida medida) {
        this.medida = Medida.oReps(medida);
    }

    public void renombrar(String nombre, String nombreNormalizado) {
        this.nombre = nombre;
        this.nombreNormalizado = nombreNormalizado;
    }
}
