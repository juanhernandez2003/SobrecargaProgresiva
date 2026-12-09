package com.juanhernandez.sobrecarga.web;

import com.juanhernandez.sobrecarga.api.PerfilDtos.AlmacenamientoDto;
import com.juanhernandez.sobrecarga.api.PerfilDtos.BorrarFotosRequest;
import com.juanhernandez.sobrecarga.api.PerfilDtos.BorrarFotosResponse;
import com.juanhernandez.sobrecarga.api.PerfilDtos.FotoDto;
import com.juanhernandez.sobrecarga.api.PerfilDtos.GuardarFotoRequest;
import com.juanhernandez.sobrecarga.api.PerfilDtos.PerfilDto;
import com.juanhernandez.sobrecarga.servicio.FotoServicio;
import com.juanhernandez.sobrecarga.servicio.PerfilServicio;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Perfil (RN-56, RN-58), fotos de progreso (RN-59) y almacenamiento (RN-61). */
@RestController
@RequestMapping("/api")
public class PerfilController {

    private final PerfilServicio perfil;
    private final FotoServicio fotos;

    public PerfilController(PerfilServicio perfil, FotoServicio fotos) {
        this.perfil = perfil;
        this.fotos = fotos;
    }

    @GetMapping("/perfil")
    public PerfilDto perfil() {
        return perfil.obtener();
    }

    @PutMapping("/perfil")
    public PerfilDto guardarPerfil(@Valid @RequestBody PerfilDto req) {
        return perfil.guardar(req);
    }

    @GetMapping("/fotos")
    public List<FotoDto> fotos() {
        return fotos.listar();
    }

    @PutMapping("/fotos/{id}")
    public FotoDto guardarFoto(@PathVariable String id, @Valid @RequestBody GuardarFotoRequest req) {
        return fotos.guardar(id, req);
    }

    @GetMapping("/fotos/{id}/imagen")
    public ResponseEntity<byte[]> imagen(@PathVariable String id) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).body(fotos.imagen(id));
    }

    @GetMapping("/fotos/{id}/miniatura")
    public ResponseEntity<byte[]> miniatura(@PathVariable String id) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).body(fotos.miniatura(id));
    }

    @DeleteMapping("/fotos/{id}")
    public ResponseEntity<Void> borrarFoto(@PathVariable String id) {
        fotos.borrar(List.of(id));
        return ResponseEntity.noContent().build();
    }

    /** RN-62: borrar varias de una vez (liberar espacio). */
    @PostMapping("/fotos/borrar")
    public BorrarFotosResponse borrarFotos(@Valid @RequestBody BorrarFotosRequest req) {
        return new BorrarFotosResponse(fotos.borrar(req.ids()));
    }

    @GetMapping("/almacenamiento")
    public AlmacenamientoDto almacenamiento() {
        return fotos.almacenamiento();
    }
}
