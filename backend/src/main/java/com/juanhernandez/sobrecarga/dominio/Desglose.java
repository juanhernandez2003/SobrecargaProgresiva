package com.juanhernandez.sobrecarga.dominio;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * RN-68: un peso armado con partes en distintas unidades, p. ej. barra de 20 kg + discos de 25 lb. Se guarda
 * como texto "20:KG+25:LB" con los números tal como se escribieron; el total en kg va en el peso de la serie.
 */
public final class Desglose {

    public static final int MAX_PARTES = 6;

    public record Parte(double valor, Unidad unidad) {
        public double kg() {
            return unidad.aKg(valor);
        }
    }

    private Desglose() {
    }

    /**
     * Valida el desglose contra el total en kg y lo devuelve normalizado, o null si no hay desglose (vacío o una
     * sola parte). Lanza {@link IllegalArgumentException} si el formato es inválido o no suma el total.
     */
    public static String validar(String texto, double totalKg) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        List<Parte> partes = leer(texto);
        if (partes.size() < 2) {
            return null;
        }
        if (partes.size() > MAX_PARTES) {
            throw new IllegalArgumentException("Máximo " + MAX_PARTES + " pesos sumados");
        }
        double suma = partes.stream().mapToDouble(Parte::kg).sum();
        if (Math.abs(suma - totalKg) > 0.01) {
            throw new IllegalArgumentException("Los pesos sumados no coinciden con el total");
        }
        return escribir(partes);
    }

    public static List<Parte> leer(String texto) {
        List<Parte> partes = new ArrayList<>();
        for (String trozo : texto.split("\\+")) {
            String[] campos = trozo.trim().split(":");
            if (campos.length != 2) {
                throw new IllegalArgumentException("Desglose de peso inválido");
            }
            double valor;
            Unidad unidad;
            try {
                valor = Double.parseDouble(campos[0].trim());
                unidad = Unidad.valueOf(campos[1].trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Desglose de peso inválido");
            }
            if (!(valor >= 0) || unidad.aKg(valor) > 1000 + 1e-9) {
                throw new IllegalArgumentException("Cada peso debe estar entre 0 y 1000 kg");
            }
            partes.add(new Parte(valor, unidad));
        }
        return partes;
    }

    private static String escribir(List<Parte> partes) {
        StringBuilder sb = new StringBuilder();
        for (Parte p : partes) {
            if (!sb.isEmpty()) {
                sb.append('+');
            }
            sb.append(BigDecimal.valueOf(p.valor()).stripTrailingZeros().toPlainString()).append(':').append(p.unidad());
        }
        return sb.toString();
    }
}
