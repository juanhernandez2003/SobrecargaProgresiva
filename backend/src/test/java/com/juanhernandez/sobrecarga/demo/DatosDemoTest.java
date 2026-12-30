package com.juanhernandez.sobrecarga.demo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.juanhernandez.sobrecarga.api.RespaldoDto;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SerieR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SesionR;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/** Datos de ejemplo del modo demo: recientes, realistas y siempre iguales. */
class DatosDemoTest {

    private static final LocalDate HOY = LocalDate.of(2026, 12, 30);
    private static final ZoneId BOGOTA = ZoneId.of("America/Bogota");
    private final RespaldoDto datos = DatosDemo.generar(HOY, BOGOTA);

    @Test
    void elUltimoEntrenoFueAyerYTodosSonDelPasado() {
        List<LocalDate> fechas = datos.sesiones().stream().map(SesionR::fecha).sorted().toList();
        assertEquals(HOY.minusDays(1), fechas.getLast());
        assertTrue(fechas.getFirst().isAfter(HOY.minusWeeks(DatosDemo.SEMANAS + 1)));
        assertTrue(datos.sesiones().stream().allMatch(s -> s.finalizadaEn() != null),
                "ninguna sesión queda en curso");
    }

    @Test
    void elCicloTerminaEnLegsParaQueHoyToquePush() {
        assertEquals(0, datos.sesiones().size() % 3);
        assertTrue(datos.sesiones().size() >= 18, "unas 8 semanas de historial");
        SesionR ultima = datos.sesiones().stream().max(Comparator.comparing(SesionR::fecha)).orElseThrow();
        String legs = datos.dias().stream().filter(d -> d.nombre().equals("Legs")).findFirst().orElseThrow().id();
        assertEquals(legs, ultima.diaRutinaId());
    }

    @Test
    void variosEjerciciosSubenDePeso() {
        Map<String, List<SerieR>> porEjercicio = datos.series().stream()
                .collect(Collectors.groupingBy(SerieR::ejercicioId));
        long conProgreso = porEjercicio.values().stream()
                .filter(series -> {
                    double primero = series.getFirst().peso();
                    double ultimo = series.getLast().peso();
                    return ultimo > primero + 1e-9;
                })
                .count();
        assertTrue(conProgreso >= 3, "se ve la sobrecarga progresiva en varios ejercicios: " + conProgreso);
    }

    @Test
    void tieneLasFuncionesQueValeLaPenaMostrar() {
        assertTrue(datos.series().stream().anyMatch(s -> !s.drops().isEmpty()), "un dropset");
        assertTrue(datos.series().stream().anyMatch(s -> s.izquierda() != null), "un ejercicio unilateral");
        assertTrue(datos.ejercicios().stream().anyMatch(e -> e.medida().name().equals("TIEMPO")), "uno por tiempo");
        assertTrue(datos.pesosCorporales().size() >= 7, "peso corporal semanal");
        assertTrue(datos.series().stream().allMatch(s -> s.desglose() == null));
    }

    @Test
    void esDeterminista() {
        RespaldoDto otra = DatosDemo.generar(HOY, BOGOTA);
        assertEquals(datos.series(), otra.series());
        assertEquals(datos.sesiones(), otra.sesiones());
        assertEquals(datos.pesosCorporales(), otra.pesosCorporales());
    }

    @Test
    void soloArrancaConUnaBaseEnMemoria() {
        InicializadorDemo.exigirBaseEnMemoria("jdbc:h2:mem:demo;DB_CLOSE_DELAY=-1");
        assertThrows(IllegalStateException.class,
                () -> InicializadorDemo.exigirBaseEnMemoria("jdbc:postgresql://ep-algo.neon.tech/neondb"));
        assertThrows(IllegalStateException.class,
                () -> InicializadorDemo.exigirBaseEnMemoria("jdbc:h2:file:./data/sobrecarga"));
        assertThrows(IllegalStateException.class, () -> InicializadorDemo.exigirBaseEnMemoria(null));
    }
}
