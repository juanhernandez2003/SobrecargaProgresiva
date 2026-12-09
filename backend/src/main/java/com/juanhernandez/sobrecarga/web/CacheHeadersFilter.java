package com.juanhernandez.sobrecarga.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * El HTML, el service worker y el manifest nunca se cachean (así cada despliegue llega al teléfono);
 * los archivos de /assets llevan hash en el nombre y se cachean un año.
 */
@Component
public class CacheHeadersFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String ruta = request.getRequestURI();
        if (ruta.startsWith("/assets/")) {
            response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (ruta.matches("/api/fotos/[^/]+/(imagen|miniatura)")) {
            // RN-60: una foto nunca cambia de contenido con el mismo id; el teléfono la guarda en caché
            response.setHeader("Cache-Control", "private, max-age=31536000, immutable");
        } else if (ruta.startsWith("/api/")) {
            response.setHeader("Cache-Control", "no-store");
        } else {
            response.setHeader("Cache-Control", "no-cache");
        }
        chain.doFilter(request, response);
    }
}
