package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.SesionDtos.CrearSesionRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.DropDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.FinalizarSesionRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.LadoDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.FinalizarSesionResponse;
import com.juanhernandez.sobrecarga.api.SesionDtos.GuardarSerieRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.SerieDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.SustituirRequest;
import com.juanhernandez.sobrecarga.dominio.Desglose;
import com.juanhernandez.sobrecarga.dominio.Medida;
import com.juanhernandez.sobrecarga.dominio.ReglasRegistro;
import com.juanhernandez.sobrecarga.modelo.DropSerie;
import com.juanhernandez.sobrecarga.modelo.Ejercicio;
import com.juanhernandez.sobrecarga.modelo.LadoSerie;
import com.juanhernandez.sobrecarga.modelo.Serie;
import com.juanhernandez.sobrecarga.modelo.Sesion;
import com.juanhernandez.sobrecarga.modelo.Sustitucion;
import com.juanhernandez.sobrecarga.repositorio.DiaRutinaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioDiaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SerieRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SesionRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SustitucionRepositorio;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Escritura de sesiones y series. Todas las operaciones son idempotentes porque el teléfono las
 * reintenta cuando falla la red (RN-36): repetir una petición no duplica ni rompe nada.
 */
@Service
@Transactional
public class SesionServicio {

    private final SesionRepositorio sesiones;
    private final SerieRepositorio series;
    private final DiaRutinaRepositorio dias;
    private final EjercicioRepositorio ejercicios;
    private final EjercicioDiaRepositorio ejerciciosDia;
    private final SustitucionRepositorio sustituciones;

    public SesionServicio(SesionRepositorio sesiones, SerieRepositorio series, DiaRutinaRepositorio dias,
                          EjercicioRepositorio ejercicios, EjercicioDiaRepositorio ejerciciosDia,
                          SustitucionRepositorio sustituciones) {
        this.ejerciciosDia = ejerciciosDia;
        this.sustituciones = sustituciones;
        this.sesiones = sesiones;
        this.series = series;
        this.dias = dias;
        this.ejercicios = ejercicios;
    }

    /** Crea la sesión con el id que generó el teléfono. Si ya existe, no hace nada. */
    public void crear(String id, CrearSesionRequest req) {
        if (sesiones.existsById(id)) {
            return;
        }
        if (!dias.existsById(req.diaRutinaId())) {
            throw new NoEncontradoException("Día de rutina no encontrado");
        }
        cerrarSesionesEnCurso();
        sesiones.save(new Sesion(id, req.diaRutinaId(), req.fecha(), req.iniciadaEn()));
    }

    /** Crea o reemplaza la serie con el id que generó el teléfono (RN-18, RN-22, RN-24). */
    public SerieDto guardarSerie(String id, GuardarSerieRequest req) {
        if (!sesiones.existsById(req.sesionId())) {
            throw new NoEncontradoException("Sesión no encontrada");
        }
        Ejercicio ejercicio = ejercicios.findById(req.ejercicioId())
                .orElseThrow(() -> new NoEncontradoException("Ejercicio no encontrado"));
        // RN-18 / RN-45: hasta 200 reps, o hasta 10 h (36000 s) si el ejercicio es por tiempo
        Medida medida = ejercicio.getMedida();
        if (req.reps() > medida.maxRegistro()) {
            throw new SolicitudInvalidaException("Máximo " + medida.maxRegistro()
                    + (medida == Medida.TIEMPO ? " segundos" : " reps") + " por serie");
        }
        List<DropSerie> drops = validarDrops(req, medida);
        LadoSerie izquierda = validarIzquierda(req, medida);
        Serie serie = series.findById(id)
                .orElseGet(() -> new Serie(id, req.sesionId(), req.ejercicioId(), Instant.now()));
        if (!serie.getSesionId().equals(req.sesionId()) || !serie.getEjercicioId().equals(req.ejercicioId())) {
            throw new ConflictoException("La serie ya existe en otra sesión o ejercicio");
        }
        serie.actualizar(req.numero(), req.peso(), req.reps(),
                ReglasRegistro.normalizarDescanso(req.descansoSeg()), req.adicional(), req.unidad(), drops,
                izquierda);
        // RN-64: como el descanso entre series, más de 30 min se toma como olvido y se guarda sin dato
        serie.cambiarTransicion(ReglasRegistro.normalizarDescanso(req.transicionSeg()));
        serie.cambiarDesglose(validarDesglose(req));
        return SerieDto.de(series.save(serie));
    }

    /** RN-69: el peso puede sumar partes en distintas unidades; no se combina con series unilaterales. */
    private static String validarDesglose(GuardarSerieRequest req) {
        if (req.desglose() == null || req.desglose().isBlank()) {
            return null;
        }
        if (req.izquierda() != null) {
            throw new SolicitudInvalidaException("Los pesos sumados no se combinan con series unilaterales");
        }
        try {
            return Desglose.validar(req.desglose(), req.peso());
        } catch (IllegalArgumentException e) {
            throw new SolicitudInvalidaException(e.getMessage());
        }
    }

    /**
     * RN-68: en esta sesión, {@code originalId} se hace con otro ejercicio. Idempotente: repetirla no cambia
     * nada. Si el sustituto no existe en el catálogo, se crea con el id que generó el teléfono.
     */
    public void sustituir(String sesionId, String originalId, SustituirRequest req) {
        Sesion sesion = sesiones.findById(sesionId)
                .orElseThrow(() -> new NoEncontradoException("Sesión no encontrada"));
        if (!ejercicios.existsById(originalId)) {
            throw new NoEncontradoException("Ejercicio no encontrado");
        }
        if (originalId.equals(req.ejercicioId())) {
            throw new SolicitudInvalidaException("El sustituto debe ser otro ejercicio");
        }
        Ejercicio sustituto = ejercicios.findById(req.ejercicioId()).orElseGet(() -> crearSustituto(req));
        if (ejerciciosDia.findByDiaIdAndEjercicioId(sesion.getDiaRutinaId(), sustituto.getId()).isPresent()) {
            throw new SolicitudInvalidaException("Ese ejercicio ya está en el día; hazlo desde la lista");
        }
        Sustitucion actual = sustituciones.findById(Sustitucion.clave(sesionId, originalId)).orElse(null);
        if (actual == null) {
            sustituciones.save(new Sustitucion(sesionId, originalId, sustituto.getId()));
        } else if (!actual.getEjercicioId().equals(sustituto.getId())) {
            if (!series.findBySesionIdAndEjercicioIdOrderByNumeroAsc(sesionId, actual.getEjercicioId()).isEmpty()) {
                throw new ConflictoException("El sustituto ya tiene series; bórralas antes de cambiarlo");
            }
            actual.cambiarEjercicio(sustituto.getId());
        }
    }

    /** RN-68: vuelve al ejercicio original, solo si el sustituto no tiene series en la sesión. */
    public void quitarSustitucion(String sesionId, String originalId) {
        sustituciones.findById(Sustitucion.clave(sesionId, originalId)).ifPresent(x -> {
            if (!series.findBySesionIdAndEjercicioIdOrderByNumeroAsc(sesionId, x.getEjercicioId()).isEmpty()) {
                throw new ConflictoException("El sustituto ya tiene series; bórralas antes de volver al original");
            }
            sustituciones.delete(x);
        });
    }

    private Ejercicio crearSustituto(SustituirRequest req) {
        String limpio = ReglasRegistro.limpiarNombre(req.nombre());
        if (limpio.isEmpty()) {
            throw new NoEncontradoException("Ejercicio no encontrado");
        }
        String clave = ReglasRegistro.normalizarNombre(limpio);
        if (ejercicios.findByNombreNormalizado(clave).isPresent()) {
            throw new ConflictoException("Ya existe un ejercicio con ese nombre");
        }
        Ejercicio nuevo = new Ejercicio(req.ejercicioId(), limpio, clave, req.medida());
        nuevo.cambiarUnilateral(Boolean.TRUE.equals(req.unilateral()));
        return ejercicios.saveAndFlush(nuevo);
    }

    /** RN-50: el lado izquierdo de una serie unilateral, con los mismos límites que la serie; no lleva dropset. */
    private static LadoSerie validarIzquierda(GuardarSerieRequest req, Medida medida) {
        LadoDto lado = req.izquierda();
        if (lado == null) {
            return null;
        }
        if (req.drops() != null && !req.drops().isEmpty()) {
            throw new SolicitudInvalidaException("Los dropsets no se combinan con series unilaterales");
        }
        if (lado.reps() > medida.maxRegistro()) {
            throw new SolicitudInvalidaException("Máximo " + medida.maxRegistro()
                    + (medida == Medida.TIEMPO ? " segundos" : " reps") + " por serie");
        }
        return new LadoSerie(lado.peso(), lado.reps(), lado.unidad());
    }

    /** RN-47: el dropset es solo para ejercicios por repeticiones y cada bajada lleva menos peso que la anterior. */
    private static List<DropSerie> validarDrops(GuardarSerieRequest req, Medida medida) {
        List<DropDto> pedidos = req.drops() == null ? List.of() : req.drops();
        if (pedidos.isEmpty()) {
            return List.of();
        }
        if (medida == Medida.TIEMPO) {
            throw new SolicitudInvalidaException("Los dropsets son solo para ejercicios por repeticiones");
        }
        double previo = req.peso();
        for (DropDto d : pedidos) {
            if (d.peso() >= previo - 1e-6) {
                throw new SolicitudInvalidaException("Cada dropset debe llevar menos peso que el anterior");
            }
            previo = d.peso();
        }
        return pedidos.stream().map(d -> new DropSerie(d.peso(), d.reps(), d.unidad())).toList();
    }

    /** RN-20: borra la serie y renumera las siguientes del mismo ejercicio. Borrar algo que no existe no falla. */
    public void borrarSerie(String id) {
        series.findById(id).ifPresent(serie -> {
            series.delete(serie);
            series.flush();
            series.findBySesionIdAndEjercicioIdOrderByNumeroAsc(serie.getSesionId(), serie.getEjercicioId())
                    .stream()
                    .filter(s -> s.getNumero() > serie.getNumero())
                    .forEach(s -> s.setNumero(s.getNumero() - 1));
        });
    }

    /** RN-34: una sesión sin series se descarta en lugar de terminarse. */
    public FinalizarSesionResponse finalizar(String id, FinalizarSesionRequest req) {
        Instant finalizadaEn = req == null ? null : req.finalizadaEn();
        Sesion sesion = sesiones.findById(id).orElseThrow(() -> new NoEncontradoException("Sesión no encontrada"));
        if (series.countBySesionId(id) == 0) {
            sustituciones.deleteBySesionId(id);
            sesiones.delete(sesion);
            return new FinalizarSesionResponse(true);
        }
        if (sesion.enCurso()) {
            sesion.finalizar(finalizadaEn != null ? finalizadaEn : Instant.now());
        }
        // RN-53: el tiempo de entreno llega con el cierre; si se reenvía, se actualiza.
        if (req != null && req.entrenoInicio() != null) {
            sesion.registrarEntreno(req.entrenoInicio(), req.entrenoFin());
        }
        return new FinalizarSesionResponse(false);
    }

    public void descartar(String id) {
        sesiones.findById(id).ifPresent(sesion -> {
            series.deleteBySesionId(id);
            sustituciones.deleteBySesionId(id);
            sesiones.delete(sesion);
        });
    }

    /**
     * RN-38: solo puede haber una sesión en curso. Las que queden abiertas se cierran: si tienen series se
     * terminan a la hora de su última serie; si están vacías se borran.
     */
    private void cerrarSesionesEnCurso() {
        for (Sesion abierta : sesiones.findByFinalizadaEnIsNullOrderByIniciadaEnDesc()) {
            List<Serie> suyas = series.findBySesionIdOrderByNumeroAsc(abierta.getId());
            if (suyas.isEmpty()) {
                sustituciones.deleteBySesionId(abierta.getId());
                sesiones.delete(abierta);
            } else {
                Instant ultima = suyas.stream().map(Serie::getRegistradaEn).max(Comparator.naturalOrder())
                        .orElse(Instant.now());
                abierta.finalizar(ultima);
            }
        }
        sesiones.flush();
    }
}
