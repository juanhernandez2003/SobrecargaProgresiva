package com.juanhernandez.sobrecarga.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Modo demo: arranca con datos de ejemplo y no pide clave, aunque APP_API_KEY esté definida (la demo solo tiene
 * datos inventados en memoria).
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:modo-demo;DB_CLOSE_DELAY=-1",
        "app.demo=true",
        "app.api-key=clave-real",
        "app.demo-url=https://no-se-usa-en-la-demo.example.com"
})
@AutoConfigureMockMvc
@DirtiesContext
class ModoDemoApiTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void laConfigDiceQueEsLaDemo() throws Exception {
        mvc.perform(get("/api/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demo").value(true))
                .andExpect(jsonPath("$.demoUrl").doesNotExist());
    }

    @Test
    void entraSinClaveYConDatosDeEjemplo() throws Exception {
        mvc.perform(get("/api/rutina"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias.length()").value(3))
                .andExpect(jsonPath("$.dias[0].nombre").value("Push"));
        mvc.perform(get("/api/inicio"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sesionActiva").doesNotExist())
                .andExpect(jsonPath("$.diaSugeridoId").exists());
        // la sesión anterior de cada ejercicio de hoy (Push) sale de los datos de ejemplo
        mvc.perform(get("/api/planes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].ejercicios[0].nombre").value("Press de banca"))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.series.length()").value(3));
    }
}
