package com.juanhernandez.sobrecarga.web;

import com.juanhernandez.sobrecarga.api.RutinaDtos.EjercicioDiaRequest;
import com.juanhernandez.sobrecarga.api.RutinaDtos.EjercicioDto;
import com.juanhernandez.sobrecarga.api.RutinaDtos.EliminarDiaResponse;
import com.juanhernandez.sobrecarga.api.RutinaDtos.NombreDiaRequest;
import com.juanhernandez.sobrecarga.api.RutinaDtos.OrdenRequest;
import com.juanhernandez.sobrecarga.api.RutinaDtos.RutinaDto;
import com.juanhernandez.sobrecarga.servicio.RutinaServicio;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Configuración de la rutina. Cada cambio devuelve la rutina completa ya actualizada. */
@RestController
@RequestMapping("/api")
public class RutinaController {

    private final RutinaServicio rutina;

    public RutinaController(RutinaServicio rutina) {
        this.rutina = rutina;
    }

    @GetMapping("/rutina")
    public RutinaDto obtener() {
        return rutina.obtener();
    }

    @GetMapping("/ejercicios")
    public List<EjercicioDto> catalogo() {
        return rutina.catalogo();
    }

    @PostMapping("/rutina/dias")
    public RutinaDto crearDia(@Valid @RequestBody NombreDiaRequest req) {
        return rutina.crearDia(req.nombre());
    }

    @PutMapping("/rutina/dias/orden")
    public RutinaDto reordenarDias(@Valid @RequestBody OrdenRequest req) {
        return rutina.reordenarDias(req.ids());
    }

    @PutMapping("/rutina/dias/{id}")
    public RutinaDto renombrarDia(@PathVariable String id, @Valid @RequestBody NombreDiaRequest req) {
        return rutina.renombrarDia(id, req.nombre());
    }

    @DeleteMapping("/rutina/dias/{id}")
    public EliminarDiaResponse eliminarDia(@PathVariable String id) {
        return rutina.eliminarDia(id);
    }

    @PostMapping("/rutina/dias/{id}/ejercicios")
    public RutinaDto agregarEjercicio(@PathVariable String id, @Valid @RequestBody EjercicioDiaRequest req) {
        return rutina.agregarEjercicio(id, req);
    }

    @PutMapping("/rutina/dias/{id}/ejercicios/orden")
    public RutinaDto reordenarEjercicios(@PathVariable String id, @Valid @RequestBody OrdenRequest req) {
        return rutina.reordenarEjercicios(id, req.ids());
    }

    @PutMapping("/rutina/ejercicios/{id}")
    public RutinaDto actualizarEjercicio(@PathVariable String id, @Valid @RequestBody EjercicioDiaRequest req) {
        return rutina.actualizarEjercicio(id, req);
    }

    @DeleteMapping("/rutina/ejercicios/{id}")
    public RutinaDto quitarEjercicio(@PathVariable String id) {
        return rutina.quitarEjercicio(id);
    }

    @PostMapping("/rutina/plantilla")
    public RutinaDto plantilla() {
        return rutina.crearPlantillaPpl();
    }
}
