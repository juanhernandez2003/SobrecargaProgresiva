package com.juanhernandez.sobrecarga.modelo;

import com.juanhernandez.sobrecarga.dominio.EtiquetaFoto;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

/**
 * RN-59: datos de una foto de progreso. La imagen va en {@link FotoDatos} (otra tabla) para que listar las fotos
 * no cargue los bytes.
 */
@Entity
@Table(name = "foto_progreso", indexes = @Index(name = "idx_foto_fecha", columnList = "fecha"))
public class FotoProgreso {

    /** Lo genera el teléfono, así reenviar la misma foto no la duplica. */
    @Id
    private String id;

    @Column(nullable = false)
    private LocalDate fecha;

    @Enumerated(EnumType.STRING)
    @Column(length = 8)
    private EtiquetaFoto etiqueta;

    @Column(nullable = false)
    private int ancho;

    @Column(nullable = false)
    private int alto;

    /** Bytes de la imagen más la miniatura: lo que ocupa en la base (RN-61). */
    @Column(nullable = false)
    private long bytes;

    @Column(name = "creada_en", nullable = false)
    private Instant creadaEn;

    protected FotoProgreso() {
    }

    public FotoProgreso(String id, Instant creadaEn) {
        this.id = id;
        this.creadaEn = creadaEn;
    }

    public void actualizar(LocalDate fecha, EtiquetaFoto etiqueta) {
        this.fecha = fecha;
        this.etiqueta = etiqueta;
    }

    public void cambiarImagen(int ancho, int alto, long bytes) {
        this.ancho = ancho;
        this.alto = alto;
        this.bytes = bytes;
    }

    public String getId() {
        return id;
    }

    public LocalDate getFecha() {
        return fecha;
    }

    public EtiquetaFoto getEtiqueta() {
        return etiqueta;
    }

    public int getAncho() {
        return ancho;
    }

    public int getAlto() {
        return alto;
    }

    public long getBytes() {
        return bytes;
    }

    public Instant getCreadaEn() {
        return creadaEn;
    }
}
