package com.juanhernandez.sobrecarga.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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

/** Recorre el flujo completo por HTTP: rutina → sesión → series → sesión anterior → calendario. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:flujo;DB_CLOSE_DELAY=-1",
        "app.api-key=clave-de-prueba"
})
@AutoConfigureMockMvc
@DirtiesContext
class FlujoApiTest {

    private static final String CLAVE = "clave-de-prueba";

    @Autowired
    private MockMvc mvc;

    private MockHttpServletRequestBuilder conClave(MockHttpServletRequestBuilder req) {
        return req.header(ApiKeyFilter.HEADER, CLAVE).contentType(MediaType.APPLICATION_JSON);
    }

    @Test
    void sinApiKeyResponde401PeroSaludEsPublica() throws Exception {
        mvc.perform(get("/api/inicio")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/salud")).andExpect(status().isOk());
    }

    @Test
    void flujoCompletoDeDosSesiones() throws Exception {
        // RN-06: plantilla PPL
        String rutina = mvc.perform(conClave(post("/api/rutina/plantilla")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias.length()").value(6))
                .andReturn().getResponse().getContentAsString();
        String diaPush = JsonPath.read(rutina, "$.dias[0].id");
        String diaPull = JsonPath.read(rutina, "$.dias[1].id");
        String banca = JsonPath.read(rutina, "$.dias[0].ejercicios[0].ejercicioId");

        // RN-07: sin sesiones toca el Día 1
        mvc.perform(conClave(get("/api/inicio")))
                .andExpect(jsonPath("$.diaSugeridoId").value(diaPush))
                .andExpect(jsonPath("$.sesionActiva").doesNotExist());

        // Primera sesión: 3 x 10 @ 40
        crearSesion("s1", diaPush, "2026-11-27", "2026-11-27T22:00:00Z");
        for (int n = 1; n <= 3; n++) {
            guardarSerie("s1-" + n, "s1", banca, n, 40, 10, n < 3 ? 90 : null);
        }
        mvc.perform(conClave(get("/api/inicio"))).andExpect(jsonPath("$.sesionActiva.id").value("s1"));
        mvc.perform(conClave(post("/api/sesiones/s1/finalizar")).content("{\"finalizadaEn\":\"2026-11-27T23:00:00Z\"}"))
                .andExpect(jsonPath("$.descartada").value(false));

        // RN-07: después del Día 1 toca el Día 2
        mvc.perform(conClave(get("/api/inicio")))
                .andExpect(jsonPath("$.diaSugeridoId").value(diaPull))
                .andExpect(jsonPath("$.primeraFecha").value("2026-11-27"));

        // RN-12: el plan del Día 1 trae la sesión anterior de press de banca
        mvc.perform(conClave(get("/api/planes")))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.fecha").value("2026-11-27"))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.series.length()").value(3))
                .andExpect(jsonPath("$[0].ejercicios[0].anterior.series[0].descansoSeg").value(90))
                .andExpect(jsonPath("$[0].ejercicios[1].anterior").doesNotExist());

        // Segunda sesión del Día 1 con menos reps: no hay sobrecarga
        crearSesion("s2", diaPush, "2026-12-04", "2026-12-04T22:00:00Z");
        guardarSerie("s2-1", "s2", banca, 1, 40, 10, 95);
        guardarSerie("s2-2", "s2", banca, 2, 40, 9, 100);
        guardarSerie("s2-3", "s2", banca, 3, 40, 9, null);

        // RN-24: un descanso de más de 30 min no se guarda
        guardarSerie("s2-2", "s2", banca, 2, 40, 9, 4000);

        mvc.perform(conClave(get("/api/sesiones/s2")))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.resultado").value("NO_LOGRADA"))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.volumenFaltante").value(80.0))
                .andExpect(jsonPath("$.ejercicios[0].evaluacion.repsNecesarias").value(3))
                .andExpect(jsonPath("$.ejercicios[0].hoy[1].descansoSeg").doesNotExist());

        // RN-20: borrar la serie 1 renumera las demás
        mvc.perform(conClave(delete("/api/series/s2-1"))).andExpect(status().isNoContent());
        mvc.perform(conClave(get("/api/sesiones/s2")))
                .andExpect(jsonPath("$.ejercicios[0].hoy[0].id").value("s2-2"))
                .andExpect(jsonPath("$.ejercicios[0].hoy[0].numero").value(1));

        // RN-38: empezar otra sesión cierra la que estaba en curso
        crearSesion("s3", diaPull, "2026-12-05", "2026-12-05T22:00:00Z");
        mvc.perform(conClave(get("/api/calendario").param("desde", "2026-11-01").param("hasta", "2026-12-31")))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].sesionId").value("s2"))
                .andExpect(jsonPath("$[1].diaNombre").value("Push"));

        // RN-34: una sesión sin series se descarta al terminarla
        mvc.perform(conClave(post("/api/sesiones/s3/finalizar")))
                .andExpect(jsonPath("$.descartada").value(true));

        // Reintentar una creación no duplica (RN-36)
        crearSesion("s1", diaPush, "2026-11-27", "2026-11-27T22:00:00Z");
        mvc.perform(conClave(get("/api/respaldo")))
                .andExpect(jsonPath("$.sesiones.length()").value(2))
                .andExpect(jsonPath("$.series.length()").value(5));
    }

    @Test
    void validacionesDeLaRutina() throws Exception {
        String rutina = mvc.perform(conClave(post("/api/rutina/dias")).content("{\"nombre\":\"Full body\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<String> ids = JsonPath.read(rutina, "$.dias[*].id");
        String dia = ids.get(ids.size() - 1);

        // RN-02: mínimo no puede superar al máximo
        mvc.perform(conClave(post("/api/rutina/dias/" + dia + "/ejercicios"))
                        .content("{\"nombre\":\"Dominadas\",\"seriesObjetivo\":3,\"repsMin\":12,\"repsMax\":8,\"pesoBase\":0}"))
                .andExpect(status().isBadRequest());

        mvc.perform(conClave(post("/api/rutina/dias/" + dia + "/ejercicios"))
                        .content("{\"nombre\":\"Dominadas\",\"seriesObjetivo\":3,\"repsMin\":6,\"repsMax\":10,\"pesoBase\":0}"))
                .andExpect(status().isOk());

        // RN-03: mismo nombre con otras mayúsculas = mismo ejercicio, no se repite en el día
        mvc.perform(conClave(post("/api/rutina/dias/" + dia + "/ejercicios"))
                        .content("{\"nombre\":\"  dominadas \",\"seriesObjetivo\":3,\"repsMin\":6,\"repsMax\":10,\"pesoBase\":0}"))
                .andExpect(status().isConflict());

        // RN-05: un día sin sesiones se borra (no se archiva)
        mvc.perform(conClave(delete("/api/rutina/dias/" + dia)))
                .andExpect(jsonPath("$.archivado").value(false));
    }

    private void crearSesion(String id, String dia, String fecha, String iniciadaEn) throws Exception {
        mvc.perform(conClave(put("/api/sesiones/" + id)).content(
                        "{\"diaRutinaId\":\"" + dia + "\",\"fecha\":\"" + fecha + "\",\"iniciadaEn\":\"" + iniciadaEn + "\"}"))
                .andExpect(status().isNoContent());
    }

    private void guardarSerie(String id, String sesion, String ejercicio, int numero, double peso, int reps,
                              Integer descanso) throws Exception {
        String json = "{\"sesionId\":\"" + sesion + "\",\"ejercicioId\":\"" + ejercicio + "\",\"numero\":" + numero
                + ",\"peso\":" + peso + ",\"reps\":" + reps + ",\"descansoSeg\":" + descanso + ",\"adicional\":false}";
        mvc.perform(conClave(put("/api/series/" + id)).content(json)).andExpect(status().isOk());
    }
}
