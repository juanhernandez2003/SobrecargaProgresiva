package com.juanhernandez.sobrecarga.modelo;

import com.juanhernandez.sobrecarga.dominio.Frecuencia;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** RN-56 y RN-58: los datos del usuario (una sola fila): altura y configuración de recordatorios. */
@Entity
@Table(name = "perfil")
public class Perfil {

    public static final String ID = "yo";
    /** RN-58: por defecto, peso y fotos cada semana, el domingo (7 en ISO: lunes = 1). */
    public static final int DOMINGO = 7;

    @Id
    private String id;

    @Column(name = "altura_cm")
    private Double alturaCm;

    @Enumerated(EnumType.STRING)
    @Column(name = "recordatorio_peso", length = 10)
    private Frecuencia recordatorioPeso;

    @Column(name = "dia_peso")
    private Integer diaPeso;

    @Enumerated(EnumType.STRING)
    @Column(name = "recordatorio_fotos", length = 10)
    private Frecuencia recordatorioFotos;

    @Column(name = "dia_fotos")
    private Integer diaFotos;

    protected Perfil() {
    }

    public static Perfil porDefecto() {
        Perfil p = new Perfil();
        p.id = ID;
        p.actualizar(null, Frecuencia.SEMANAL, DOMINGO, Frecuencia.SEMANAL, DOMINGO);
        return p;
    }

    public void actualizar(Double alturaCm, Frecuencia recordatorioPeso, int diaPeso, Frecuencia recordatorioFotos,
                           int diaFotos) {
        this.alturaCm = alturaCm;
        this.recordatorioPeso = recordatorioPeso == null ? Frecuencia.SEMANAL : recordatorioPeso;
        this.diaPeso = diaPeso;
        this.recordatorioFotos = recordatorioFotos == null ? Frecuencia.SEMANAL : recordatorioFotos;
        this.diaFotos = diaFotos;
    }

    public Double getAlturaCm() {
        return alturaCm;
    }

    public Frecuencia getRecordatorioPeso() {
        return recordatorioPeso == null ? Frecuencia.SEMANAL : recordatorioPeso;
    }

    public int getDiaPeso() {
        return diaPeso == null ? DOMINGO : diaPeso;
    }

    public Frecuencia getRecordatorioFotos() {
        return recordatorioFotos == null ? Frecuencia.SEMANAL : recordatorioFotos;
    }

    public int getDiaFotos() {
        return diaFotos == null ? DOMINGO : diaFotos;
    }
}
