package com.juanhernandez.sobrecarga.modelo;

import com.juanhernandez.sobrecarga.dominio.Unidad;

/** RN-50: el lado izquierdo de una serie unilateral. El derecho son el peso y las reps de la serie. */
public record LadoSerie(double peso, int reps, Unidad unidad) {
}
