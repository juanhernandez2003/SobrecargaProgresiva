package com.juanhernandez.sobrecarga.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** RN-56 a RN-62: perfil, recordatorios, fotos de progreso y almacenamiento. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:perfilfotos;DB_CLOSE_DELAY=-1",
        "app.api-key=",
        "app.almacenamiento.limite-mb=1"
})
@AutoConfigureMockMvc
@DirtiesContext
class PerfilFotosApiTest {

    /** Un "JPEG" mínimo: lo único que revisa el servidor es la firma FF D8 FF. */
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3, 4, 5, 6};
    private static final byte[] MINI = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 9};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 1, 2};

    @Autowired
    private MockMvc mvc;

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder req) {
        return req.contentType(MediaType.APPLICATION_JSON);
    }

    private static String b64(byte[] b) {
        return "\"" + Base64.getEncoder().encodeToString(b) + "\"";
    }

    private static String foto(String fecha, String etiqueta, byte[] imagen, byte[] mini) {
        return "{\"fecha\":\"" + fecha + "\",\"etiqueta\":" + (etiqueta == null ? "null" : "\"" + etiqueta + "\"")
                + (imagen == null ? "" : ",\"imagen\":" + b64(imagen) + ",\"miniatura\":" + b64(mini)
                + ",\"ancho\":1200,\"alto\":1600") + "}";
    }

    @Test
    void perfilFotosYAlmacenamiento() throws Exception {
        // RN-58: por defecto, recordatorios semanales el domingo y sin altura
        mvc.perform(get("/api/perfil"))
                .andExpect(jsonPath("$.alturaCm").doesNotExist())
                .andExpect(jsonPath("$.recordatorioPeso").value("SEMANAL"))
                .andExpect(jsonPath("$.diaFotos").value(7));
        mvc.perform(json(put("/api/perfil")).content(
                        "{\"alturaCm\":175,\"recordatorioPeso\":\"SEMANAL\",\"diaPeso\":7,"
                                + "\"recordatorioFotos\":\"QUINCENAL\",\"diaFotos\":6}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alturaCm").value(175.0));
        // RN-56: altura entre 100 y 250 cm
        mvc.perform(json(put("/api/perfil")).content(
                        "{\"alturaCm\":90,\"recordatorioPeso\":\"SEMANAL\",\"diaPeso\":7,"
                                + "\"recordatorioFotos\":\"SEMANAL\",\"diaFotos\":7}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/perfil")).andExpect(jsonPath("$.recordatorioFotos").value("QUINCENAL"));

        // RN-59: subir fotos (JPEG), con o sin etiqueta
        mvc.perform(json(put("/api/fotos/f1")).content(foto("2026-12-06", "FRENTE", JPEG, MINI)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bytes").value(15))
                .andExpect(jsonPath("$.etiqueta").value("FRENTE"));
        mvc.perform(json(put("/api/fotos/f2")).content(foto("2026-12-08", null, JPEG, MINI)))
                .andExpect(status().isOk());
        mvc.perform(json(put("/api/fotos/f3")).content(foto("2026-12-08", null, PNG, MINI)))
                .andExpect(status().isBadRequest());
        mvc.perform(json(put("/api/fotos/f3")).content(foto("2026-12-08", null, null, null)))
                .andExpect(status().isBadRequest());
        // Cambiar fecha y etiqueta sin volver a subir la imagen
        mvc.perform(json(put("/api/fotos/f1")).content(foto("2026-12-05", "PERFIL", null, null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bytes").value(15))
                .andExpect(jsonPath("$.fecha").value("2026-12-05"));

        mvc.perform(get("/api/fotos"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value("f2"));
        // RN-60: la imagen y la miniatura se sirven como JPEG y el teléfono las guarda en caché
        mvc.perform(get("/api/fotos/f1/imagen"))
                .andExpect(status().isOk())
                .andExpect(content().bytes(JPEG))
                .andExpect(header().string("Cache-Control", "private, max-age=31536000, immutable"));
        mvc.perform(get("/api/fotos/f1/miniatura")).andExpect(content().bytes(MINI));

        // RN-61: uso del almacenamiento (en H2, el de las fotos) contra el límite configurado
        mvc.perform(get("/api/almacenamiento"))
                .andExpect(jsonPath("$.fotos").value(2))
                .andExpect(jsonPath("$.fotosBytes").value(30))
                .andExpect(jsonPath("$.limiteBytes").value(1048576));

        // El respaldo lleva el perfil pero no las fotos, e importarlo no las borra
        String respaldo = mvc.perform(get("/api/respaldo")).andReturn().getResponse().getContentAsString();
        mvc.perform(json(post("/api/respaldo?confirmar=true")).content(respaldo)).andExpect(status().is2xxSuccessful());
        mvc.perform(get("/api/perfil")).andExpect(jsonPath("$.alturaCm").value(175.0));
        mvc.perform(get("/api/fotos")).andExpect(jsonPath("$.length()").value(2));

        // RN-62: borrar varias de una vez; una que no existe no falla
        mvc.perform(json(post("/api/fotos/borrar")).content("{\"ids\":[\"f1\",\"no-existe\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.borradas").value(1));
        mvc.perform(delete("/api/fotos/f2")).andExpect(status().isNoContent());
        mvc.perform(get("/api/fotos/f2/imagen")).andExpect(status().isNotFound());
        mvc.perform(get("/api/fotos")).andExpect(jsonPath("$.length()").value(0));
    }
}
