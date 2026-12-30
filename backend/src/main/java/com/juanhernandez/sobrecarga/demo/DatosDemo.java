package com.juanhernandez.sobrecarga.demo;

import com.juanhernandez.sobrecarga.api.RespaldoDto;
import com.juanhernandez.sobrecarga.api.RespaldoDto.DiaR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.DropR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.EjercicioDiaR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.EjercicioR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.PerfilR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.PesoCorporalR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SerieR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SesionR;
import com.juanhernandez.sobrecarga.dominio.Frecuencia;
import com.juanhernandez.sobrecarga.dominio.Medida;
import com.juanhernandez.sobrecarga.dominio.Unidad;
import java.nio.charset.StandardCharsets;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Datos de ejemplo del modo demo: una rutina Push/Pull/Legs con unas 8 semanas de entrenos inventados que siguen
 * la doble progresión (RN-66), con pesos en kg y en lb, un dropset, un ejercicio unilateral, uno por tiempo y el
 * peso corporal de cada domingo. Las fechas se calculan desde hoy, así que la demo siempre parece reciente.
 * Es determinista (misma semilla): dos arranques el mismo día dan los mismos datos.
 */
public final class DatosDemo {

    /** Semanas de historial que se generan hacia atrás desde ayer. */
    static final int SEMANAS = 8;

    private static final long SEMILLA = 2026L;
    /** Días entre entrenos, en ciclo: lun-mié-vie-lun… se parece a 3 o 4 días por semana. */
    private static final int[] SEPARACION = {2, 2, 3};

    private DatosDemo() {
    }

    /** Un ejercicio de la rutina con su punto de partida (hace 8 semanas). */
    private record Plan(String nombre, Medida medida, boolean unilateral, Unidad unidad, double pesoInicial,
                        int repsMin, int repsMax, boolean conDropset) {

        double paso() {
            return unidad == Unidad.LB ? 5 : 2.5;
        }
    }

    private static final List<Map.Entry<String, List<Plan>>> RUTINA = List.of(
            Map.entry("Push", List.of(
                    new Plan("Press de banca", Medida.REPS, false, Unidad.KG, 55, 6, 10, false),
                    new Plan("Press inclinado con mancuernas", Medida.REPS, false, Unidad.LB, 45, 8, 12, false),
                    new Plan("Elevaciones laterales", Medida.REPS, false, Unidad.LB, 15, 12, 15, false),
                    new Plan("Extensión de tríceps en polea", Medida.REPS, false, Unidad.LB, 40, 10, 12, true))),
            Map.entry("Pull", List.of(
                    new Plan("Jalón al pecho", Medida.REPS, false, Unidad.LB, 100, 8, 12, false),
                    new Plan("Remo con mancuerna", Medida.REPS, true, Unidad.LB, 45, 8, 12, false),
                    new Plan("Face pull", Medida.REPS, false, Unidad.LB, 30, 12, 15, false),
                    new Plan("Curl de bíceps con barra", Medida.REPS, false, Unidad.LB, 45, 8, 12, false))),
            Map.entry("Legs", List.of(
                    new Plan("Sentadilla", Medida.REPS, false, Unidad.KG, 70, 6, 10, false),
                    new Plan("Peso muerto rumano", Medida.REPS, false, Unidad.KG, 60, 8, 12, false),
                    new Plan("Prensa", Medida.REPS, false, Unidad.LB, 180, 10, 15, false),
                    new Plan("Plancha", Medida.TIEMPO, false, Unidad.KG, 0, 30, 60, false))));

    /** Cómo va cada ejercicio: peso de trabajo (en su unidad) y reps de la primera serie. */
    private static final class Estado {
        double peso;
        int reps;

        Estado(double peso, int reps) {
            this.peso = peso;
            this.reps = reps;
        }
    }

    /**
     * @param hoy  fecha local del día en que arranca la demo; todos los entrenos son anteriores
     * @param zona zona horaria para las horas de los entrenos (la app se usa en Bogotá)
     */
    public static RespaldoDto generar(LocalDate hoy, ZoneId zona) {
        Azar azar = new Azar(SEMILLA);
        List<EjercicioR> ejercicios = new ArrayList<>();
        List<DiaR> dias = new ArrayList<>();
        List<EjercicioDiaR> ejerciciosDia = new ArrayList<>();
        Map<String, String> idEjercicio = new HashMap<>();
        Map<String, Estado> estados = new HashMap<>();

        for (int d = 0; d < RUTINA.size(); d++) {
            String diaId = id("dia-" + d);
            dias.add(new DiaR(diaId, d + 1, RUTINA.get(d).getKey(), true));
            List<Plan> planes = RUTINA.get(d).getValue();
            for (int i = 0; i < planes.size(); i++) {
                Plan p = planes.get(i);
                String ejId = idEjercicio.computeIfAbsent(p.nombre(), n -> id("ejercicio-" + n));
                ejercicios.add(new EjercicioR(ejId, p.nombre(), p.medida(), p.unilateral()));
                ejerciciosDia.add(new EjercicioDiaR(id("dia-" + d + "-" + i), diaId, ejId, i + 1, 3, p.repsMin(),
                        p.repsMax(), p.unidad().aKg(p.pesoInicial()), p.unidad()));
                // cada ejercicio arranca en un punto distinto del rango, para que no suban de peso todos a la vez
                int arranque = p.medida() == Medida.TIEMPO ? p.repsMin()
                        : p.repsMin() + azar.nextInt(p.repsMax() - p.repsMin());
                estados.put(p.nombre(), new Estado(p.pesoInicial(), arranque));
            }
        }

        List<LocalDate> fechas = fechasDeEntreno(hoy);
        List<SesionR> sesiones = new ArrayList<>();
        List<SerieR> series = new ArrayList<>();
        for (int s = 0; s < fechas.size(); s++) {
            LocalDate fecha = fechas.get(s);
            int d = s % RUTINA.size();
            String sesionId = id("sesion-" + s);
            // entre 6:00 y 7:30 p. m., hora local
            Instant inicio = fecha.atTime(LocalTime.of(18, 0).plusMinutes(azar.nextInt(90))).atZone(zona).toInstant();
            Instant momento = inicio.plusSeconds(240);
            for (Plan p : RUTINA.get(d).getValue()) {
                Estado e = estados.get(p.nombre());
                int[] reps = repsDeLaSesion(e.reps, p, azar);
                for (int n = 1; n <= reps.length; n++) {
                    boolean ultima = n == reps.length;
                    Integer descanso = ultima ? null : 90 + azar.nextInt(4) * 15;
                    double pesoKg = p.unidad().aKg(e.peso);
                    List<DropR> drops = p.conDropset() && ultima && s % 2 == 0
                            ? List.of(new DropR(p.unidad().aKg(e.peso - 10), 8, p.unidad()))
                            : List.of();
                    DropR izquierda = p.unilateral()
                            ? new DropR(pesoKg, Math.max(1, reps[n - 1] - azar.nextInt(2)), p.unidad())
                            : null;
                    series.add(new SerieR(id("serie-" + s + "-" + p.nombre() + "-" + n), sesionId,
                            idEjercicio.get(p.nombre()), n, pesoKg, reps[n - 1], descanso, false, momento,
                            p.unidad(), drops, izquierda, null, null));
                    momento = momento.plusSeconds(60 + (descanso == null ? 150 : descanso));
                }
                avanzar(e, reps, p, azar);
            }
            Instant fin = momento.plusSeconds(120);
            sesiones.add(new SesionR(sesionId, dias.get(d).id(), fecha, inicio, fin, inicio, fin));
        }

        return new RespaldoDto(RespaldoDto.VERSION_ACTUAL, Instant.now(), ejercicios, dias, ejerciciosDia, sesiones,
                series, pesosCorporales(hoy, zona, azar),
                new PerfilR(176.0, Frecuencia.SEMANAL, 7, Frecuencia.QUINCENAL, 7), List.of());
    }

    /** Fechas de entreno desde hace {@link #SEMANAS} semanas hasta ayer, en orden. */
    static List<LocalDate> fechasDeEntreno(LocalDate hoy) {
        List<LocalDate> alReves = new ArrayList<>();
        LocalDate fecha = hoy.minusDays(1);
        LocalDate desde = hoy.minusWeeks(SEMANAS);
        for (int i = 0; !fecha.isBefore(desde); i++) {
            alReves.add(fecha);
            fecha = fecha.minusDays(SEPARACION[i % SEPARACION.length]);
        }
        List<LocalDate> fechas = new ArrayList<>(alReves.reversed());
        // el ciclo debe terminar en Legs para que hoy toque Push (lo más vistoso para empezar)
        while (fechas.size() % RUTINA.size() != 0) {
            fechas.removeFirst();
        }
        return fechas;
    }

    /**
     * Reps de las 3 series: la primera es la meta. La mitad de las veces se repite en las tres; la otra mitad las
     * siguientes caen un poco por el cansancio.
     */
    private static int[] repsDeLaSesion(int primera, Plan p, Azar azar) {
        if (p.medida() == Medida.TIEMPO) {
            return new int[]{primera, primera, Math.max(p.repsMin(), primera - 5 * azar.nextInt(2))};
        }
        if (azar.nextBoolean()) {
            return new int[]{primera, primera, primera};
        }
        int segunda = Math.max(p.repsMin() - 1, primera - azar.nextInt(2));
        int tercera = Math.max(p.repsMin() - 2, segunda - azar.nextInt(2));
        return new int[]{primera, segunda, tercera};
    }

    /** RN-66: con todas las series en el tope, un disco más y vuelta al mínimo; si no, una rep (o 5 s) más. */
    private static void avanzar(Estado e, int[] reps, Plan p, Azar azar) {
        boolean alTope = true;
        for (int r : reps) {
            alTope &= r >= p.repsMax();
        }
        if (p.medida() == Medida.TIEMPO) {
            e.reps = Math.min(p.repsMax(), e.reps + 5);
        } else if (alTope) {
            e.peso += p.paso();
            e.reps = p.repsMin();
        } else if (azar.nextInt(4) > 0) {
            // tres de cada cuatro veces se logra una rep más en la primera serie
            e.reps = Math.min(p.repsMax(), e.reps + 1);
        }
    }

    /** RN-54: peso corporal de cada domingo, subiendo despacio (volumen) con algo de ruido. */
    private static List<PesoCorporalR> pesosCorporales(LocalDate hoy, ZoneId zona, Azar azar) {
        List<PesoCorporalR> pesos = new ArrayList<>();
        LocalDate domingo = hoy.minusWeeks(SEMANAS);
        while (domingo.getDayOfWeek() != DayOfWeek.SUNDAY) {
            domingo = domingo.plusDays(1);
        }
        for (int semana = 0; domingo.isBefore(hoy); semana++, domingo = domingo.plusWeeks(1)) {
            double kg = 71.0 + semana * 0.2 + (azar.nextInt(5) - 2) * 0.1;
            kg = Math.round(kg * 10) / 10.0;
            Instant cuando = domingo.atTime(8, 15).atZone(zona).toInstant();
            pesos.add(new PesoCorporalR(domingo, kg, Unidad.KG, cuando));
        }
        return pesos;
    }

    /**
     * Variación pequeña y repetible (generador congruencial lineal). No es para nada de seguridad: solo hace que
     * las reps y los pesos de ejemplo no se vean todos iguales.
     */
    private static final class Azar {
        private long estado;

        Azar(long semilla) {
            this.estado = semilla;
        }

        /** Entero entre 0 (incluido) y {@code limite} (excluido). */
        int nextInt(int limite) {
            estado = estado * 6364136223846793005L + 1442695040888963407L;
            return (int) Math.floorMod(estado >>> 33, (long) limite);
        }

        boolean nextBoolean() {
            return nextInt(2) == 1;
        }
    }

    /** Ids estables: el mismo ejercicio o serie tiene el mismo id en cada arranque. */
    private static String id(String semilla) {
        return UUID.nameUUIDFromBytes(("demo:" + semilla).getBytes(StandardCharsets.UTF_8)).toString();
    }
}
