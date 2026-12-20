package com.juanhernandez.sobrecarga.web;

import com.juanhernandez.sobrecarga.api.SesionDtos.CrearSesionRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.DiaCalendarioDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.FinalizarSesionRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.FinalizarSesionResponse;
import com.juanhernandez.sobrecarga.api.SesionDtos.GuardarSerieRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.InicioDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.PlanDiaDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.PlanEjercicioDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.ResumenSesionDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.SerieDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.SustituirRequest;
import com.juanhernandez.sobrecarga.servicio.ConsultaServicio;
import com.juanhernandez.sobrecarga.servicio.SesionServicio;
import com.juanhernandez.sobrecarga.servicio.SolicitudInvalidaException;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Pantallas de entrenamiento: inicio, calendario, planes, sesiones y series. */
@RestController
@RequestMapping("/api")
public class SesionController {

    private final ConsultaServicio consultas;
    private final SesionServicio sesiones;

    public SesionController(ConsultaServicio consultas, SesionServicio sesiones) {
        this.consultas = consultas;
        this.sesiones = sesiones;
    }

    @GetMapping("/salud")
    public Map<String, Boolean> salud() {
        return Map.of("ok", true);
    }

    @GetMapping("/inicio")
    public InicioDto inicio() {
        return consultas.inicio();
    }

    @GetMapping("/calendario")
    public List<DiaCalendarioDto> calendario(@RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate desde,
                                             @RequestParam @DateTimeFormat(iso = ISO.DATE) LocalDate hasta) {
        if (hasta.isBefore(desde) || desde.plusDays(400).isBefore(hasta)) {
            throw new SolicitudInvalidaException("Rango de fechas inválido");
        }
        return consultas.calendario(desde, hasta);
    }

    @GetMapping("/planes")
    public List<PlanDiaDto> planes() {
        return consultas.planes();
    }

    /** RN-67: plan de un ejercicio que se hará en lugar de otro del día. */
    @GetMapping("/planes/sustituto")
    public PlanEjercicioDto planSustituto(@RequestParam String dia, @RequestParam String original,
                                          @RequestParam String ejercicio) {
        return consultas.planSustituto(dia, original, ejercicio);
    }

    @PutMapping("/sesiones/{id}/sustituciones/{originalId}")
    public ResponseEntity<Void> sustituir(@PathVariable String id, @PathVariable String originalId,
                                          @Valid @RequestBody SustituirRequest req) {
        sesiones.sustituir(id, originalId, req);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/sesiones/{id}/sustituciones/{originalId}")
    public ResponseEntity<Void> quitarSustitucion(@PathVariable String id, @PathVariable String originalId) {
        sesiones.quitarSustitucion(id, originalId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/sesiones/{id}")
    public ResumenSesionDto resumen(@PathVariable String id) {
        return consultas.resumen(id);
    }

    @PutMapping("/sesiones/{id}")
    public ResponseEntity<Void> crearSesion(@PathVariable String id, @Valid @RequestBody CrearSesionRequest req) {
        sesiones.crear(id, req);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/sesiones/{id}/finalizar")
    public FinalizarSesionResponse finalizar(@PathVariable String id,
                                             @RequestBody(required = false) FinalizarSesionRequest req) {
        return sesiones.finalizar(id, req);
    }

    @DeleteMapping("/sesiones/{id}")
    public ResponseEntity<Void> descartar(@PathVariable String id) {
        sesiones.descartar(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/series/{id}")
    public SerieDto guardarSerie(@PathVariable String id, @Valid @RequestBody GuardarSerieRequest req) {
        return sesiones.guardarSerie(id, req);
    }

    @DeleteMapping("/series/{id}")
    public ResponseEntity<Void> borrarSerie(@PathVariable String id) {
        sesiones.borrarSerie(id);
        return ResponseEntity.noContent().build();
    }
}
