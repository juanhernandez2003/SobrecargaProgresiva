package com.juanhernandez.sobrecarga.dominio;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/** RN-07: qué día de la rutina toca hoy. Lógica pura. */
public final class CicloRutina {

    /** Un día de rutina reducido a lo que importa para el ciclo. */
    public record DiaOrden(String id, int orden) {
    }

    private CicloRutina() {
    }

    /**
     * @param activos     días activos de la rutina (en cualquier orden)
     * @param ordenUltimo orden del día de la última sesión terminada, o null si nunca has entrenado.
     *                    Puede ser el orden de un día ya archivado.
     * @return el id del día sugerido, o vacío si la rutina no tiene días
     */
    public static Optional<String> diaSugerido(List<DiaOrden> activos, Integer ordenUltimo) {
        if (activos == null || activos.isEmpty()) {
            return Optional.empty();
        }
        List<DiaOrden> ordenados = activos.stream().sorted(Comparator.comparingInt(DiaOrden::orden)).toList();
        if (ordenUltimo == null) {
            return Optional.of(ordenados.get(0).id());
        }
        return ordenados.stream()
                .filter(d -> d.orden() > ordenUltimo)
                .findFirst()
                .or(() -> Optional.of(ordenados.get(0)))
                .map(DiaOrden::id);
    }
}
