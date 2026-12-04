package com.juanhernandez.sobrecarga.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Un día del ciclo de la rutina (RN-01). Archivado = fuera del ciclo, con historial (RN-05). */
@Entity
@Table(name = "dia_rutina")
public class DiaRutina {

    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false)
    private int orden;

    @Column(nullable = false, length = 40)
    private String nombre;

    @Column(nullable = false)
    private boolean activo = true;

    protected DiaRutina() {
    }

    public DiaRutina(String id, int orden, String nombre) {
        this.id = id;
        this.orden = orden;
        this.nombre = nombre;
        this.activo = true;
    }

    public DiaRutina(String id, int orden, String nombre, boolean activo) {
        this(id, orden, nombre);
        this.activo = activo;
    }

    public String getId() {
        return id;
    }

    public int getOrden() {
        return orden;
    }

    public void setOrden(int orden) {
        this.orden = orden;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public boolean isActivo() {
        return activo;
    }

    public void archivar() {
        this.activo = false;
    }
}
