package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.RespaldoDto;
import com.juanhernandez.sobrecarga.api.RespaldoDto.DiaR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.DropR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.EjercicioDiaR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.EjercicioR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.PerfilR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.PesoCorporalR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SerieR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SesionR;
import com.juanhernandez.sobrecarga.api.RespaldoDto.SustitucionR;
import com.juanhernandez.sobrecarga.dominio.ReglasRegistro;
import com.juanhernandez.sobrecarga.modelo.DiaRutina;
import com.juanhernandez.sobrecarga.modelo.DropSerie;
import com.juanhernandez.sobrecarga.modelo.Ejercicio;
import com.juanhernandez.sobrecarga.modelo.EjercicioDia;
import com.juanhernandez.sobrecarga.modelo.LadoSerie;
import com.juanhernandez.sobrecarga.modelo.Perfil;
import com.juanhernandez.sobrecarga.modelo.PesoCorporal;
import com.juanhernandez.sobrecarga.modelo.Serie;
import com.juanhernandez.sobrecarga.modelo.Sustitucion;
import com.juanhernandez.sobrecarga.modelo.Sesion;
import com.juanhernandez.sobrecarga.repositorio.DiaRutinaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioDiaRepositorio;
import com.juanhernandez.sobrecarga.repositorio.EjercicioRepositorio;
import com.juanhernandez.sobrecarga.repositorio.PerfilRepositorio;
import com.juanhernandez.sobrecarga.repositorio.PesoCorporalRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SerieRepositorio;
import com.juanhernandez.sobrecarga.repositorio.SustitucionRepositorio;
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
    private final PesoCorporalRepositorio pesos;
    private final PerfilRepositorio perfiles;
    private final SustitucionRepositorio sustituciones;

    public RespaldoServicio(EjercicioRepositorio ejercicios, DiaRutinaRepositorio dias,
                            EjercicioDiaRepositorio ejerciciosDia, SesionRepositorio sesiones,
                            SerieRepositorio series, PesoCorporalRepositorio pesos, PerfilRepositorio perfiles,
                            SustitucionRepositorio sustituciones) {
        this.sustituciones = sustituciones;
        this.pesos = pesos;
        this.perfiles = perfiles;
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
                ejercicios.findAll().stream().map(e -> new EjercicioR(e.getId(), e.getNombre(), e.getMedida(),
                        e.isUnilateral())).toList(),
                dias.findAll().stream().map(d -> new DiaR(d.getId(), d.getOrden(), d.getNombre(), d.isActivo()))
                        .toList(),
                ejerciciosDia.findAll().stream().map(e -> new EjercicioDiaR(e.getId(), e.getDiaId(),
                        e.getEjercicioId(), e.getOrden(), e.getSeriesObjetivo(), e.getRepsMin(), e.getRepsMax(),
                        e.getPesoBase(), e.getUnidad())).toList(),
                sesiones.findAll().stream().map(s -> new SesionR(s.getId(), s.getDiaRutinaId(), s.getFecha(),
                        s.getIniciadaEn(), s.getFinalizadaEn(), s.getEntrenoInicio(), s.getEntrenoFin())).toList(),
                series.findAll().stream().map(s -> new SerieR(s.getId(), s.getSesionId(), s.getEjercicioId(),
                        s.getNumero(), s.getPeso(), s.getReps(), s.getDescansoSeg(), s.isAdicional(),
                        s.getRegistradaEn(), s.getUnidad(), s.getDrops().stream()
                        .map(d -> new DropR(d.getPeso(), d.getReps(), d.getUnidad())).toList(),
                        s.getIzquierda() == null ? null : new DropR(s.getIzquierda().peso(), s.getIzquierda().reps(),
                                s.getIzquierda().unidad()), s.getTransicionSeg(), s.getDesglose())).toList(),
                pesos.findAll().stream().map(p -> new PesoCorporalR(p.getFecha(), p.getPeso(), p.getUnidad(),
                        p.getRegistradoEn())).toList(),
                perfiles.findById(Perfil.ID).map(p -> new PerfilR(p.getAlturaCm(), p.getRecordatorioPeso(),
                        p.getDiaPeso(), p.getRecordatorioFotos(), p.getDiaFotos())).orElse(null),
                sustituciones.findAll().stream().map(x -> new SustitucionR(x.getSesionId(),
                        x.getEjercicioOriginalId(), x.getEjercicioId())).toList());
    }

    /** Reemplaza TODO el contenido por el del respaldo. */
    public void importar(RespaldoDto respaldo) {
        if (respaldo == null || respaldo.version() != RespaldoDto.VERSION_ACTUAL) {
            throw new SolicitudInvalidaException("Versión de respaldo no soportada");
        }
        // deleteAll (no en lote) para que también se borren las bajadas de los dropsets (tabla serie_drop)
        series.deleteAll();
        series.flush();
        sustituciones.deleteAllInBatch();
        sesiones.deleteAllInBatch();
        ejerciciosDia.deleteAllInBatch();
        dias.deleteAllInBatch();
        ejercicios.deleteAllInBatch();
        pesos.deleteAllInBatch();

        ejercicios.saveAll(lista(respaldo.ejercicios()).stream()
                .map(e -> {
                    Ejercicio ej = new Ejercicio(e.id(), ReglasRegistro.limpiarNombre(e.nombre()),
                            ReglasRegistro.normalizarNombre(e.nombre()), e.medida());
                    ej.cambiarUnilateral(Boolean.TRUE.equals(e.unilateral()));
                    return ej;
                })
                .toList());
        dias.saveAll(lista(respaldo.dias()).stream()
                .map(d -> new DiaRutina(d.id(), d.orden(), d.nombre(), d.activo()))
                .toList());
        ejerciciosDia.saveAll(lista(respaldo.ejerciciosDia()).stream()
                .map(e -> new EjercicioDia(e.id(), e.diaId(), e.ejercicioId(), e.orden(), e.seriesObjetivo(),
                        e.repsMin(), e.repsMax(), e.pesoBase(), e.unidad()))
                .toList());
        sesiones.saveAll(lista(respaldo.sesiones()).stream()
                .map(s -> {
                    Sesion sesion = new Sesion(s.id(), s.diaRutinaId(), s.fecha(), s.iniciadaEn(), s.finalizadaEn());
                    sesion.registrarEntreno(s.entrenoInicio(), s.entrenoFin());
                    return sesion;
                })
                .toList());
        series.saveAll(lista(respaldo.series()).stream()
                .map(s -> {
                    Serie serie = new Serie(s.id(), s.sesionId(), s.ejercicioId(),
                            s.registradaEn() != null ? s.registradaEn() : Instant.now());
                    serie.actualizar(s.numero(), s.peso(), s.reps(), s.descansoSeg(), s.adicional(), s.unidad(),
                            lista(s.drops()).stream().map(d -> new DropSerie(d.peso(), d.reps(), d.unidad()))
                                    .toList(),
                            s.izquierda() == null ? null
                                    : new LadoSerie(s.izquierda().peso(), s.izquierda().reps(), s.izquierda().unidad()));
                    serie.cambiarTransicion(s.transicionSeg());
                    serie.cambiarDesglose(s.desglose());
                    return serie;
                })
                .toList());
        pesos.saveAll(lista(respaldo.pesosCorporales()).stream()
                .map(p -> new PesoCorporal(p.fecha(), p.peso(), p.unidad(),
                        p.registradoEn() != null ? p.registradoEn() : Instant.now()))
                .toList());
        sustituciones.saveAll(lista(respaldo.sustituciones()).stream()
                .map(x -> new Sustitucion(x.sesionId(), x.ejercicioOriginalId(), x.ejercicioId()))
                .toList());
        // RN-62: las fotos no viajan en el respaldo, así que importar no las toca. El perfil sí.
        if (respaldo.perfil() != null) {
            PerfilR r = respaldo.perfil();
            Perfil perfil = perfiles.findById(Perfil.ID).orElseGet(Perfil::porDefecto);
            perfil.actualizar(r.alturaCm(), r.recordatorioPeso(), r.diaPeso() == null ? Perfil.DOMINGO : r.diaPeso(),
                    r.recordatorioFotos(), r.diaFotos() == null ? Perfil.DOMINGO : r.diaFotos());
            perfiles.save(perfil);
        }
    }

    private static <T> List<T> lista(List<T> valores) {
        return valores == null ? List.of() : valores;
    }
}
