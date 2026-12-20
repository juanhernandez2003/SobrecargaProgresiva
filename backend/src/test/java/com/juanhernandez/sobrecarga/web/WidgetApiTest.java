package com.juanhernandez.sobrecarga.web;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.annotation.DirtiesContext.ClassMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** RN-65: el resumen público del widget, con la API protegida por clave. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:widget",
        "app.api-key=clave-de-prueba"
})
@AutoConfigureMockMvc
@DirtiesContext(classMode = ClassMode.AFTER_EACH_TEST_METHOD)
class WidgetApiTest {

    private static final LocalDate HOY = LocalDate.now(ZoneOffset.UTC);

    @Autowired
    private MockMvc mvc;

    private static MockHttpServletRequestBuilder conClave(MockHttpServletRequestBuilder req) {
        return req.header(ApiKeyFilter.HEADER, "clave-de-prueba").contentType(MediaType.APPLICATION_JSON);
    }

    private String plantilla() throws Exception {
        return mvc.perform(conClave(post("/api/rutina/plantilla"))).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    /** Una sesión con una serie, `haceDias` días atrás; sin terminar si `terminar` es false. */
    private void entrenar(String id, String rutina, int dia, int haceDias, boolean terminar) throws Exception {
        String diaId = JsonPath.read(rutina, "$.dias[" + dia + "].id");
        String ejercicioId = JsonPath.read(rutina, "$.dias[" + dia + "].ejercicios[0].ejercicioId");
        Instant inicio = Instant.now().minus(haceDias, ChronoUnit.DAYS);
        mvc.perform(conClave(put("/api/sesiones/" + id)).content("{\"diaRutinaId\":\"" + diaId + "\",\"fecha\":\""
                + HOY.minusDays(haceDias) + "\",\"iniciadaEn\":\"" + inicio + "\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(conClave(put("/api/series/" + id + "-1")).content("{\"sesionId\":\"" + id
                + "\",\"ejercicioId\":\"" + ejercicioId + "\",\"numero\":1,\"peso\":40,\"reps\":10,"
                + "\"descansoSeg\":null,\"adicional\":false,\"unidad\":\"KG\"}"))
                .andExpect(status().isOk());
        if (terminar) {
            mvc.perform(conClave(post("/api/sesiones/" + id + "/finalizar")).content("{}"))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void sinClaveSoloSeAbreElGetDelWidget() throws Exception {
        mvc.perform(get("/api/widget")).andExpect(status().isOk());
        mvc.perform(post("/api/widget")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/widget/")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/widget/otra")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/inicio")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/respaldo")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/calendario?desde=2026-12-01&hasta=2026-12-31")).andExpect(status().isUnauthorized());
    }

    @Test
    void sinRutinaRespondeVacio() throws Exception {
        mvc.perform(get("/api/widget"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ciclo", hasSize(0)))
                .andExpect(jsonPath("$.sugerido").value(nullValue()))
                .andExpect(jsonPath("$.entrenos", hasSize(0)));
    }

    @Test
    void sinEntrenosTocaElDiaUno() throws Exception {
        plantilla();
        mvc.perform(get("/api/widget"))
                .andExpect(jsonPath("$.ciclo", hasSize(6)))
                .andExpect(jsonPath("$.sugerido").value(1))
                .andExpect(jsonPath("$.entrenos", hasSize(0)));
    }

    @Test
    void muestraLosEntrenosTerminadosYElDiaQueSigue() throws Exception {
        String rutina = plantilla();
        entrenar("viejo", rutina, 5, 60, true);
        entrenar("s1", rutina, 0, 2, true);
        entrenar("s2", rutina, 1, 1, true);
        entrenar("s3", rutina, 2, 0, false);

        // El de hace 60 días queda fuera del rango y el que está en curso no cuenta
        mvc.perform(get("/api/widget"))
                .andExpect(jsonPath("$.sugerido").value(3))
                .andExpect(jsonPath("$.entrenos[*].fecha",
                        contains(HOY.minusDays(2).toString(), HOY.minusDays(1).toString())))
                .andExpect(jsonPath("$.entrenos[*].posicion", contains(1, 2)))
                .andExpect(jsonPath("$.entrenos[0].nombre").value((String) JsonPath.read(rutina, "$.dias[0].nombre")));
    }

    @Test
    void unDiaArchivadoConservaElNombreSinPosicion() throws Exception {
        String rutina = plantilla();
        entrenar("s1", rutina, 0, 1, true);
        mvc.perform(conClave(delete("/api/rutina/dias/" + JsonPath.read(rutina, "$.dias[0].id"))))
                .andExpect(status().isOk());

        mvc.perform(get("/api/widget"))
                .andExpect(jsonPath("$.ciclo", hasSize(5)))
                .andExpect(jsonPath("$.sugerido").value(1))
                .andExpect(jsonPath("$.entrenos[0].nombre").value((String) JsonPath.read(rutina, "$.dias[0].nombre")))
                .andExpect(jsonPath("$.entrenos[0].posicion").value(nullValue()));
    }

    /** Si alguien agrega un campo al DTO, esta prueba obliga a pensar si puede ser público. */
    @Test
    void noPublicaNadaMas() throws Exception {
        entrenar("s1", plantilla(), 0, 1, true);
        String r = mvc.perform(get("/api/widget")).andReturn().getResponse().getContentAsString();
        Map<String, Object> raiz = JsonPath.read(r, "$");
        Map<String, Object> entreno = JsonPath.read(r, "$.entrenos[0]");
        assertEquals(Set.of("ciclo", "sugerido", "entrenos"), raiz.keySet());
        assertEquals(Set.of("fecha", "nombre", "posicion"), entreno.keySet());
    }
}
