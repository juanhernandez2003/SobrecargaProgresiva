package com.juanhernandez.sobrecarga.web;

import com.juanhernandez.sobrecarga.api.WidgetDtos.WidgetDto;
import com.juanhernandez.sobrecarga.servicio.ConsultaServicio;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** RN-65: resumen público de solo lectura para el widget del iPhone (ApiKeyFilter deja pasar solo el GET). */
@RestController
@RequestMapping("/api")
public class WidgetController {

    /** Cubre las 4 semanas completas que dibuja el widget. */
    private static final int DIAS = 35;

    private final ConsultaServicio consultas;

    public WidgetController(ConsultaServicio consultas) {
        this.consultas = consultas;
    }

    @GetMapping("/widget")
    public WidgetDto widget() {
        // La fecha de una sesión es la del teléfono (RN-38), que puede ir un día adelante o atrás de UTC.
        LocalDate hoy = LocalDate.now(ZoneOffset.UTC);
        return consultas.widget(hoy.minusDays(DIAS), hoy.plusDays(1));
    }
}
