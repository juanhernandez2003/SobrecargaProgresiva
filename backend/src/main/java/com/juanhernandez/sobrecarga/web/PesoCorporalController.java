package com.juanhernandez.sobrecarga.web;

import com.juanhernandez.sobrecarga.api.PesoCorporalDtos.PesoCorporalDto;
import com.juanhernandez.sobrecarga.api.PesoCorporalDtos.PesoCorporalRequest;
import com.juanhernandez.sobrecarga.servicio.PesoCorporalServicio;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** RN-54 y RN-55: peso corporal. */
@RestController
@RequestMapping("/api/peso-corporal")
public class PesoCorporalController {

    private final PesoCorporalServicio pesos;

    public PesoCorporalController(PesoCorporalServicio pesos) {
        this.pesos = pesos;
    }

    @GetMapping
    public List<PesoCorporalDto> listar() {
        return pesos.listar();
    }

    @PutMapping("/{fecha}")
    public PesoCorporalDto guardar(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha, @Valid @RequestBody PesoCorporalRequest req) {
        return pesos.guardar(fecha, req);
    }

    @DeleteMapping("/{fecha}")
    public ResponseEntity<Void> borrar(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        pesos.borrar(fecha);
        return ResponseEntity.noContent().build();
    }
}
