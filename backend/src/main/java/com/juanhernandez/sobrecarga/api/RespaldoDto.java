package com.juanhernandez.sobrecarga.api;

import com.juanhernandez.sobrecarga.dominio.Medida;
import com.juanhernandez.sobrecarga.dominio.Unidad;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** RN-38: todo el contenido de la base de datos, para exportar e importar. */
public record RespaldoDto(
        int version,
        Instant exportadoEn,
        List<EjercicioR> ejercicios,
        List<DiaR> dias,
        List<EjercicioDiaR> ejerciciosDia,
        List<SesionR> sesiones,
        List<SerieR> series) {

    public static final int VERSION_ACTUAL = 1;

    public record EjercicioR(String id, String nombre, Medida medida) {
    }

    public record DiaR(String id, int orden, String nombre, boolean activo) {
    }

    public record EjercicioDiaR(String id, String diaId, String ejercicioId, int orden, int seriesObjetivo,
                                int repsMin, int repsMax, double pesoBase, Unidad unidad) {
    }

    public record SesionR(String id, String diaRutinaId, LocalDate fecha, Instant iniciadaEn, Instant finalizadaEn) {
    }

    public record SerieR(String id, String sesionId, String ejercicioId, int numero, double peso, int reps,
                         Integer descansoSeg, boolean adicional, Instant registradaEn, Unidad unidad,
                         List<DropR> drops) {
    }

    /** RN-47. Respaldos antiguos no traen `drops`: se importan como series normales. */
    public record DropR(double peso, int reps, Unidad unidad) {
    }
}
