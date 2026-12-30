package com.juanhernandez.sobrecarga.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Protección mínima sin login: toda ruta /api/** (salvo /api/salud, /api/config y el GET de /api/widget, RN-65)
 * exige el header X-API-Key con el valor de APP_API_KEY. Si APP_API_KEY está vacía (desarrollo local), no se exige
 * nada. En el modo demo (datos inventados en memoria) tampoco se exige.
 */
@Component
public class ApiKeyFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-API-Key";
    private static final Logger LOG = LoggerFactory.getLogger(ApiKeyFilter.class);

    private final byte[] clave;

    public ApiKeyFilter(@Value("${app.api-key:}") String apiKey, @Value("${app.demo:false}") boolean demo) {
        this.clave = apiKey == null || demo ? new byte[0] : apiKey.trim().getBytes(StandardCharsets.UTF_8);
        if (clave.length == 0 && !demo) {
            LOG.warn("APP_API_KEY no está configurada: la API queda abierta. Configúrala antes de desplegar.");
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String ruta = rutaDecodificada(request);
        return clave.length == 0
                || !ruta.startsWith("/api/")
                || ruta.equals("/api/salud")
                || (ruta.equals("/api/config") && "GET".equalsIgnoreCase(request.getMethod()))
                || (ruta.equals("/api/widget") && "GET".equalsIgnoreCase(request.getMethod()))
                || "OPTIONS".equalsIgnoreCase(request.getMethod());
    }

    /**
     * La ruta ya decodificada y sin parámetros (;x), como la ve Spring al elegir el controlador. Con getRequestURI(),
     * que viene tal cual la escribió el cliente, /%61pi/inicio o /api;x/inicio se saltaban la clave.
     */
    private static String rutaDecodificada(HttpServletRequest request) {
        String info = request.getPathInfo();
        return info == null ? request.getServletPath() : request.getServletPath() + info;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String recibida = request.getHeader(HEADER);
        byte[] bytes = recibida == null ? new byte[0] : recibida.trim().getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(clave, bytes)) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write("{\"error\":\"no_autorizado\",\"mensaje\":\"API key inválida o ausente\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
