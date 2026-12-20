package com.juanhernandez.sobrecarga.api;

import com.juanhernandez.sobrecarga.dominio.Frecuencia;
import com.juanhernandez.sobrecarga.dominio.Medida;
import com.juanhernandez.sobrecarga.dominio.Unidad;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * RN-38: todo el contenido de la base de datos, para exportar e importar, menos las fotos de progreso (RN-62),
 * que harían el archivo enorme.
 */
public record RespaldoDto(
        int version,
        Instant exportadoEn,
        List<EjercicioR> ejercicios,
        List<DiaR> dias,
        List<EjercicioDiaR> ejerciciosDia,
        List<SesionR> sesiones,
        List<SerieR> series,
        List<PesoCorporalR> pesosCorporales,
        PerfilR perfil,
        List<SustitucionR> sustituciones) {

    public static final int VERSION_ACTUAL = 1;

    /** `unilateral` (RN-50) es null en respaldos antiguos. */
    public record EjercicioR(String id, String nombre, Medida medida, Boolean unilateral) {
    }

    public record DiaR(String id, int orden, String nombre, boolean activo) {
    }

    public record EjercicioDiaR(String id, String diaId, String ejercicioId, int orden, int seriesObjetivo,
                                int repsMin, int repsMax, double pesoBase, Unidad unidad) {
    }

    /** `entrenoInicio`/`entrenoFin` (RN-53) son null en respaldos antiguos. */
    public record SesionR(String id, String diaRutinaId, LocalDate fecha, Instant iniciadaEn, Instant finalizadaEn,
                          Instant entrenoInicio, Instant entrenoFin) {
    }

    public record SerieR(String id, String sesionId, String ejercicioId, int numero, double peso, int reps,
                         Integer descansoSeg, boolean adicional, Instant registradaEn, Unidad unidad,
                         List<DropR> drops, DropR izquierda, Integer transicionSeg, String desglose) {
    }

    /** RN-67. Null en respaldos antiguos. */
    public record SustitucionR(String sesionId, String ejercicioOriginalId, String ejercicioId) {
    }

    /** RN-54. Null en respaldos antiguos. */
    public record PesoCorporalR(LocalDate fecha, double peso, Unidad unidad, Instant registradoEn) {
    }

    /** RN-47 (y RN-50 para el lado izquierdo). Respaldos antiguos no los traen: se importan como series normales. */
    public record DropR(double peso, int reps, Unidad unidad) {
    }

    /** RN-56 y RN-58. Null en respaldos antiguos. */
    public record PerfilR(Double alturaCm, Frecuencia recordatorioPeso, Integer diaPeso, Frecuencia recordatorioFotos,
                          Integer diaFotos) {
    }
}
