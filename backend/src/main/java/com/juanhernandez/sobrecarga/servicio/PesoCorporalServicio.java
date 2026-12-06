package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.PesoCorporalDtos.PesoCorporalDto;
import com.juanhernandez.sobrecarga.api.PesoCorporalDtos.PesoCorporalRequest;
import com.juanhernandez.sobrecarga.modelo.PesoCorporal;
import com.juanhernandez.sobrecarga.repositorio.PesoCorporalRepositorio;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RN-54: peso corporal, uno por fecha. Guardar la misma fecha otra vez lo reemplaza. */
@Service
@Transactional
public class PesoCorporalServicio {

    private final PesoCorporalRepositorio pesos;

    public PesoCorporalServicio(PesoCorporalRepositorio pesos) {
        this.pesos = pesos;
    }

    @Transactional(readOnly = true)
    public List<PesoCorporalDto> listar() {
        return pesos.findAllByOrderByFechaDesc().stream().map(PesoCorporalDto::de).toList();
    }

    public PesoCorporalDto guardar(LocalDate fecha, PesoCorporalRequest req) {
        PesoCorporal registro = pesos.findById(fecha)
                .orElseGet(() -> new PesoCorporal(fecha, req.peso(), req.unidad(), Instant.now()));
        registro.actualizar(req.peso(), req.unidad());
        return PesoCorporalDto.de(pesos.save(registro));
    }

    /** Borrar una fecha sin registro no falla. */
    public void borrar(LocalDate fecha) {
        pesos.findById(fecha).ifPresent(pesos::delete);
    }
}
