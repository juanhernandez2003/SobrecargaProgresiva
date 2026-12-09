package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.SesionDtos.CrearSesionRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.DropDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.FinalizarSesionRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.LadoDto;
import com.juanhernandez.sobrecarga.api.SesionDtos.FinalizarSesionResponse;
import com.juanhernandez.sobrecarga.api.SesionDtos.GuardarSerieRequest;
import com.juanhernandez.sobrecarga.api.SesionDtos.SerieDto;
import com.juanhernandez.sobrecarga.dominio.Medida;
import com.juanhernandez.sobrecarga.dominio.ReglasRegistro;
import com.juanhernandez.sobrecarga.modelo.DropSerie;
import com.juanhernandez.sobrecarga.modelo.Ejercicio;
import com.juanhernandez.sobrecarga.modelo.LadoSerie;
import com.juanhernandez.sobrecarga.modelo.Serie;
import com.juanhernandez.sobrecarga.modelo.Sesion;
import com.juanhernandez.sobrecarga.repositorio.DiaRutinaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SerieRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SesionRepositorio;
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

    public SesionServicio(SesionRepositorio sesiones, SerieRepositorio series, DiaRutinaRepositorio dias,
                          EjercicioRepositorio ejercicios) {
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
        return SerieDto.de(series.save(serie));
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
