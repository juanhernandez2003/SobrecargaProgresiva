package com.juanhernandez.sobrecarga.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

    protected Ejercicio() {
    }

    public Ejercicio(String id, String nombre, String nombreNormalizado) {
        this.id = id;
        this.nombre = nombre;
        this.nombreNormalizado = nombreNormalizado;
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

    public void renombrar(String nombre, String nombreNormalizado) {
        this.nombre = nombre;
        this.nombreNormalizado = nombreNormalizado;
    }
}
