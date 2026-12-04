package com.juanhernandez.sobrecarga.api;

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
                                  int repsMin, int repsMax, double pesoBase, Unidad unidad) {
    }

    public record DiaDto(String id, int posicion, String nombre, List<EjercicioDiaDto> ejercicios) {
    }

    public record RutinaDto(List<DiaDto> dias) {
    }

    public record EjercicioDto(String id, String nombre) {
    }

    public record NombreDiaRequest(@NotBlank @Size(max = 40) String nombre) {
    }

    /** RN-02: series 1–10, reps 1–100 (mín ≤ máx), peso base 0–1000 kg, unidad preferida (null = kg). */
    public record EjercicioDiaRequest(
            @NotBlank @Size(max = 60) String nombre,
            @Min(1) @Max(10) int seriesObjetivo,
            @Min(1) @Max(100) int repsMin,
            @Min(1) @Max(100) int repsMax,
            @DecimalMin("0") @DecimalMax("1000") double pesoBase,
            Unidad unidad) {
    }

    public record OrdenRequest(@NotNull List<String> ids) {
    }

    public record EliminarDiaResponse(boolean archivado, RutinaDto rutina) {
    }
}
