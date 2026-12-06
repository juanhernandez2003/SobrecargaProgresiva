package com.juanhernandez.sobrecarga.api;

import com.juanhernandez.sobrecarga.dominio.Unidad;
import com.juanhernandez.sobrecarga.modelo.PesoCorporal;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import java.time.LocalDate;

/** Contrato JSON del peso corporal (RN-54). */
public final class PesoCorporalDtos {

    private PesoCorporalDtos() {
    }

    /** `peso` en kg; `unidad` = la del registro. */
    public record PesoCorporalDto(LocalDate fecha, double peso, Unidad unidad) {
        public static PesoCorporalDto de(PesoCorporal p) {
            return new PesoCorporalDto(p.getFecha(), p.getPeso(), p.getUnidad());
        }
    }

    /** RN-54: entre 20 y 400 kg (o su equivalente en lb). */
    public record PesoCorporalRequest(
            @DecimalMin("20") @DecimalMax("400") double peso,
            Unidad unidad) {
    }
}
