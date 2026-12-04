package com.juanhernandez.sobrecarga.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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

/** RN-43 (días con el mismo nombre) y RN-44 a RN-46 (ejercicios por tiempo). */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:gemelos;DB_CLOSE_DELAY=-1",
        "app.api-key="
})
@AutoConfigureMockMvc
@DirtiesContext
class GemelosYTiempoApiTest {

    @Autowired
    private MockMvc mvc;

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req) {
        return req.contentType(MediaType.APPLICATION_JSON);
    }

    private String rutina() throws Exception {
        return mvc.perform(get("/api/rutina")).andReturn().getResponse().getContentAsString();
    }

    @Test
    void losDiasConElMismoNombreSeMantienenIguales() throws Exception {
        String r = mvc.perform(json(post("/api/rutina/plantilla"))).andReturn().getResponse().getContentAsString();
        // Plantilla: Día 1 Push y Día 4 Push
        String push1 = JsonPath.read(r, "$.dias[0].id");
        String a = JsonPath.read(r, "$.dias[0].ejercicios[0].id");
        String b = JsonPath.read(r, "$.dias[0].ejercicios[1].id");
        String c = JsonPath.read(r, "$.dias[0].ejercicios[2].id");
        String d = JsonPath.read(r, "$.dias[0].ejercicios[3].id");
        String e = JsonPath.read(r, "$.dias[0].ejercicios[4].id");
        String bancaId = JsonPath.read(r, "$.dias[0].ejercicios[0].ejercicioId");
        String inclinadoId = JsonPath.read(r, "$.dias[0].ejercicios[1].ejercicioId");

        // Reordenar en el Día 1 reordena el Día 4
        mvc.perform(json(put("/api/rutina/dias/" + push1 + "/ejercicios/orden"))
                        .content("{\"ids\":[\"" + b + "\",\"" + a + "\",\"" + c + "\",\"" + d + "\",\"" + e + "\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias[0].ejercicios[0].ejercicioId").value(inclinadoId))
                .andExpect(jsonPath("$.dias[3].ejercicios[0].ejercicioId").value(inclinadoId))
                .andExpect(jsonPath("$.dias[3].ejercicios[1].ejercicioId").value(bancaId));

        // Cambiar series y reps en el Día 1 lo cambia en el Día 4 (el press de banca ahora está en la posición 2)
        mvc.perform(json(put("/api/rutina/ejercicios/" + a)).content(
                        "{\"nombre\":\"Press de banca\",\"seriesObjetivo\":4,\"repsMin\":6,\"repsMax\":10,\"pesoBase\":0,\"unidad\":\"LB\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias[3].ejercicios[1].seriesObjetivo").value(4))
                .andExpect(jsonPath("$.dias[3].ejercicios[1].repsMin").value(6))
                .andExpect(jsonPath("$.dias[1].ejercicios[0].seriesObjetivo").value(3)); // Pull no cambia

        // Agregar un ejercicio por tiempo en el Día 1 lo agrega al Día 4
        r = mvc.perform(json(post("/api/rutina/dias/" + push1 + "/ejercicios")).content(
                        "{\"nombre\":\"Plancha\",\"seriesObjetivo\":3,\"repsMin\":30,\"repsMax\":60,\"pesoBase\":0,\"unidad\":\"KG\",\"medida\":\"TIEMPO\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias[0].ejercicios[5].nombre").value("Plancha"))
                .andExpect(jsonPath("$.dias[0].ejercicios[5].medida").value("TIEMPO"))
                .andExpect(jsonPath("$.dias[3].ejercicios[5].nombre").value("Plancha"))
                .andReturn().getResponse().getContentAsString();
        String planchaDia4 = JsonPath.read(r, "$.dias[3].ejercicios[5].id");
        String planchaId = JsonPath.read(r, "$.dias[3].ejercicios[5].ejercicioId");

        // Quitarlo del Día 4 lo quita del Día 1
        mvc.perform(delete("/api/rutina/ejercicios/" + planchaDia4))
                .andExpect(jsonPath("$.dias[0].ejercicios.length()").value(5))
                .andExpect(jsonPath("$.dias[3].ejercicios.length()").value(5));

        // RN-45: en un ejercicio por tiempo la serie va en segundos (hasta 10 h)
        mvc.perform(json(post("/api/rutina/dias/" + push1 + "/ejercicios")).content(
                "{\"nombre\":\"Plancha\",\"seriesObjetivo\":3,\"repsMin\":30,\"repsMax\":60,\"pesoBase\":0,\"unidad\":\"KG\",\"medida\":\"TIEMPO\"}"));
        mvc.perform(json(put("/api/sesiones/t1")).content(
                        "{\"diaRutinaId\":\"" + push1 + "\",\"fecha\":\"2026-12-01\",\"iniciadaEn\":\"2026-12-01T22:00:00Z\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(json(put("/api/series/t1-1")).content(serie("t1", planchaId, 1, 90)))
                .andExpect(status().isOk());
        mvc.perform(json(put("/api/series/t1-2")).content(serie("t1", planchaId, 2, 40000)))
                .andExpect(status().isBadRequest());
        // RN-18: en repeticiones siguen siendo máximo 200
        mvc.perform(json(put("/api/series/t1-3")).content(serie("t1", bancaId, 1, 300)))
                .andExpect(status().isBadRequest());

        // RN-44: con series registradas, el formato ya no se puede cambiar
        String planchaDia1 = JsonPath.read(rutina(), "$.dias[0].ejercicios[5].id");
        mvc.perform(json(put("/api/rutina/ejercicios/" + planchaDia1)).content(
                        "{\"nombre\":\"Plancha\",\"seriesObjetivo\":3,\"repsMin\":8,\"repsMax\":12,\"pesoBase\":0,\"unidad\":\"KG\",\"medida\":\"REPS\"}"))
                .andExpect(status().isConflict());

        // El plan informa el formato
        mvc.perform(get("/api/planes"))
                .andExpect(jsonPath("$[0].ejercicios[5].medida").value("TIEMPO"))
                .andExpect(jsonPath("$[0].ejercicios[0].medida").value("REPS"));
    }

    private static String serie(String sesion, String ejercicio, int numero, int reps) {
        return "{\"sesionId\":\"" + sesion + "\",\"ejercicioId\":\"" + ejercicio + "\",\"numero\":" + numero
                + ",\"peso\":0,\"reps\":" + reps + ",\"descansoSeg\":null,\"adicional\":false,\"unidad\":\"KG\"}";
    }
}
