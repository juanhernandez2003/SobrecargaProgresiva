package com.juanhernandez.sobrecarga.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** RN-39 a RN-42: el peso viaja y se guarda en kg; la unidad del registro se conserva. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:unidades;DB_CLOSE_DELAY=-1",
        "app.api-key="
})
@AutoConfigureMockMvc
@DirtiesContext
class UnidadesApiTest {

    /** 20 lb en kg. */
    private static final double VEINTE_LB = 9.0718474;

    @Autowired
    private MockMvc mvc;

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req) {
        return req.contentType(MediaType.APPLICATION_JSON);
    }

    @Test
    void laUnidadSeConservaYLaComparacionEsEnKg() throws Exception {
        // RN-02: la unidad preferida del ejercicio se guarda
        String rutina = mvc.perform(json(post("/api/rutina/dias")).content("{\"nombre\":\"Brazos\"}"))
                .andReturn().getResponse().getContentAsString();
        String dia = JsonPath.read(rutina, "$.dias[0].id");
        rutina = mvc.perform(json(post("/api/rutina/dias/" + dia + "/ejercicios")).content(
                        "{\"nombre\":\"Curl martillo\",\"seriesObjetivo\":1,\"repsMin\":8,\"repsMax\":12,"
                                + "\"pesoBase\":" + VEINTE_LB + ",\"unidad\":\"LB\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias[0].ejercicios[0].unidad").value("LB"))
                .andReturn().getResponse().getContentAsString();
        String curl = JsonPath.read(rutina, "$.dias[0].ejercicios[0].ejercicioId");

        // Semana 1: 20 lb x 10, registrado en libras
        sesion("u1", dia, "2026-10-01");
        serie("u1-1", "u1", curl, VEINTE_LB, 10, "\"LB\"");
        mvc.perform(json(post("/api/sesiones/u1/finalizar")).content("{}"));

        // El plan devuelve la serie anterior en kg con su unidad original
        mvc.perform(get("/api/planes"))
                .andExpect(jsonPath("$[0].ejercicios[0].unidad").value("LB"))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.series[0].unidad").value("LB"))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.series[0].peso").value(VEINTE_LB));

        // Semana 2: 9.5 kg x 10 registrado en kg: 9.5 > 9.07 -> sobrecarga por peso, aunque cambió la unidad
        sesion("u2", dia, "2026-10-08");
        serie("u2-1", "u2", curl, 9.5, 10, "\"KG\"");
        mvc.perform(get("/api/sesiones/u2"))
                .andExpect(jsonPath("$.ejercicios[0].hoy[0].unidad").value("KG"))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.resultado").value("LOGRADA"))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.superoPeso").value(true));

        // Sin unidad en la petición (clientes viejos) se asume kg
        serie("u2-2", "u2", curl, 9.5, 8, "null");
        mvc.perform(get("/api/sesiones/u2"))
                .andExpect(jsonPath("$.ejercicios[0].hoy[1].unidad").value("KG"));

        // El respaldo incluye la unidad
        List<String> unidades = JsonPath.read(
                mvc.perform(get("/api/respaldo")).andReturn().getResponse().getContentAsString(), "$.series[*].unidad");
        org.junit.jupiter.api.Assertions.assertTrue(unidades.contains("LB"));
    }

    private void sesion(String id, String dia, String fecha) throws Exception {
        mvc.perform(json(put("/api/sesiones/" + id)).content(
                        "{\"diaRutinaId\":\"" + dia + "\",\"fecha\":\"" + fecha + "\",\"iniciadaEn\":\"" + fecha + "T22:00:00Z\"}"))
                .andExpect(status().isNoContent());
    }

    private void serie(String id, String sesion, String ejercicio, double peso, int reps, String unidad) throws Exception {
        int numero = id.endsWith("-2") ? 2 : 1;
        mvc.perform(json(put("/api/series/" + id)).content(
                        "{\"sesionId\":\"" + sesion + "\",\"ejercicioId\":\"" + ejercicio + "\",\"numero\":" + numero + ",\"peso\":" + peso
                                + ",\"reps\":" + reps + ",\"descansoSeg\":null,\"adicional\":false,\"unidad\":" + unidad + "}"))
                .andExpect(status().isOk());
    }
}
