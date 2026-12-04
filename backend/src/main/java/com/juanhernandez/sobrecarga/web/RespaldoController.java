package com.juanhernandez.sobrecarga.web;

import com.juanhernandez.sobrecarga.api.RespaldoDto;
import com.juanhernandez.sobrecarga.servicio.RespaldoServicio;
import com.juanhernandez.sobrecarga.servicio.SolicitudInvalidaException;
import java.time.LocalDate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** RN-38: respaldo completo en JSON. */
@RestController
@RequestMapping("/api/respaldo")
public class RespaldoController {

    private final RespaldoServicio respaldo;

    public RespaldoController(RespaldoServicio respaldo) {
        this.respaldo = respaldo;
    }

    @GetMapping
    public ResponseEntity<RespaldoDto> exportar() {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"sobrecarga-" + LocalDate.now() + ".json\"")
                .body(respaldo.exportar());
    }

    /** Reemplaza todo. Exige ?confirmar=true para que no se dispare por accidente. */
    @PostMapping
    public ResponseEntity<Void> importar(@RequestParam(defaultValue = "false") boolean confirmar,
                                         @RequestBody RespaldoDto datos) {
        if (!confirmar) {
            throw new SolicitudInvalidaException("Importar reemplaza todo: envía ?confirmar=true");
        }
        respaldo.importar(datos);
        return ResponseEntity.noContent().build();
    }
}
