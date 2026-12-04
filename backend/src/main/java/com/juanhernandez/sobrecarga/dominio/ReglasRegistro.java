package com.juanhernandez.sobrecarga.dominio;

import java.util.Locale;

/** Reglas pequeñas de registro que no dependen de la base de datos. */
public final class ReglasRegistro {

    /** RN-24: un descanso de más de 30 minutos se considera un olvido. */
    public static final int DESCANSO_MAXIMO_SEG = 30 * 60;

    private ReglasRegistro() {
    }

    /** RN-24: devuelve el descanso válido en segundos, o null si no hay dato o es un olvido. */
    public static Integer normalizarDescanso(Integer segundos) {
        if (segundos == null || segundos < 0 || segundos > DESCANSO_MAXIMO_SEG) {
            return null;
        }
        return segundos;
    }

    /** RN-03: nombre sin espacios extra, para mostrar. */
    public static String limpiarNombre(String nombre) {
        return nombre == null ? "" : nombre.trim().replaceAll("\\s+", " ");
    }

    /** RN-03: clave de unicidad de un ejercicio (sin mayúsculas ni espacios extra). */
    public static String normalizarNombre(String nombre) {
        return limpiarNombre(nombre).toLowerCase(Locale.ROOT);
    }
}
