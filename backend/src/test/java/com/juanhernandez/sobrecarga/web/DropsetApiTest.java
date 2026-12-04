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

/** RN-47 y RN-48: dropsets. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:dropsets;DB_CLOSE_DELAY=-1",
        "app.api-key="
})
@AutoConfigureMockMvc
@DirtiesContext
class DropsetApiTest {

    @Autowired
    private MockMvc mvc;

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req) {
        return req.contentType(MediaType.APPLICATION_JSON);
    }

    private static String serie(String sesion, String ejercicio, int numero, double peso, int reps, String drops) {
        return "{\"sesionId\":\"" + sesion + "\",\"ejercicioId\":\"" + ejercicio + "\",\"numero\":" + numero
                + ",\"peso\":" + peso + ",\"reps\":" + reps + ",\"descansoSeg\":null,\"adicional\":false,"
                + "\"unidad\":\"KG\",\"drops\":" + drops + "}";
    }

    private static String sesion(String dia, String fecha) {
        return "{\"diaRutinaId\":\"" + dia + "\",\"fecha\":\"" + fecha + "\",\"iniciadaEn\":\"" + fecha + "T22:00:00Z\"}";
    }

    @Test
    void elDropsetSeGuardaSeMuestraYCuentaParaElVolumen() throws Exception {
        String r = mvc.perform(json(post("/api/rutina/plantilla"))).andReturn().getResponse().getContentAsString();
        String push = JsonPath.read(r, "$.dias[0].id");
        String banca = JsonPath.read(r, "$.dias[0].ejercicios[0].ejercicioId");

        mvc.perform(json(put("/api/sesiones/d1")).content(sesion(push, "2026-12-01"))).andExpect(status().isNoContent());

        // RN-47: 40 kg × 10, luego 30 × 6 y 20 × 5 sin descanso
        mvc.perform(json(put("/api/series/d1-1")).content(serie("d1", banca, 1, 40, 10,
                        "[{\"peso\":30,\"reps\":6,\"unidad\":\"KG\"},{\"peso\":20,\"reps\":5,\"unidad\":\"KG\"}]")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.drops.length()").value(2))
                .andExpect(jsonPath("$.drops[1].peso").value(20.0));

        // Cada bajada debe llevar menos peso que la anterior
        mvc.perform(json(put("/api/series/d1-2")).content(serie("d1", banca, 2, 40, 10,
                        "[{\"peso\":40,\"reps\":6,\"unidad\":\"KG\"}]")))
                .andExpect(status().isBadRequest());
        mvc.perform(json(put("/api/series/d1-2")).content(serie("d1", banca, 2, 40, 10,
                        "[{\"peso\":30,\"reps\":6,\"unidad\":\"KG\"},{\"peso\":35,\"reps\":4,\"unidad\":\"KG\"}]")))
                .andExpect(status().isBadRequest());
        // Hasta 5 bajadas
        mvc.perform(json(put("/api/series/d1-2")).content(serie("d1", banca, 2, 40, 10,
                        "[{\"peso\":35,\"reps\":1},{\"peso\":30,\"reps\":1},{\"peso\":25,\"reps\":1},"
                                + "{\"peso\":20,\"reps\":1},{\"peso\":15,\"reps\":1},{\"peso\":10,\"reps\":1}]")))
                .andExpect(status().isBadRequest());

        // Solo en ejercicios por repeticiones
        r = mvc.perform(json(post("/api/rutina/dias/" + push + "/ejercicios")).content(
                        "{\"nombre\":\"Plancha\",\"seriesObjetivo\":3,\"repsMin\":30,\"repsMax\":60,\"pesoBase\":0,\"unidad\":\"KG\",\"medida\":\"TIEMPO\"}"))
                .andReturn().getResponse().getContentAsString();
        String plancha = JsonPath.read(r, "$.dias[0].ejercicios[5].ejercicioId");
        mvc.perform(json(put("/api/series/d1-3")).content(serie("d1", plancha, 1, 10, 60,
                        "[{\"peso\":5,\"reps\":30,\"unidad\":\"KG\"}]")))
                .andExpect(status().isBadRequest());

        mvc.perform(json(post("/api/sesiones/d1/finalizar")).content("{}")).andExpect(status().isOk());

        // RN-49: la próxima vez la sesión anterior trae el dropset
        mvc.perform(get("/api/planes"))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.series[0].drops.length()").value(2))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.series[0].drops[0].reps").value(6));

        // RN-48: el volumen anterior incluye las bajadas: 400 + 180 + 100 = 680
        mvc.perform(json(put("/api/sesiones/d2")).content(sesion(push, "2026-12-04"))).andExpect(status().isNoContent());
        mvc.perform(json(put("/api/series/d2-1")).content(serie("d2", banca, 1, 40, 10,
                        "[{\"peso\":30,\"reps\":8,\"unidad\":\"KG\"}]")))
                .andExpect(status().isOk());
        // Volver a enviar la serie sin dropset lo quita (idempotente, reemplaza)
        mvc.perform(json(put("/api/series/d2-1")).content(serie("d2", banca, 1, 40, 10, "[]")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.drops.length()").value(0));
        mvc.perform(get("/api/sesiones/d2"))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.volumenAnterior").value(680.0))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.volumenHoy").value(400.0))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.repsAnterior").value(21))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.pesoMaxAnterior").value(40.0))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.resultado").value("NO_LOGRADA"));

        // Respaldo: exportar e importar conserva el dropset
        String respaldo = mvc.perform(get("/api/respaldo")).andReturn().getResponse().getContentAsString();
        mvc.perform(json(post("/api/respaldo?confirmar=true")).content(respaldo)).andExpect(status().is2xxSuccessful());
        mvc.perform(get("/api/planes"))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.series[0].drops.length()").value(2));
    }
}
