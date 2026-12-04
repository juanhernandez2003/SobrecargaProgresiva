package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.RutinaDtos.DiaDto;
import com.juanhernandez.sobrecarga.api.RutinaDtos.EjercicioDiaDto;
import com.juanhernandez.sobrecarga.api.RutinaDtos.EjercicioDiaRequest;
import com.juanhernandez.sobrecarga.api.RutinaDtos.EjercicioDto;
import com.juanhernandez.sobrecarga.api.RutinaDtos.EliminarDiaResponse;
import com.juanhernandez.sobrecarga.api.RutinaDtos.RutinaDto;
import com.juanhernandez.sobrecarga.dominio.ReglasRegistro;
import com.juanhernandez.sobrecarga.dominio.Unidad;
import com.juanhernandez.sobrecarga.modelo.DiaRutina;
import com.juanhernandez.sobrecarga.modelo.Ejercicio;
import com.juanhernandez.sobrecarga.modelo.EjercicioDia;
import com.juanhernandez.sobrecarga.repositorio.DiaRutinaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioDiaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SesionRepositorio;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Configuración de la rutina: días, ejercicios por día y plantilla (RN-01 a RN-06). */
@Service
@Transactional
public class RutinaServicio {

    private final DiaRutinaRepositorio dias;
    private final EjercicioDiaRepositorio ejerciciosDia;
    private final EjercicioRepositorio ejercicios;
    private final SesionRepositorio sesiones;

    public RutinaServicio(DiaRutinaRepositorio dias, EjercicioDiaRepositorio ejerciciosDia,
                          EjercicioRepositorio ejercicios, SesionRepositorio sesiones) {
        this.dias = dias;
        this.ejerciciosDia = ejerciciosDia;
        this.ejercicios = ejercicios;
        this.sesiones = sesiones;
    }

    @Transactional(readOnly = true)
    public RutinaDto obtener() {
        List<DiaRutina> activos = dias.findByActivoTrueOrderByOrdenAsc();
        Map<String, String> nombres = ejercicios.findAll().stream()
                .collect(Collectors.toMap(Ejercicio::getId, Ejercicio::getNombre));
        List<DiaDto> resultado = new ArrayList<>();
        for (int i = 0; i < activos.size(); i++) {
            DiaRutina dia = activos.get(i);
            List<EjercicioDiaDto> lista = ejerciciosDia.findByDiaIdOrderByOrdenAsc(dia.getId()).stream()
                    .map(e -> new EjercicioDiaDto(e.getId(), e.getEjercicioId(),
                            nombres.getOrDefault(e.getEjercicioId(), "?"), e.getOrden(), e.getSeriesObjetivo(),
                            e.getRepsMin(), e.getRepsMax(), e.getPesoBase(), e.getUnidad()))
                    .toList();
            resultado.add(new DiaDto(dia.getId(), i + 1, dia.getNombre(), lista));
        }
        return new RutinaDto(resultado);
    }

    @Transactional(readOnly = true)
    public List<EjercicioDto> catalogo() {
        return ejercicios.findAllByOrderByNombreAsc().stream()
                .map(e -> new EjercicioDto(e.getId(), e.getNombre()))
                .toList();
    }

    public RutinaDto crearDia(String nombre) {
        dias.save(new DiaRutina(UUID.randomUUID().toString(), dias.maxOrden() + 1, nombreDia(nombre)));
        return obtener();
    }

    public RutinaDto renombrarDia(String id, String nombre) {
        buscarDia(id).setNombre(nombreDia(nombre));
        return obtener();
    }

    /** RN-05: sin sesiones se borra; con sesiones se archiva. */
    public EliminarDiaResponse eliminarDia(String id) {
        DiaRutina dia = buscarDia(id);
        boolean archivado = sesiones.existsByDiaRutinaId(id);
        if (archivado) {
            dia.archivar();
        } else {
            ejerciciosDia.deleteByDiaId(id);
            dias.delete(dia);
        }
        // No se renumera: el día archivado conserva su orden para que RN-07 sepa cuál sigue después de él.
        return new EliminarDiaResponse(archivado, obtener());
    }

    public RutinaDto reordenarDias(List<String> ids) {
        List<String> actuales = dias.findByActivoTrueOrderByOrdenAsc().stream().map(DiaRutina::getId).toList();
        if (ids.size() != actuales.size() || !new HashSet<>(ids).equals(new HashSet<>(actuales))) {
            throw new SolicitudInvalidaException("El nuevo orden debe incluir exactamente los días activos");
        }
        renumerarDias(ids);
        return obtener();
    }

    public RutinaDto agregarEjercicio(String diaId, EjercicioDiaRequest req) {
        buscarDia(diaId);
        validarRango(req);
        Ejercicio ejercicio = obtenerOCrearEjercicio(req.nombre());
        if (ejerciciosDia.existsByDiaIdAndEjercicioId(diaId, ejercicio.getId())) {
            throw new ConflictoException("\"" + ejercicio.getNombre() + "\" ya está en este día");
        }
        ejerciciosDia.save(new EjercicioDia(UUID.randomUUID().toString(), diaId, ejercicio.getId(),
                ejerciciosDia.maxOrden(diaId) + 1, req.seriesObjetivo(), req.repsMin(), req.repsMax(),
                req.pesoBase(), req.unidad()));
        return obtener();
    }

    /** RN-02 y RN-04: actualiza la configuración; un nombre distinto renombra el ejercicio en todas partes. */
    public RutinaDto actualizarEjercicio(String ejercicioDiaId, EjercicioDiaRequest req) {
        EjercicioDia config = buscarEjercicioDia(ejercicioDiaId);
        validarRango(req);
        config.configurar(req.seriesObjetivo(), req.repsMin(), req.repsMax(), req.pesoBase(), req.unidad());

        Ejercicio ejercicio = ejercicios.findById(config.getEjercicioId())
                .orElseThrow(() -> new NoEncontradoException("Ejercicio no encontrado"));
        String limpio = ReglasRegistro.limpiarNombre(req.nombre());
        String clave = ReglasRegistro.normalizarNombre(req.nombre());
        if (!ejercicio.getNombre().equals(limpio)) {
            ejercicios.findByNombreNormalizado(clave)
                    .filter(otro -> !otro.getId().equals(ejercicio.getId()))
                    .ifPresent(otro -> {
                        throw new ConflictoException("Ya existe un ejercicio llamado \"" + otro.getNombre() + "\"");
                    });
            ejercicio.renombrar(limpio, clave);
        }
        return obtener();
    }

    /** RN-04: quitar de un día no borra el historial del ejercicio. */
    public RutinaDto quitarEjercicio(String ejercicioDiaId) {
        EjercicioDia config = buscarEjercicioDia(ejercicioDiaId);
        String diaId = config.getDiaId();
        ejerciciosDia.delete(config);
        ejerciciosDia.flush();
        renumerarEjercicios(diaId, ejerciciosDia.findByDiaIdOrderByOrdenAsc(diaId).stream()
                .map(EjercicioDia::getId).toList());
        return obtener();
    }

    public RutinaDto reordenarEjercicios(String diaId, List<String> ids) {
        buscarDia(diaId);
        List<String> actuales = ejerciciosDia.findByDiaIdOrderByOrdenAsc(diaId).stream()
                .map(EjercicioDia::getId).toList();
        if (ids.size() != actuales.size() || !new HashSet<>(ids).equals(new HashSet<>(actuales))) {
            throw new SolicitudInvalidaException("El nuevo orden debe incluir exactamente los ejercicios del día");
        }
        renumerarEjercicios(diaId, ids);
        return obtener();
    }

    /** RN-06: plantilla Push/Pull/Legs de 6 días en libras (lo usual en el gym), solo si la rutina está vacía. */
    public RutinaDto crearPlantillaPpl() {
        if (!dias.findByActivoTrueOrderByOrdenAsc().isEmpty()) {
            throw new ConflictoException("La plantilla solo se puede crear con la rutina vacía");
        }
        List<String> push = List.of("Press de banca", "Press inclinado con mancuernas", "Press militar",
                "Elevaciones laterales", "Extensión de tríceps en polea");
        List<String> pull = List.of("Jalón al pecho", "Remo con barra", "Remo en polea baja", "Face pull",
                "Curl de bíceps con barra");
        List<String> legs = List.of("Sentadilla", "Peso muerto rumano", "Prensa", "Curl femoral",
                "Elevación de talones");
        List<Map.Entry<String, List<String>>> plantilla = List.of(
                Map.entry("Push", push), Map.entry("Pull", pull), Map.entry("Legs", legs),
                Map.entry("Push", push), Map.entry("Pull", pull), Map.entry("Legs", legs));

        int orden = dias.maxOrden();
        for (Map.Entry<String, List<String>> entrada : plantilla) {
            DiaRutina dia = dias.save(new DiaRutina(UUID.randomUUID().toString(), ++orden, entrada.getKey()));
            int posicion = 0;
            for (String nombre : entrada.getValue()) {
                Ejercicio ejercicio = obtenerOCrearEjercicio(nombre);
                ejerciciosDia.save(new EjercicioDia(UUID.randomUUID().toString(), dia.getId(), ejercicio.getId(),
                        ++posicion, 3, 8, 12, 0, Unidad.LB));
            }
        }
        return obtener();
    }

    // ---------------------------------------------------------------------------------------------

    private Ejercicio obtenerOCrearEjercicio(String nombre) {
        String limpio = ReglasRegistro.limpiarNombre(nombre);
        if (limpio.isEmpty()) {
            throw new SolicitudInvalidaException("El ejercicio necesita un nombre");
        }
        String clave = ReglasRegistro.normalizarNombre(nombre);
        return ejercicios.findByNombreNormalizado(clave)
                .orElseGet(() -> ejercicios.saveAndFlush(new Ejercicio(UUID.randomUUID().toString(), limpio, clave)));
    }

    private static void validarRango(EjercicioDiaRequest req) {
        if (req.repsMin() > req.repsMax()) {
            throw new SolicitudInvalidaException("Las reps mínimas no pueden superar a las máximas");
        }
    }

    private static String nombreDia(String nombre) {
        String limpio = ReglasRegistro.limpiarNombre(nombre);
        if (limpio.isEmpty()) {
            throw new SolicitudInvalidaException("El día necesita un nombre");
        }
        return limpio;
    }

    private DiaRutina buscarDia(String id) {
        return dias.findById(id).filter(DiaRutina::isActivo)
                .orElseThrow(() -> new NoEncontradoException("Día de rutina no encontrado"));
    }

    private EjercicioDia buscarEjercicioDia(String id) {
        return ejerciciosDia.findById(id)
                .orElseThrow(() -> new NoEncontradoException("Ejercicio del día no encontrado"));
    }

    /** Deja los días activos con orden 1..N en el orden dado. */
    private void renumerarDias(List<String> idsEnOrden) {
        Map<String, DiaRutina> porId = dias.findAllById(idsEnOrden).stream()
                .collect(Collectors.toMap(DiaRutina::getId, Function.identity()));
        int base = 0;
        for (String id : idsEnOrden) {
            porId.get(id).setOrden(++base);
        }
    }

    private void renumerarEjercicios(String diaId, List<String> idsEnOrden) {
        Map<String, EjercicioDia> porId = ejerciciosDia.findByDiaIdOrderByOrdenAsc(diaId).stream()
                .collect(Collectors.toMap(EjercicioDia::getId, Function.identity()));
        int orden = 0;
        for (String id : idsEnOrden) {
            porId.get(id).setOrden(++orden);
        }
    }
}
