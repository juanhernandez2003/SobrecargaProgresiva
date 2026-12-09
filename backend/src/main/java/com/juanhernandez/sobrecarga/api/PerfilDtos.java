package com.juanhernandez.sobrecarga.api;

import com.juanhernandez.sobrecarga.dominio.EtiquetaFoto;
import com.juanhernandez.sobrecarga.dominio.Frecuencia;
import com.juanhernandez.sobrecarga.modelo.FotoProgreso;
import com.juanhernandez.sobrecarga.modelo.Perfil;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;

/** Contrato JSON del perfil (RN-56, RN-58), las fotos de progreso (RN-59) y el almacenamiento (RN-61). */
public final class PerfilDtos {

    private PerfilDtos() {
    }

    /** Días en ISO: lunes = 1 … domingo = 7. */
    public record PerfilDto(
            @DecimalMin("100") @DecimalMax("250") Double alturaCm,
            Frecuencia recordatorioPeso,
            @Min(1) @Max(7) int diaPeso,
            Frecuencia recordatorioFotos,
            @Min(1) @Max(7) int diaFotos) {
        public static PerfilDto de(Perfil p) {
            return new PerfilDto(p.getAlturaCm(), p.getRecordatorioPeso(), p.getDiaPeso(), p.getRecordatorioFotos(),
                    p.getDiaFotos());
        }
    }

    public record FotoDto(String id, LocalDate fecha, EtiquetaFoto etiqueta, int ancho, int alto, long bytes,
                          Instant creadaEn) {
        public static FotoDto de(FotoProgreso f) {
            return new FotoDto(f.getId(), f.getFecha(), f.getEtiqueta(), f.getAncho(), f.getAlto(), f.getBytes(),
                    f.getCreadaEn());
        }
    }

    /**
     * Subir una foto (imagen y miniatura en JPEG, en base64 dentro del JSON) o, sin imagen, cambiar su fecha o
     * etiqueta.
     */
    public record GuardarFotoRequest(
            @NotNull LocalDate fecha,
            EtiquetaFoto etiqueta,
            byte[] imagen,
            byte[] miniatura,
            @Min(1) @Max(10000) Integer ancho,
            @Min(1) @Max(10000) Integer alto) {
    }

    public record BorrarFotosRequest(@NotNull java.util.List<String> ids) {
    }

    public record BorrarFotosResponse(int borradas) {
    }

    /** RN-61: `usadoBytes` = lo que ocupa la base entera; `porcentaje` = usado / límite × 100. */
    public record AlmacenamientoDto(long usadoBytes, long limiteBytes, long fotosBytes, int fotos, double porcentaje) {
    }
}
