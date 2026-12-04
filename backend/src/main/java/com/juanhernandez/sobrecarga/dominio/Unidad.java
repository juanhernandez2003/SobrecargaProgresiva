package com.juanhernandez.sobrecarga.dominio;

/**
 * Unidad en que se registró un peso (RN-39). El peso siempre se guarda en kg con precisión completa;
 * la unidad solo dice cómo lo escribió el usuario, para mostrárselo igual.
 */
public enum Unidad {
    KG,
    LB;

    /** 1 lb = 0.45359237 kg (definición exacta). */
    public static final double KG_POR_LB = 0.45359237;

    public double aKg(double valor) {
        return this == LB ? valor * KG_POR_LB : valor;
    }

    public double desdeKg(double kg) {
        return this == LB ? kg / KG_POR_LB : kg;
    }

    /** Filas antiguas sin unidad se consideran kg. */
    public static Unidad oKg(Unidad u) {
        return u == null ? KG : u;
    }
}
