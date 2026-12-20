package com.juanhernandez.sobrecarga.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/**
 * RN-68: en una sesión, un ejercicio del día se hizo con otro en su lugar (p. ej. porque la máquina estaba
 * ocupada). Las series quedan con el ejercicio sustituto; el original no se toca y su historial sigue intacto.
 */
@Entity
@Table(name = "sustitucion", indexes = @Index(name = "ix_sustitucion_sesion", columnList = "sesion_id"))
public class Sustitucion {

    /** sesionId + "|" + ejercicioOriginalId: una sustitución por ejercicio y sesión. */
    @Id
    @Column(length = 80)
    private String id;

    @Column(name = "sesion_id", nullable = false, length = 36)
    private String sesionId;

    @Column(name = "ejercicio_original_id", nullable = false, length = 36)
    private String ejercicioOriginalId;

    @Column(name = "ejercicio_id", nullable = false, length = 36)
    private String ejercicioId;

    protected Sustitucion() {
    }

    public Sustitucion(String sesionId, String ejercicioOriginalId, String ejercicioId) {
        this.id = clave(sesionId, ejercicioOriginalId);
        this.sesionId = sesionId;
        this.ejercicioOriginalId = ejercicioOriginalId;
        this.ejercicioId = ejercicioId;
    }

    public static String clave(String sesionId, String ejercicioOriginalId) {
        return sesionId + "|" + ejercicioOriginalId;
    }

    public String getId() {
        return id;
    }

    public String getSesionId() {
        return sesionId;
    }

    public String getEjercicioOriginalId() {
        return ejercicioOriginalId;
    }

    public String getEjercicioId() {
        return ejercicioId;
    }

    public void cambiarEjercicio(String ejercicioId) {
        this.ejercicioId = ejercicioId;
    }
}
