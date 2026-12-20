package com.juanhernandez.sobrecarga.api;

import com.juanhernandez.sobrecarga.dominio.Evaluacion;
import com.juanhernandez.sobrecarga.dominio.Medida;
import com.juanhernandez.sobrecarga.dominio.Unidad;
import com.juanhernandez.sobrecarga.modelo.DropSerie;
import com.juanhernandez.sobrecarga.modelo.LadoSerie;
import com.juanhernandez.sobrecarga.modelo.Serie;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Contrato JSON de sesiones, series, inicio, calendario y planes. */
public final class SesionDtos {

    private SesionDtos() {
    }

    /** Una bajada de un dropset (RN-47). `peso` en kg; `unidad` = la del registro. */
    public record DropDto(
            @DecimalMin("0") @DecimalMax("1000") double peso,
            @Min(1) @Max(200) int reps,
            Unidad unidad) {
        public static DropDto de(DropSerie d) {
            return new DropDto(d.getPeso(), d.getReps(), d.getUnidad());
        }
    }

    /** RN-50: un lado de una serie unilateral. `peso` en kg; `reps` = segundos en ejercicios por tiempo. */
    public record LadoDto(
            @DecimalMin("0") @DecimalMax("1000") double peso,
            @Min(1) @Max(36000) int reps,
            Unidad unidad) {
        public static LadoDto de(LadoSerie l) {
            return l == null ? null : new LadoDto(l.peso(), l.reps(), l.unidad());
        }
    }

    /**
     * `peso` siempre en kg; `unidad` es la unidad en que se registró (RN-39); `drops` = dropset (RN-47).
     * RN-50: en una serie unilateral `peso`/`reps` son del lado derecho e `izquierda` el otro lado.
     */
    public record SerieDto(String id, String sesionId, String ejercicioId, int numero, double peso, int reps,
                           Integer descansoSeg, boolean adicional, Unidad unidad, List<DropDto> drops,
                           LadoDto izquierda, Integer transicionSeg, String desglose) {
        public static SerieDto de(Serie s) {
            return new SerieDto(s.getId(), s.getSesionId(), s.getEjercicioId(), s.getNumero(), s.getPeso(),
                    s.getReps(), s.getDescansoSeg(), s.isAdicional(), s.getUnidad(),
                    s.getDrops().stream().map(DropDto::de).toList(), LadoDto.de(s.getIzquierda()),
                    s.getTransicionSeg(), s.getDesglose());
        }
    }

    public record DiaCicloDto(String id, int posicion, String nombre) {
    }

    public record SesionActivaDto(String id, String diaRutinaId, LocalDate fecha, Instant iniciadaEn,
                                  List<SerieDto> series, List<SustitucionDto> sustituciones) {
    }

    /** RN-67: en la sesión, {@code ejercicioOriginalId} se hizo con {@code ejercicioId} en su lugar. */
    public record SustitucionDto(String ejercicioOriginalId, String ejercicioId, String nombre, Medida medida,
                                 boolean unilateral) {
    }

    /**
     * RN-67: hacer otro ejercicio en lugar de uno del día. Si {@code ejercicioId} no existe en el catálogo, se
     * crea con {@code nombre}, {@code medida} y {@code unilateral} (el id lo genera el teléfono).
     */
    public record SustituirRequest(
            @NotBlank @Size(max = 36) String ejercicioId,
            @Size(max = 60) String nombre,
            Medida medida,
            Boolean unilateral) {
    }

    public record InicioDto(List<DiaCicloDto> dias, String diaSugeridoId, SesionActivaDto sesionActiva,
                            LocalDate primeraFecha) {
    }

    public record DiaCalendarioDto(LocalDate fecha, String sesionId, String diaRutinaId, String diaNombre) {
    }

    public record AnteriorDto(String sesionId, LocalDate fecha, List<SerieDto> series) {
    }

    public record PlanEjercicioDto(String ejercicioId, String nombre, int orden, int seriesObjetivo, int repsMin,
                                   int repsMax, double pesoBase, Unidad unidad, Medida medida, boolean unilateral,
                                   AnteriorDto anterior, int sesionesSinSobrecarga, String anteriorDia,
                                   String enLugarDeId, String enLugarDeNombre) {
    }

    public record PlanDiaDto(String diaRutinaId, List<PlanEjercicioDto> ejercicios) {
    }

    public record ResumenEjercicioDto(String ejercicioId, String nombre, Medida medida, boolean unilateral,
                                      List<SerieDto> hoy, AnteriorDto anterior, Evaluacion evaluacion,
                                      String enLugarDe) {
    }

    public record ResumenSesionDto(String id, String diaRutinaId, String diaNombre, LocalDate fecha,
                                   Instant iniciadaEn, Instant finalizadaEn, Instant entrenoInicio,
                                   Instant entrenoFin, List<ResumenEjercicioDto> ejercicios) {
    }

    public record CrearSesionRequest(
            @NotBlank @Size(max = 36) String diaRutinaId,
            @NotNull LocalDate fecha,
            @NotNull Instant iniciadaEn) {
    }

    /** RN-53: `entrenoInicio`/`entrenoFin` = del "Empezar" del primer ejercicio al final del último. */
    public record FinalizarSesionRequest(Instant finalizadaEn, Instant entrenoInicio, Instant entrenoFin) {
    }

    public record FinalizarSesionResponse(boolean descartada) {
    }

    /**
     * RN-18: peso 0–1000 kg, reps 1–200 (o segundos hasta 10 h en ejercicios por tiempo, RN-45; lo valida el
     * servicio). RN-39: `peso` en kg; `unidad` (null = kg) es la del registro. RN-47: hasta 5 bajadas de dropset.
     * RN-64: `transicionSeg` = descanso entre ejercicios, solo en la primera serie de un ejercicio.
     * RN-68: `desglose` = partes del peso en distintas unidades ("20:KG+25:LB"); `peso` es su total en kg.
     */
    public record GuardarSerieRequest(
            @NotBlank @Size(max = 36) String sesionId,
            @NotBlank @Size(max = 36) String ejercicioId,
            @Min(1) @Max(100) int numero,
            @DecimalMin("0") @DecimalMax("1000") double peso,
            @Min(1) @Max(36000) int reps,
            Integer descansoSeg,
            boolean adicional,
            Unidad unidad,
            @Size(max = 5) List<@Valid DropDto> drops,
            @Valid LadoDto izquierda,
            Integer transicionSeg,
            @Size(max = 120) String desglose) {
    }
}
