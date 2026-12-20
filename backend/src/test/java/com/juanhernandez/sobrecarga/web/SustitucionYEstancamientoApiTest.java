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

/** RN-67 (estancamiento), RN-68 (cambiar un ejercicio en la sesión) y RN-69 (pesos sumados en kg y lb). */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:sustitucion;DB_CLOSE_DELAY=-1",
        "app.api-key="
})
@AutoConfigureMockMvc
@DirtiesContext
class SustitucionYEstancamientoApiTest {

    /** 20 kg + 25 lb, en kg */
    private static final double MIXTO_KG = 20 + 25 * 0.45359237;

    @Autowired
    private MockMvc mvc;

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req) {
        return req.contentType(MediaType.APPLICATION_JSON);
    }

    private static String serie(String sesion, String ejercicio, int numero, double peso, int reps, String desglose) {
        return "{\"sesionId\":\"" + sesion + "\",\"ejercicioId\":\"" + ejercicio + "\",\"numero\":" + numero
                + ",\"peso\":" + peso + ",\"reps\":" + reps + ",\"descansoSeg\":null,\"adicional\":false,"
                + "\"unidad\":\"KG\",\"desglose\":" + (desglose == null ? "null" : "\"" + desglose + "\"") + "}";
    }

    private void sesionCon(String id, String dia, String fecha, String ejercicio, int reps) throws Exception {
        mvc.perform(json(put("/api/sesiones/" + id)).content(
                        "{\"diaRutinaId\":\"" + dia + "\",\"fecha\":\"" + fecha + "\",\"iniciadaEn\":\"" + fecha
                                + "T22:00:00Z\"}"))
                .andExpect(status().isNoContent());
        for (int n = 1; n <= 3; n++) {
            mvc.perform(json(put("/api/series/" + id + "-" + n)).content(serie(id, ejercicio, n, 40, reps, null)))
                    .andExpect(status().isOk());
        }
        mvc.perform(json(post("/api/sesiones/" + id + "/finalizar")).content("{}")).andExpect(status().isOk());
    }

    @Test
    void estancamientoSustitucionYPesosSumados() throws Exception {
        String r = mvc.perform(json(post("/api/rutina/plantilla"))).andReturn().getResponse().getContentAsString();
        String push = JsonPath.read(r, "$.dias[0].id");
        String banca = JsonPath.read(r, "$.dias[0].ejercicios[0].ejercicioId");
        String bancaNombre = JsonPath.read(r, "$.dias[0].ejercicios[0].nombre");
        String inclinado = JsonPath.read(r, "$.dias[0].ejercicios[1].ejercicioId");

        // RN-67: 3×10, 3×10, 3×10, 3×9 → tres sesiones seguidas sin sobrecarga (la primera no se evalúa)
        sesionCon("e1", push, "2026-12-01", banca, 10);
        mvc.perform(get("/api/planes")).andExpect(jsonPath("$[0].ejercicios[0].sesionesSinSobrecarga").value(0));
        sesionCon("e2", push, "2026-12-03", banca, 10);
        sesionCon("e3", push, "2026-12-05", banca, 10);
        sesionCon("e4", push, "2026-12-07", banca, 9);
        mvc.perform(get("/api/planes"))
                .andExpect(jsonPath("$[0].ejercicios[0].sesionesSinSobrecarga").value(3))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.sesionId").value("e4"));

        // RN-68: hoy la banca está ocupada → se hace un ejercicio nuevo en su lugar
        mvc.perform(json(put("/api/sesiones/s5")).content(
                        "{\"diaRutinaId\":\"" + push + "\",\"fecha\":\"2026-12-09\",\"iniciadaEn\":\"2026-12-09T22:00:00Z\"}"))
                .andExpect(status().isNoContent());
        String cambio = "{\"ejercicioId\":\"maquina-1\",\"nombre\":\"Press en máquina\",\"medida\":\"REPS\",\"unilateral\":false}";
        mvc.perform(json(put("/api/sesiones/s5/sustituciones/" + banca)).content(cambio)).andExpect(status().isNoContent());
        // Idempotente: el teléfono puede reenviarla
        mvc.perform(json(put("/api/sesiones/s5/sustituciones/" + banca)).content(cambio)).andExpect(status().isNoContent());
        // Un ejercicio que ya está en el día no puede ser sustituto
        mvc.perform(json(put("/api/sesiones/s5/sustituciones/" + banca))
                        .content("{\"ejercicioId\":\"" + inclinado + "\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/planes/sustituto").param("dia", push).param("original", banca).param("ejercicio", "maquina-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Press en máquina"))
                .andExpect(jsonPath("$.enLugarDeId").value(banca))
                .andExpect(jsonPath("$.enLugarDeNombre").value(bancaNombre))
                .andExpect(jsonPath("$.seriesObjetivo").value(3))
                .andExpect(jsonPath("$.anterior").doesNotExist());
        mvc.perform(get("/api/inicio"))
                .andExpect(jsonPath("$.sesionActiva.sustituciones[0].ejercicioOriginalId").value(banca))
                .andExpect(jsonPath("$.sesionActiva.sustituciones[0].nombre").value("Press en máquina"));

        // RN-69: barra de 20 kg + discos de 25 lb
        mvc.perform(json(put("/api/series/s5-1")).content(serie("s5", "maquina-1", 1, MIXTO_KG, 10, "20:KG+25:LB")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.desglose").value("20:KG+25:LB"));
        // Un desglose que no suma el total se rechaza
        mvc.perform(json(put("/api/series/s5-2")).content(serie("s5", "maquina-1", 2, 45, 10, "20:KG+25:LB")))
                .andExpect(status().isBadRequest());
        // Con series, el sustituto ya no se puede deshacer
        mvc.perform(delete("/api/sesiones/s5/sustituciones/" + banca)).andExpect(status().isConflict());
        mvc.perform(json(post("/api/sesiones/s5/finalizar")).content("{}")).andExpect(status().isOk());

        // El resumen pone el sustituto en el lugar del original y dice a quién reemplazó
        mvc.perform(get("/api/sesiones/s5"))
                .andExpect(jsonPath("$.ejercicios[0].nombre").value("Press en máquina"))
                .andExpect(jsonPath("$.ejercicios[0].enLugarDe").value(bancaNombre))
                .andExpect(jsonPath("$.ejercicios[0].hoy[0].desglose").value("20:KG+25:LB"));
        // El historial de la banca sigue intacto: su sesión anterior es la e4, no la s5
        mvc.perform(get("/api/planes"))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.sesionId").value("e4"))
                .andExpect(jsonPath("$[0].ejercicios[0].sesionesSinSobrecarga").value(3));
        // La próxima vez que se sustituya, el sustituto ya trae su sesión anterior
        mvc.perform(get("/api/planes/sustituto").param("dia", push).param("original", banca).param("ejercicio", "maquina-1"))
                .andExpect(jsonPath("$.anterior.sesionId").value("s5"));

        // El respaldo conserva la sustitución y el desglose
        String respaldo = mvc.perform(get("/api/respaldo")).andReturn().getResponse().getContentAsString();
        mvc.perform(json(post("/api/respaldo?confirmar=true")).content(respaldo)).andExpect(status().is2xxSuccessful());
        mvc.perform(get("/api/sesiones/s5"))
                .andExpect(jsonPath("$.ejercicios[0].enLugarDe").value(bancaNombre))
                .andExpect(jsonPath("$.ejercicios[0].hoy[0].desglose").value("20:KG+25:LB"));
    }
}
