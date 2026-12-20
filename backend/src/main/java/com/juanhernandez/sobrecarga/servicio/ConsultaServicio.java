package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.SesionDtos.AnteriorDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.DiaCalendarioDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.DiaCicloDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.InicioDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.PlanDiaDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.PlanEjercicioDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.ResumenEjercicioDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.ResumenSesionDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.SerieDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.SesionActivaDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.SustitucionDto;
import com.juanhernandez.sobrecarga.api.WidgetDtos.EntrenoWidgetDto;
import com.juanhernandez.sobrecarga.api.WidgetDtos.WidgetDto;
import com.juanhernandez.sobrecarga.dominio.CicloRutina;
import com.juanhernandez.sobrecarga.dominio.CicloRutina.DiaOrden;
import com.juanhernandez.sobrecarga.dominio.EvaluadorSobrecarga;
import com.juanhernandez.sobrecarga.dominio.Medida;
import com.juanhernandez.sobrecarga.dominio.ResultadoSobrecarga;
import com.juanhernandez.sobrecarga.dominio.SerieDato;
import com.juanhernandez.sobrecarga.modelo.DiaRutina;
import com.juanhernandez.sobrecarga.modelo.Ejercicio;
import com.juanhernandez.sobrecarga.modelo.EjercicioDia;
import com.juanhernandez.sobrecarga.modelo.Serie;
import com.juanhernandez.sobrecarga.modelo.Sesion;
import com.juanhernandez.sobrecarga.repositorio.DiaRutinaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioDiaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SerieRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SesionRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SustitucionRepositorio;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Lecturas que arman las pantallas: inicio, calendario, planes y resumen. */
@Service
@Transactional(readOnly = true)
public class ConsultaServicio {

    /** Límite superior para "la sesión anterior a ahora". */
    private static final Instant SIN_LIMITE = Instant.parse("9999-12-31T00:00:00Z");

    private final DiaRutinaRepositorio dias;
    private final EjercicioDiaRepositorio ejerciciosDia;
    private final EjercicioRepositorio ejercicios;
    private final SesionRepositorio sesiones;
    private final SerieRepositorio series;
    private final SustitucionRepositorio sustituciones;

    /** RN-67: hasta cuántas sesiones seguidas sin sobrecarga se cuentan. */
    static final int MAX_SIN_SOBRECARGA = 5;

    public ConsultaServicio(DiaRutinaRepositorio dias, EjercicioDiaRepositorio ejerciciosDia,
                            EjercicioRepositorio ejercicios, SesionRepositorio sesiones, SerieRepositorio series,
                            SustitucionRepositorio sustituciones) {
        this.sustituciones = sustituciones;
        this.dias = dias;
        this.ejerciciosDia = ejerciciosDia;
        this.ejercicios = ejercicios;
        this.sesiones = sesiones;
        this.series = series;
    }

    /** RN-07, RN-09 y RN-10. */
    public InicioDto inicio() {
        List<DiaRutina> activos = dias.findByActivoTrueOrderByOrdenAsc();
        List<DiaCicloDto> ciclo = new ArrayList<>();
        for (int i = 0; i < activos.size(); i++) {
            ciclo.add(new DiaCicloDto(activos.get(i).getId(), i + 1, activos.get(i).getNombre()));
        }

        String sugerido = diaSugerido(activos);

        SesionActivaDto activa = sesiones.findByFinalizadaEnIsNullOrderByIniciadaEnDesc().stream()
                .findFirst()
                .map(s -> new SesionActivaDto(s.getId(), s.getDiaRutinaId(), s.getFecha(), s.getIniciadaEn(),
                        series.findBySesionIdOrderByNumeroAsc(s.getId()).stream().map(SerieDto::de).toList(),
                        sustitucionesDe(s.getId())))
                .orElse(null);

        LocalDate primera = sesiones.findFirstByFinalizadaEnIsNotNullOrderByFechaAsc().map(Sesion::getFecha)
                .orElse(null);

        return new InicioDto(ciclo, sugerido, activa, primera);
    }

    /** RN-10: sesiones terminadas entre dos fechas, inclusive. */
    public List<DiaCalendarioDto> calendario(LocalDate desde, LocalDate hasta) {
        Map<String, String> nombres = dias.findAll().stream()
                .collect(Collectors.toMap(DiaRutina::getId, DiaRutina::getNombre));
        return sesiones.findByFinalizadaEnIsNotNullAndFechaBetweenOrderByFechaAscIniciadaEnAsc(desde, hasta).stream()
                .map(s -> new DiaCalendarioDto(s.getFecha(), s.getId(), s.getDiaRutinaId(),
                        nombres.getOrDefault(s.getDiaRutinaId(), "?")))
                .toList();
    }

    /** RN-65: solo nombres y fechas, sin ids ni datos de las series. Es lo único público de la API. */
    public WidgetDto widget(LocalDate desde, LocalDate hasta) {
        List<DiaRutina> activos = dias.findByActivoTrueOrderByOrdenAsc();
        Map<String, Integer> posiciones = new HashMap<>();
        for (int i = 0; i < activos.size(); i++) {
            posiciones.put(activos.get(i).getId(), i + 1);
        }
        List<EntrenoWidgetDto> entrenos = calendario(desde, hasta).stream()
                .map(c -> new EntrenoWidgetDto(c.fecha(), c.diaNombre(), posiciones.get(c.diaRutinaId())))
                .toList();
        return new WidgetDto(activos.stream().map(DiaRutina::getNombre).toList(),
                posiciones.get(diaSugerido(activos)), entrenos);
    }

    /** RN-12 a RN-14: para cada día activo, sus ejercicios con la sesión anterior de cada uno. */
    public List<PlanDiaDto> planes() {
        Map<String, Ejercicio> catalogo = catalogo();
        return dias.findByActivoTrueOrderByOrdenAsc().stream()
                .map(dia -> new PlanDiaDto(dia.getId(), ejerciciosDia.findByDiaIdOrderByOrdenAsc(dia.getId()).stream()
                        .map(e -> plan(e, catalogo))
                        .toList()))
                .toList();
    }

    /**
     * RN-68: el plan de un ejercicio sustituto: la configuración del original en el día (series, rango, peso
     * base) con el nombre y formato del sustituto, y su sesión anterior en ese día o, si nunca se hizo ahí, en
     * cualquier otro.
     */
    public PlanEjercicioDto planSustituto(String diaId, String originalId, String ejercicioId) {
        EjercicioDia config = ejerciciosDia.findByDiaIdAndEjercicioId(diaId, originalId)
                .orElseThrow(() -> new NoEncontradoException("El ejercicio original no está en ese día"));
        Ejercicio original = ejercicios.findById(originalId)
                .orElseThrow(() -> new NoEncontradoException("Ejercicio no encontrado"));
        Ejercicio ej = ejercicios.findById(ejercicioId)
                .orElseThrow(() -> new NoEncontradoException("Ejercicio no encontrado"));
        Map<String, String> nombresDia = nombresDia();
        AnteriorDto anterior = anterior(diaId, ejercicioId, SIN_LIMITE);
        String anteriorDia = null;
        if (anterior == null) {
            Sesion otra = sesiones.anterioresConEjercicioEnCualquierDia(ejercicioId, SIN_LIMITE, PageRequest.of(0, 1))
                    .stream().findFirst().orElse(null);
            if (otra != null) {
                anterior = anteriorDe(otra, ejercicioId);
                anteriorDia = nombresDia.getOrDefault(otra.getDiaRutinaId(), "?");
            }
        }
        return new PlanEjercicioDto(ejercicioId, ej.getNombre(), config.getOrden(), config.getSeriesObjetivo(),
                config.getRepsMin(), config.getRepsMax(), config.getPesoBase(), config.getUnidad(), ej.getMedida(),
                ej.isUnilateral(), anterior, 0, anteriorDia, originalId, original.getNombre());
    }

    /** RN-11 y RN-32: el resumen de una sesión con la comparación de cada ejercicio. */
    public ResumenSesionDto resumen(String sesionId) {
        Sesion sesion = sesiones.findById(sesionId)
                .orElseThrow(() -> new NoEncontradoException("Sesión no encontrada"));
        Map<String, Ejercicio> catalogo = catalogo();
        String diaNombre = dias.findById(sesion.getDiaRutinaId()).map(DiaRutina::getNombre).orElse("?");

        // Agrupa las series de hoy por ejercicio, en el orden configurado del día (los demás al final).
        Map<String, Integer> ordenEnDia = new HashMap<>();
        ejerciciosDia.findByDiaIdOrderByOrdenAsc(sesion.getDiaRutinaId())
                .forEach(e -> ordenEnDia.put(e.getEjercicioId(), e.getOrden()));
        // RN-68: un sustituto va en el lugar del original y dice a quién reemplazó
        Map<String, String> originalDe = new HashMap<>();
        sustituciones.findBySesionId(sesionId).forEach(x -> {
            originalDe.put(x.getEjercicioId(), x.getEjercicioOriginalId());
            Integer orden = ordenEnDia.get(x.getEjercicioOriginalId());
            if (orden != null) {
                ordenEnDia.putIfAbsent(x.getEjercicioId(), orden);
            }
        });
        Map<String, List<Serie>> porEjercicio = series.findBySesionIdOrderByNumeroAsc(sesionId).stream()
                .collect(Collectors.groupingBy(Serie::getEjercicioId, LinkedHashMap::new, Collectors.toList()));

        List<ResumenEjercicioDto> lista = porEjercicio.entrySet().stream()
                .sorted(Comparator.comparing((Map.Entry<String, List<Serie>> en) ->
                        ordenEnDia.getOrDefault(en.getKey(), Integer.MAX_VALUE)))
                .map(en -> {
                    AnteriorDto anterior = anterior(sesion.getDiaRutinaId(), en.getKey(), sesion.getIniciadaEn());
                    String originalId = originalDe.get(en.getKey());
                    if (anterior == null && originalId != null) {
                        anterior = sesiones.anterioresConEjercicioEnCualquierDia(en.getKey(), sesion.getIniciadaEn(),
                                        PageRequest.of(0, 1)).stream().findFirst()
                                .map(x -> anteriorDe(x, en.getKey())).orElse(null);
                    }
                    Ejercicio original = originalId == null ? null : catalogo.get(originalId);
                    List<SerieDto> hoy = en.getValue().stream().map(SerieDto::de).toList();
                    Ejercicio ej = catalogo.get(en.getKey());
                    return new ResumenEjercicioDto(en.getKey(), ej == null ? "?" : ej.getNombre(),
                            ej == null ? Medida.REPS : ej.getMedida(), ej != null && ej.isUnilateral(), hoy,
                            anterior,
                            EvaluadorSobrecarga.evaluar(datos(anterior == null ? List.of() : anterior.series()),
                                    datos(hoy)),
                            original == null ? null : original.getNombre());
                })
                .toList();

        return new ResumenSesionDto(sesion.getId(), sesion.getDiaRutinaId(), diaNombre, sesion.getFecha(),
                sesion.getIniciadaEn(), sesion.getFinalizadaEn(), sesion.getEntrenoInicio(), sesion.getEntrenoFin(),
                lista);
    }

    // ---------------------------------------------------------------------------------------------

    /** RN-07: id del día que sigue al de la última sesión terminada, o null si la rutina no tiene días. */
    private String diaSugerido(List<DiaRutina> activos) {
        Integer ordenUltimo = sesiones.findFirstByFinalizadaEnIsNotNullOrderByIniciadaEnDesc()
                .flatMap(s -> dias.findById(s.getDiaRutinaId()))
                .map(DiaRutina::getOrden)
                .orElse(null);
        return CicloRutina.diaSugerido(
                activos.stream().map(d -> new DiaOrden(d.getId(), d.getOrden())).toList(), ordenUltimo)
                .orElse(null);
    }

    private PlanEjercicioDto plan(EjercicioDia e, Map<String, Ejercicio> catalogo) {
        Ejercicio ej = catalogo.get(e.getEjercicioId());
        List<Sesion> previas = sesiones.anterioresConEjercicio(e.getDiaId(), e.getEjercicioId(), SIN_LIMITE,
                PageRequest.of(0, MAX_SIN_SOBRECARGA + 1));
        List<AnteriorDto> historial = new ArrayList<>();
        int sinSobrecarga = 0;
        // RN-67: sesiones seguidas sin sobrecarga, de la más reciente hacia atrás (se detiene en la primera con
        // sobrecarga o en la primera vez). Las series se cargan solo hasta donde hace falta.
        for (int i = 0; i < previas.size(); i++) {
            historial.add(anteriorDe(previas.get(i), e.getEjercicioId()));
            if (i == 0) {
                continue;
            }
            boolean lograda = EvaluadorSobrecarga.evaluar(datos(historial.get(i).series()),
                    datos(historial.get(i - 1).series())).resultado() != ResultadoSobrecarga.NO_LOGRADA;
            if (lograda) {
                break;
            }
            sinSobrecarga++;
        }
        return new PlanEjercicioDto(e.getEjercicioId(), ej == null ? "?" : ej.getNombre(), e.getOrden(),
                e.getSeriesObjetivo(), e.getRepsMin(), e.getRepsMax(), e.getPesoBase(), e.getUnidad(),
                ej == null ? Medida.REPS : ej.getMedida(), ej != null && ej.isUnilateral(),
                historial.isEmpty() ? null : historial.get(0), sinSobrecarga, null, null, null);
    }

    private AnteriorDto anteriorDe(Sesion s, String ejercicioId) {
        return new AnteriorDto(s.getId(), s.getFecha(),
                series.findBySesionIdAndEjercicioIdOrderByNumeroAsc(s.getId(), ejercicioId).stream()
                        .map(SerieDto::de).toList());
    }

    private List<SustitucionDto> sustitucionesDe(String sesionId) {
        Map<String, Ejercicio> catalogo = catalogo();
        return sustituciones.findBySesionId(sesionId).stream()
                .map(x -> {
                    Ejercicio ej = catalogo.get(x.getEjercicioId());
                    return new SustitucionDto(x.getEjercicioOriginalId(), x.getEjercicioId(),
                            ej == null ? "?" : ej.getNombre(), ej == null ? Medida.REPS : ej.getMedida(),
                            ej != null && ej.isUnilateral());
                })
                .toList();
    }

    private Map<String, String> nombresDia() {
        return dias.findAll().stream().collect(Collectors.toMap(DiaRutina::getId, DiaRutina::getNombre));
    }

    /** RN-12: última sesión terminada del mismo día de rutina, antes de {@code antes}, que incluya el ejercicio. */
    private AnteriorDto anterior(String diaId, String ejercicioId, Instant antes) {
        return sesiones.anterioresConEjercicio(diaId, ejercicioId, antes, PageRequest.of(0, 1)).stream()
                .findFirst()
                .map(s -> anteriorDe(s, ejercicioId))
                .orElse(null);
    }

    private Map<String, Ejercicio> catalogo() {
        return ejercicios.findAll().stream().collect(Collectors.toMap(Ejercicio::getId, x -> x));
    }

    private static List<SerieDato> datos(List<SerieDto> lista) {
        return lista.stream().map(s -> new SerieDato(s.peso(), s.reps(), s.drops() == null ? List.of()
                : s.drops().stream().map(d -> new SerieDato(d.peso(), d.reps())).toList(),
                s.izquierda() == null ? null : new SerieDato(s.izquierda().peso(), s.izquierda().reps())))
                .toList();
    }
}
