package com.juanhernandez.sobrecarga.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

/** El servidor real sigue pidiendo clave, y la pantalla de la clave sabe a dónde lleva "Probar la demo". */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:config;DB_CLOSE_DELAY=-1",
        "app.api-key=clave-de-prueba",
        "app.demo-url=https://sobrecarga-demo.example.com"
})
@AutoConfigureMockMvc
@DirtiesContext
class ConfigApiTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void laConfigEsPublicaYLoDemasSigueConClave() throws Exception {
        mvc.perform(get("/api/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demo").value(false))
                .andExpect(jsonPath("$.demoUrl").value("https://sobrecarga-demo.example.com"));
        mvc.perform(get("/api/inicio")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/rutina")).andExpect(status().isUnauthorized());
    }

    @Test
    void soloAceptaDireccionesWeb() {
        assertEquals("https://demo.example.com", ConfigController.urlSegura(" https://demo.example.com "));
        assertNull(ConfigController.urlSegura("javascript:alert(1)"));
        assertNull(ConfigController.urlSegura("demo.example.com"));
        assertNull(ConfigController.urlSegura(""));
        assertNull(ConfigController.urlSegura(null));
    }
}
