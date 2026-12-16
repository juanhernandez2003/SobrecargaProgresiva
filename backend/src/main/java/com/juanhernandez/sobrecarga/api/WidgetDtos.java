package com.juanhernandez.sobrecarga.api;

import java.time.LocalDate;
import java.util.List;

/**
 * RN-65: lo único que se publica sin API key, para el widget del iPhone. No agregues aquí pesos, reps, fotos, peso
 * corporal ni identificadores: cualquiera con el enlace puede leerlo.
 */
public final class WidgetDtos {

    private WidgetDtos() {
    }

    /** `posicion` = lugar del día en el ciclo (1..N), o null si ese día ya se archivó (RN-05). */
    public record EntrenoWidgetDto(LocalDate fecha, String nombre, Integer posicion) {
    }

    /** `ciclo` = nombres de los días activos en orden; `sugerido` = posición (1..N) del que toca, o null sin rutina. */
    public record WidgetDto(List<String> ciclo, Integer sugerido, List<EntrenoWidgetDto> entrenos) {
    }
}
