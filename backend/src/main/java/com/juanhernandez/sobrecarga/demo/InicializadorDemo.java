package com.juanhernandez.sobrecarga.demo;

import com.juanhernandez.sobrecarga.servicio.RespaldoServicio;
import java.time.LocalDate;
import java.time.ZoneId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Modo demo (perfil {@code demo}): carga los datos de ejemplo al arrancar, en una base H2 en memoria.
 * Para que la demo nunca pueda escribir en datos reales, se niega a arrancar si la base no es H2 en memoria
 * (por ejemplo, si alguien dejó SPRING_DATASOURCE_URL apuntando a PostgreSQL en el servicio de la demo).
 * Como la base vive en memoria, todo lo que un visitante registre se borra cuando el servidor se reinicia.
 */
@Component
@ConditionalOnProperty(name = "app.demo", havingValue = "true")
public class InicializadorDemo {

    static final ZoneId ZONA = ZoneId.of("America/Bogota");
    private static final Logger LOG = LoggerFactory.getLogger(InicializadorDemo.class);

    private final RespaldoServicio respaldo;

    public InicializadorDemo(RespaldoServicio respaldo, @Value("${spring.datasource.url:}") String urlBase) {
        exigirBaseEnMemoria(urlBase);
        this.respaldo = respaldo;
    }

    /** Falla el arranque si la base no es H2 en memoria. */
    static void exigirBaseEnMemoria(String urlBase) {
        if (urlBase == null || !urlBase.startsWith("jdbc:h2:mem:")) {
            throw new IllegalStateException("El modo demo solo funciona con una base H2 en memoria "
                    + "(jdbc:h2:mem:...). Quita SPRING_DATASOURCE_URL del servicio de la demo.");
        }
    }

    @EventListener(ApplicationReadyEvent.class)
    public void cargar() {
        respaldo.importar(DatosDemo.generar(LocalDate.now(ZONA), ZONA));
        LOG.info("Modo demo: datos de ejemplo cargados en memoria. La API no pide clave.");
    }
}
