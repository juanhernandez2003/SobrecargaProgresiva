package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.PerfilDtos.AlmacenamientoDto;
import com.juanhernandez.sobrecarga.api.PerfilDtos.FotoDto;
import com.juanhernandez.sobrecarga.api.PerfilDtos.GuardarFotoRequest;
import com.juanhernandez.sobrecarga.modelo.FotoDatos;
import com.juanhernandez.sobrecarga.modelo.FotoProgreso;
import com.juanhernandez.sobrecarga.repositorio.FotoDatosRepositorio;
import com.juanhernandez.sobrecarga.repositorio.FotoProgresoRepositorio;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RN-59 a RN-61: fotos de progreso guardadas en la base, ya comprimidas por el teléfono. */
@Service
@Transactional
public class FotoServicio {

    /** RN-59: el teléfono las deja en ~300 KB; esto es solo un tope de seguridad. */
    static final int MAX_IMAGEN = 3 * 1024 * 1024;
    static final int MAX_MINIATURA = 300 * 1024;

    private final FotoProgresoRepositorio fotos;
    private final FotoDatosRepositorio datos;
    private final DataSource dataSource;
    private final long limiteBytes;

    public FotoServicio(FotoProgresoRepositorio fotos, FotoDatosRepositorio datos, DataSource dataSource,
                        @Value("${app.almacenamiento.limite-mb:1024}") long limiteMb) {
        this.fotos = fotos;
        this.datos = datos;
        this.dataSource = dataSource;
        this.limiteBytes = limiteMb * 1024 * 1024;
    }

    @Transactional(readOnly = true)
    public List<FotoDto> listar() {
        return fotos.findAllByOrderByFechaDescCreadaEnDesc().stream().map(FotoDto::de).toList();
    }

    public FotoDto guardar(String id, GuardarFotoRequest req) {
        FotoProgreso foto = fotos.findById(id).orElse(null);
        boolean conImagen = req.imagen() != null;
        if (foto == null && !conImagen) {
            throw new SolicitudInvalidaException("Falta la imagen");
        }
        if (conImagen) {
            validarJpeg(req.imagen(), MAX_IMAGEN, "La foto");
            validarJpeg(req.miniatura(), MAX_MINIATURA, "La miniatura");
            if (req.ancho() == null || req.alto() == null) {
                throw new SolicitudInvalidaException("Faltan las medidas de la foto");
            }
        }
        if (foto == null) {
            foto = new FotoProgreso(id, Instant.now());
        }
        foto.actualizar(req.fecha(), req.etiqueta());
        if (conImagen) {
            foto.cambiarImagen(req.ancho(), req.alto(), (long) req.imagen().length + req.miniatura().length);
            FotoDatos d = datos.findById(id).orElse(null);
            if (d == null) {
                datos.save(new FotoDatos(id, req.imagen(), req.miniatura()));
            } else {
                d.reemplazar(req.imagen(), req.miniatura());
            }
        }
        return FotoDto.de(fotos.save(foto));
    }

    private static void validarJpeg(byte[] bytes, int maximo, String que) {
        if (bytes == null || bytes.length < 4) {
            throw new SolicitudInvalidaException(que + " está vacía");
        }
        if (bytes.length > maximo) {
            throw new SolicitudInvalidaException(que + " es muy pesada");
        }
        // JPEG empieza con FF D8 FF
        if ((bytes[0] & 0xFF) != 0xFF || (bytes[1] & 0xFF) != 0xD8 || (bytes[2] & 0xFF) != 0xFF) {
            throw new SolicitudInvalidaException(que + " debe ser JPEG");
        }
    }

    @Transactional(readOnly = true)
    public byte[] imagen(String id) {
        return datos.findById(id).map(FotoDatos::getImagen)
                .orElseThrow(() -> new NoEncontradoException("La foto no existe"));
    }

    @Transactional(readOnly = true)
    public byte[] miniatura(String id) {
        return datos.findById(id).map(FotoDatos::getMiniatura)
                .orElseThrow(() -> new NoEncontradoException("La foto no existe"));
    }

    /** Borrar una foto que no existe no falla (puede venir repetido de la cola del teléfono). */
    public int borrar(List<String> ids) {
        int borradas = 0;
        for (String id : ids) {
            if (fotos.existsById(id)) {
                fotos.deleteById(id);
                borradas++;
            }
            if (datos.existsById(id)) {
                datos.deleteById(id);
            }
        }
        return borradas;
    }

    /**
     * RN-61: lo que ocupa la base. En PostgreSQL es el tamaño real de la base (incluye índices); en H2, donde no
     * hay cómo medirlo, el de las fotos.
     */
    @Transactional(readOnly = true)
    public AlmacenamientoDto almacenamiento() {
        List<FotoProgreso> todas = fotos.findAll();
        long fotosBytes = todas.stream().mapToLong(FotoProgreso::getBytes).sum();
        long usado = Math.max(tamanoBase(), fotosBytes);
        double porcentaje = limiteBytes <= 0 ? 0 : Math.round(usado * 1000.0 / limiteBytes) / 10.0;
        return new AlmacenamientoDto(usado, limiteBytes, fotosBytes, todas.size(), porcentaje);
    }

    private long tamanoBase() {
        try (Connection c = dataSource.getConnection()) {
            if (!c.getMetaData().getDatabaseProductName().toLowerCase().contains("postgres")) {
                return 0;
            }
            try (PreparedStatement ps = c.prepareStatement("select pg_database_size(current_database())");
                 ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getLong(1) : 0;
            }
        } catch (SQLException e) {
            return 0;
        }
    }
}
