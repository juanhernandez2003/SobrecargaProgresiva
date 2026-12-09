package com.juanhernandez.sobrecarga.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** RN-59: los bytes de una foto (JPEG comprimido en el teléfono) y su miniatura. Mismo id que la foto. */
@Entity
@Table(name = "foto_datos")
public class FotoDatos {

    @Id
    private String id;

    /** En PostgreSQL es bytea. */
    @Column(nullable = false, length = 10_000_000)
    private byte[] imagen;

    @Column(nullable = false, length = 1_000_000)
    private byte[] miniatura;

    protected FotoDatos() {
    }

    public FotoDatos(String id, byte[] imagen, byte[] miniatura) {
        this.id = id;
        this.imagen = imagen;
        this.miniatura = miniatura;
    }

    public void reemplazar(byte[] imagen, byte[] miniatura) {
        this.imagen = imagen;
        this.miniatura = miniatura;
    }

    public String getId() {
        return id;
    }

    public byte[] getImagen() {
        return imagen;
    }

    public byte[] getMiniatura() {
        return miniatura;
    }
}
