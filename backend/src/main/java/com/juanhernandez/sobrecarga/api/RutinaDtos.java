package com.juanhernandez.sobrecarga.api;

import com.juanhernandez.sobrecarga.dominio.Medida;
import com.juanhernandez.sobrecarga.dominio.Unidad;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Contrato JSON de la configuración de la rutina. */
public final class RutinaDtos {

    private RutinaDtos() {
    }

    public record EjercicioDiaDto(String id, String ejercicioId, String nombre, int orden, int seriesObjetivo,
                                  int repsMin, int repsMax, double pesoBase, Unidad unidad, Medida medida,
                                  boolean unilateral) {
    }

    public record DiaDto(String id, int posicion, String nombre, List<EjercicioDiaDto> ejercicios) {
    }

    public record RutinaDto(List<DiaDto> dias) {
    }

    /** Catálogo; `medida` y `unilateral` sirven para elegir un sustituto (RN-67). */
    public record EjercicioDto(String id, String nombre, Medida medida, boolean unilateral) {
    }

    public record NombreDiaRequest(@NotBlank @Size(max = 40) String nombre) {
    }

    /**
     * RN-02: series 1–10, rango mín ≤ máx, peso base 0–1000 kg, unidad preferida (null = kg).
     * RN-44/45: con medida TIEMPO el rango va en segundos (hasta 10 h); con REPS hasta 100 (lo valida el servicio).
     * RN-50: unilateral (null = no cambiar; al crear, no).
     */
    public record EjercicioDiaRequest(
            @NotBlank @Size(max = 60) String nombre,
            @Min(1) @Max(10) int seriesObjetivo,
            @Min(1) @Max(36000) int repsMin,
            @Min(1) @Max(36000) int repsMax,
            @DecimalMin("0") @DecimalMax("1000") double pesoBase,
            Unidad unidad,
            Medida medida,
            Boolean unilateral) {
    }

    public record OrdenRequest(@NotNull List<String> ids) {
    }

    public record EliminarDiaResponse(boolean archivado, RutinaDto rutina) {
    }
}
