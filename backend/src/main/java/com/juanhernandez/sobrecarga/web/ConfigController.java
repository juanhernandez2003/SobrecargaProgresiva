package com.juanhernandez.sobrecarga.web;

import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Configuración pública que el front necesita antes de tener la API key: si este servidor es la demo y, si no lo
 * es, a dónde lleva el botón "Probar la demo" de la pantalla de la clave (APP_DEMO_URL, vacía = sin botón).
 */
@RestController
@RequestMapping("/api")
public class ConfigController {

    public record ConfigDto(boolean demo, String demoUrl) {
    }

    private final ConfigDto config;

    public ConfigController(@Value("${app.demo:false}") boolean demo, @Value("${app.demo-url:}") String demoUrl) {
        this.config = new ConfigDto(demo, demo ? null : urlSegura(demoUrl));
    }

    @GetMapping("/config")
    public ConfigDto config() {
        return config;
    }

    /** Solo direcciones http(s) completas: el valor termina en un enlace del front. */
    static String urlSegura(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        try {
            URI uri = URI.create(url.trim());
            boolean web = "https".equalsIgnoreCase(uri.getScheme()) || "http".equalsIgnoreCase(uri.getScheme());
            return web && uri.getHost() != null ? uri.toString() : null;
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
