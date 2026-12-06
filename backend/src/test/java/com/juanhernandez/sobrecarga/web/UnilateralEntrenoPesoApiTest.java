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

/** RN-50 a RN-55: ejercicios unilaterales, tiempo de entreno y peso corporal. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:unilateral;DB_CLOSE_DELAY=-1",
        "app.api-key="
})
@AutoConfigureMockMvc
@DirtiesContext
class UnilateralEntrenoPesoApiTest {

    @Autowired
    private MockMvc mvc;

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req) {
        return req.contentType(MediaType.APPLICATION_JSON);
    }

    private static String serie(String sesion, String ejercicio, int numero, double peso, int reps, String extra) {
        return "{\"sesionId\":\"" + sesion + "\",\"ejercicioId\":\"" + ejercicio + "\",\"numero\":" + numero
                + ",\"peso\":" + peso + ",\"reps\":" + reps + ",\"descansoSeg\":null,\"adicional\":false,"
                + "\"unidad\":\"KG\"" + extra + "}";
    }

    private static String izq(double peso, int reps) {
        return ",\"izquierda\":{\"peso\":" + peso + ",\"reps\":" + reps + ",\"unidad\":\"KG\"}";
    }

    private static String sesion(String dia, String fecha) {
        return "{\"diaRutinaId\":\"" + dia + "\",\"fecha\":\"" + fecha + "\",\"iniciadaEn\":\"" + fecha + "T22:00:00Z\"}";
    }

    @Test
    void unilateralTiempoDeEntrenoYPesoCorporal() throws Exception {
        String r = mvc.perform(json(post("/api/rutina/plantilla"))).andReturn().getResponse().getContentAsString();
        String push = JsonPath.read(r, "$.dias[0].id");
        String config = JsonPath.read(r, "$.dias[0].ejercicios[4].id");
        String triceps = JsonPath.read(r, "$.dias[0].ejercicios[4].ejercicioId");

        // RN-50: marcar el ejercicio como unilateral lo cambia en todas partes (también en el Día 4, gemelo)
        mvc.perform(json(put("/api/rutina/ejercicios/" + config)).content(
                        "{\"nombre\":\"Extensión de tríceps en polea\",\"seriesObjetivo\":3,\"repsMin\":10,\"repsMax\":15,"
                                + "\"pesoBase\":0,\"unidad\":\"KG\",\"medida\":\"REPS\",\"unilateral\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias[0].ejercicios[4].unilateral").value(true))
                .andExpect(jsonPath("$.dias[3].ejercicios[4].unilateral").value(true))
                .andExpect(jsonPath("$.dias[0].ejercicios[0].unilateral").value(false));

        mvc.perform(json(put("/api/sesiones/u1")).content(sesion(push, "2026-12-01"))).andExpect(status().isNoContent());
        mvc.perform(json(put("/api/series/u1-1")).content(serie("u1", triceps, 1, 10, 12, izq(10, 10))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.izquierda.reps").value(10));
        mvc.perform(json(put("/api/series/u1-2")).content(serie("u1", triceps, 2, 10, 12, izq(8, 12))))
                .andExpect(status().isOk());
        // Sin dropset en series unilaterales, y los mismos límites de reps
        mvc.perform(json(put("/api/series/u1-3")).content(serie("u1", triceps, 3, 10, 12,
                        izq(8, 12) + ",\"drops\":[{\"peso\":5,\"reps\":6,\"unidad\":\"KG\"}]")))
                .andExpect(status().isBadRequest());
        mvc.perform(json(put("/api/series/u1-3")).content(serie("u1", triceps, 3, 10, 12, izq(8, 300))))
                .andExpect(status().isBadRequest());

        // RN-53: el tiempo de entreno llega al terminar la sesión
        mvc.perform(json(post("/api/sesiones/u1/finalizar")).content(
                        "{\"finalizadaEn\":\"2026-12-01T23:10:00Z\",\"entrenoInicio\":\"2026-12-01T22:05:00Z\","
                                + "\"entrenoFin\":\"2026-12-01T23:02:30Z\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/sesiones/u1"))
                .andExpect(jsonPath("$.entrenoInicio").value("2026-12-01T22:05:00Z"))
                .andExpect(jsonPath("$.entrenoFin").value("2026-12-01T23:02:30Z"))
                .andExpect(jsonPath("$.ejercicios[0].unilateral").value(true))
                .andExpect(jsonPath("$.ejercicios[0].hoy[1].izquierda.peso").value(8.0));

        // RN-52: la sesión anterior trae los dos lados
        mvc.perform(get("/api/planes"))
                .andExpect(jsonPath("$[0].ejercicios[4].unilateral").value(true))
                .andExpect(jsonPath("$[0].ejercicios[4].anterior.series[1].izquierda.reps").value(12));

        // RN-51: 120 + 100 + 120 + 96 = 436 contra 220 hoy; faltan 216 → floor(216 / 20) + 1 = 11 por lado
        mvc.perform(json(put("/api/sesiones/u2")).content(sesion(push, "2026-12-04"))).andExpect(status().isNoContent());
        mvc.perform(json(put("/api/series/u2-1")).content(serie("u2", triceps, 1, 10, 12, izq(10, 10))))
                .andExpect(status().isOk());
        mvc.perform(get("/api/sesiones/u2"))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.volumenAnterior").value(436.0))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.porLado").value(true))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.repsNecesarias").value(11));
        // Un intervalo al revés se guarda sin dato
        mvc.perform(json(post("/api/sesiones/u2/finalizar")).content(
                        "{\"entrenoInicio\":\"2026-12-04T23:00:00Z\",\"entrenoFin\":\"2026-12-04T22:00:00Z\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/sesiones/u2")).andExpect(jsonPath("$.entrenoInicio").doesNotExist());

        // RN-54: peso corporal, uno por fecha; guardar otra vez la misma fecha lo reemplaza
        mvc.perform(json(put("/api/peso-corporal/2026-12-06")).content("{\"peso\":72.5,\"unidad\":\"KG\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fecha").value("2026-12-06"));
        mvc.perform(json(put("/api/peso-corporal/2026-12-06")).content("{\"peso\":72.0,\"unidad\":\"KG\"}"))
                .andExpect(status().isOk());
        mvc.perform(json(put("/api/peso-corporal/2026-11-29")).content("{\"peso\":72.8,\"unidad\":\"LB\"}"))
                .andExpect(status().isOk());
        mvc.perform(json(put("/api/peso-corporal/2026-11-30")).content("{\"peso\":10,\"unidad\":\"KG\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/peso-corporal"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].fecha").value("2026-12-06"))
                .andExpect(jsonPath("$[0].peso").value(72.0))
                .andExpect(jsonPath("$[1].unidad").value("LB"));
        mvc.perform(delete("/api/peso-corporal/2026-11-29")).andExpect(status().isNoContent());
        mvc.perform(get("/api/peso-corporal")).andExpect(jsonPath("$.length()").value(1));

        // El respaldo conserva los tres
        String respaldo = mvc.perform(get("/api/respaldo")).andReturn().getResponse().getContentAsString();
        mvc.perform(json(post("/api/respaldo?confirmar=true")).content(respaldo)).andExpect(status().is2xxSuccessful());
        mvc.perform(get("/api/peso-corporal")).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/sesiones/u1"))
                .andExpect(jsonPath("$.entrenoFin").value("2026-12-01T23:02:30Z"))
                .andExpect(jsonPath("$.ejercicios[0].unilateral").value(true))
                .andExpect(jsonPath("$.ejercicios[0].hoy[0].izquierda.reps").value(10));
    }
}
