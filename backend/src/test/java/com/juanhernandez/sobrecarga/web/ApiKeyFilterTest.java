package com.juanhernandez.sobrecarga.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;

/** La clave no se puede saltar cambiando cómo se escribe la ruta. Usa el Tomcat real: MockMvc no normaliza igual. */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:h2:mem:filtro;DB_CLOSE_DELAY=-1",
        "app.api-key=clave-de-prueba"
})
@DirtiesContext
class ApiKeyFilterTest {

    @LocalServerPort
    private int puerto;

    private int codigo(String ruta, String clave) throws IOException, InterruptedException {
        HttpRequest.Builder req = HttpRequest.newBuilder(URI.create("http://localhost:" + puerto + ruta));
        if (clave != null) {
            req.header(ApiKeyFilter.HEADER, clave);
        }
        return HttpClient.newHttpClient().send(req.build(), BodyHandlers.ofString()).statusCode();
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/inicio", "/%61pi/inicio", "/%61%70%69/inicio", "/api;x/inicio", "/api;x=1/respaldo",
            "/api/salud/../inicio", "/%61pi/respaldo"})
    void sinClaveResponde401(String ruta) throws Exception {
        assertEquals(401, codigo(ruta, null));
    }

    @ParameterizedTest
    @ValueSource(strings = {"//api/inicio", "/api%2Finicio", "/%2561pi/inicio", "/API/inicio"})
    void otrasFormasTampocoEntregan(String ruta) throws Exception {
        assertNotEquals(200, codigo(ruta, null));
    }

    @Test
    void loPublicoYLaClaveCorrectaSiguenFuncionando() throws Exception {
        assertEquals(200, codigo("/api/salud", null));
        assertEquals(200, codigo("/api/inicio", "clave-de-prueba"));
        assertEquals(401, codigo("/api/inicio", "otra"));
    }
}
