package com.juanhernandez.sobrecarga.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** RN-64: descanso entre ejercicios, guardado en la primera serie del ejercicio siguiente. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:transicion;DB_CLOSE_DELAY=-1",
        "app.api-key="
})
@AutoConfigureMockMvc
@DirtiesContext
class TransicionApiTest {

    @Autowired
    private MockMvc mvc;

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req) {
        return req.contentType(MediaType.APPLICATION_JSON);
    }

    private static String serie(String sesion, String ejercicio, int numero, Integer transicion) {
        return "{\"sesionId\":\"" + sesion + "\",\"ejercicioId\":\"" + ejercicio + "\",\"numero\":" + numero
                + ",\"peso\":40,\"reps\":10,\"descansoSeg\":null,\"adicional\":false,\"unidad\":\"KG\","
                + "\"transicionSeg\":" + transicion + "}";
    }

    @Test
    void elDescansoEntreEjerciciosSeGuardaEnLaPrimeraSerie() throws Exception {
        String r = mvc.perform(json(post("/api/rutina/plantilla"))).andReturn().getResponse().getContentAsString();
        String push = JsonPath.read(r, "$.dias[0].id");
        String banca = JsonPath.read(r, "$.dias[0].ejercicios[0].ejercicioId");
        String inclinado = JsonPath.read(r, "$.dias[0].ejercicios[1].ejercicioId");
        String militar = JsonPath.read(r, "$.dias[0].ejercicios[2].ejercicioId");

        mvc.perform(json(put("/api/sesiones/t1")).content(
                        "{\"diaRutinaId\":\"" + push + "\",\"fecha\":\"2026-12-01\",\"iniciadaEn\":\"2026-12-01T22:00:00Z\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(json(put("/api/series/t1-1")).content(serie("t1", banca, 1, null)))
                .andExpect(jsonPath("$.transicionSeg").doesNotExist());
        mvc.perform(json(put("/api/series/t1-2")).content(serie("t1", inclinado, 1, 150)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transicionSeg").value(150));
        // Más de 30 minutos: olvido, se guarda sin dato (como RN-24)
        mvc.perform(json(put("/api/series/t1-3")).content(serie("t1", militar, 1, 4000)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transicionSeg").doesNotExist());
        mvc.perform(json(post("/api/sesiones/t1/finalizar")).content("{}")).andExpect(status().isOk());

        // La próxima vez, la sesión anterior trae el descanso para compararlo
        mvc.perform(get("/api/planes"))
                .andExpect(jsonPath("$[0].ejercicios[1].anterior.series[0].transicionSeg").value(150));
        mvc.perform(get("/api/sesiones/t1"))
                .andExpect(jsonPath("$.ejercicios[1].hoy[0].transicionSeg").value(150));

        // El respaldo lo conserva
        String respaldo = mvc.perform(get("/api/respaldo")).andReturn().getResponse().getContentAsString();
        mvc.perform(json(post("/api/respaldo?confirmar=true")).content(respaldo)).andExpect(status().is2xxSuccessful());
        mvc.perform(get("/api/sesiones/t1"))
                .andExpect(jsonPath("$.ejercicios[1].hoy[0].transicionSeg").value(150));
    }
}
