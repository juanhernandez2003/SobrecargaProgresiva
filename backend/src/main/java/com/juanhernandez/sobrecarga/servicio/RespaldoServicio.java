package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.RespaldoDto;
import com.juanhernandez.sobrecarga.api.RespaldoDto.DiaR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.DropR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.EjercicioDiaR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.EjercicioR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SerieR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SesionR;
import com.juanhernandez.sobrecarga.dominio.ReglasRegistro;
import com.juanhernandez.sobrecarga.modelo.DiaRutina;
import com.juanhernandez.sobrecarga.modelo.DropSerie;
import com.juanhernandez.sobrecarga.modelo.Ejercicio;
import com.juanhernandez.sobrecarga.modelo.EjercicioDia;
import com.juanhernandez.sobrecarga.modelo.Serie;
import com.juanhernandez.sobrecarga.modelo.Sesion;
import com.juanhernandez.sobrecarga.repositorio.DiaRutinaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioDiaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SerieRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SesionRepositorio;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RN-38: exportar e importar todo como JSON. */
@Service
@Transactional
public class RespaldoServicio {

    private final EjercicioRepositorio ejercicios;
    private final DiaRutinaRepositorio dias;
    private final EjercicioDiaRepositorio ejerciciosDia;
    private final SesionRepositorio sesiones;
    private final SerieRepositorio series;

    public RespaldoServicio(EjercicioRepositorio ejercicios, DiaRutinaRepositorio dias,
                            EjercicioDiaRepositorio ejerciciosDia, SesionRepositorio sesiones,
                            SerieRepositorio series) {
        this.ejercicios = ejercicios;
        this.dias = dias;
        this.ejerciciosDia = ejerciciosDia;
        this.sesiones = sesiones;
        this.series = series;
    }

    @Transactional(readOnly = true)
    public RespaldoDto exportar() {
        return new RespaldoDto(
                RespaldoDto.VERSION_ACTUAL,
                Instant.now(),
                ejercicios.findAll().stream().map(e -> new EjercicioR(e.getId(), e.getNombre(), e.getMedida())).toList(),
                dias.findAll().stream().map(d -> new DiaR(d.getId(), d.getOrden(), d.getNombre(), d.isActivo()))
                        .toList(),
                ejerciciosDia.findAll().stream().map(e -> new EjercicioDiaR(e.getId(), e.getDiaId(),
                        e.getEjercicioId(), e.getOrden(), e.getSeriesObjetivo(), e.getRepsMin(), e.getRepsMax(),
                        e.getPesoBase(), e.getUnidad())).toList(),
                sesiones.findAll().stream().map(s -> new SesionR(s.getId(), s.getDiaRutinaId(), s.getFecha(),
                        s.getIniciadaEn(), s.getFinalizadaEn())).toList(),
                series.findAll().stream().map(s -> new SerieR(s.getId(), s.getSesionId(), s.getEjercicioId(),
                        s.getNumero(), s.getPeso(), s.getReps(), s.getDescansoSeg(), s.isAdicional(),
                        s.getRegistradaEn(), s.getUnidad(), s.getDrops().stream()
                        .map(d -> new DropR(d.getPeso(), d.getReps(), d.getUnidad())).toList())).toList());
    }

    /** Reemplaza TODO el contenido por el del respaldo. */
    public void importar(RespaldoDto respaldo) {
        if (respaldo == null || respaldo.version() != RespaldoDto.VERSION_ACTUAL) {
            throw new SolicitudInvalidaException("Versión de respaldo no soportada");
        }
        // deleteAll (no en lote) para que también se borren las bajadas de los dropsets (tabla serie_drop)
        series.deleteAll();
        series.flush();
        sesiones.deleteAllInBatch();
        ejerciciosDia.deleteAllInBatch();
        dias.deleteAllInBatch();
        ejercicios.deleteAllInBatch();

        ejercicios.saveAll(lista(respaldo.ejercicios()).stream()
                .map(e -> new Ejercicio(e.id(), ReglasRegistro.limpiarNombre(e.nombre()),
                        ReglasRegistro.normalizarNombre(e.nombre()), e.medida()))
                .toList());
        dias.saveAll(lista(respaldo.dias()).stream()
                .map(d -> new DiaRutina(d.id(), d.orden(), d.nombre(), d.activo()))
                .toList());
        ejerciciosDia.saveAll(lista(respaldo.ejerciciosDia()).stream()
                .map(e -> new EjercicioDia(e.id(), e.diaId(), e.ejercicioId(), e.orden(), e.seriesObjetivo(),
                        e.repsMin(), e.repsMax(), e.pesoBase(), e.unidad()))
                .toList());
        sesiones.saveAll(lista(respaldo.sesiones()).stream()
                .map(s -> new Sesion(s.id(), s.diaRutinaId(), s.fecha(), s.iniciadaEn(), s.finalizadaEn()))
                .toList());
        series.saveAll(lista(respaldo.series()).stream()
                .map(s -> {
                    Serie serie = new Serie(s.id(), s.sesionId(), s.ejercicioId(),
                            s.registradaEn() != null ? s.registradaEn() : Instant.now());
                    serie.actualizar(s.numero(), s.peso(), s.reps(), s.descansoSeg(), s.adicional(), s.unidad(),
                            lista(s.drops()).stream().map(d -> new DropSerie(d.peso(), d.reps(), d.unidad()))
                                    .toList());
                    return serie;
                })
                .toList());
    }

    private static <T> List<T> lista(List<T> valores) {
        return valores == null ? List.of() : valores;
    }
}
