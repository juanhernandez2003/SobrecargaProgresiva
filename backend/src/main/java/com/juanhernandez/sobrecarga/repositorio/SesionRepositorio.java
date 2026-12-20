package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.Sesion;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SesionRepositorio extends JpaRepository<Sesion, String> {

    /** RN-07: la última sesión terminada decide qué día toca. */
    Optional<Sesion> findFirstByFinalizadaEnIsNotNullOrderByIniciadaEnDesc();

    /** RN-09: sesiones en curso (debería haber como mucho una). */
    List<Sesion> findByFinalizadaEnIsNullOrderByIniciadaEnDesc();

    /** RN-10: sesiones terminadas en un rango de fechas. */
    List<Sesion> findByFinalizadaEnIsNotNullAndFechaBetweenOrderByFechaAscIniciadaEnAsc(LocalDate desde, LocalDate hasta);

    /** RN-10: desde aquí empiezan a contar los días de descanso. */
    Optional<Sesion> findFirstByFinalizadaEnIsNotNullOrderByFechaAsc();

    boolean existsByDiaRutinaId(String diaRutinaId);

    /**
     * RN-12: sesiones terminadas del mismo día de rutina, anteriores a {@code antes}, en las que se hizo el
     * ejercicio. La más reciente primero; se pide con {@code PageRequest.of(0, 1)}.
     */
    @Query("""
            select s from Sesion s
            where s.diaRutinaId = :diaId
              and s.finalizadaEn is not null
              and s.iniciadaEn < :antes
              and exists (select x.id from Serie x where x.sesionId = s.id and x.ejercicioId = :ejercicioId)
            order by s.iniciadaEn desc
            """)
    List<Sesion> anterioresConEjercicio(@Param("diaId") String diaId,
                                        @Param("ejercicioId") String ejercicioId,
                                        @Param("antes") Instant antes,
                                        Pageable pagina);

    /** RN-67: como {@link #anterioresConEjercicio}, pero en cualquier día de rutina (para un sustituto sin historial en el día). */
    @Query("""
            select s from Sesion s
            where s.finalizadaEn is not null
              and s.iniciadaEn < :antes
              and exists (select x.id from Serie x where x.sesionId = s.id and x.ejercicioId = :ejercicioId)
            order by s.iniciadaEn desc
            """)
    List<Sesion> anterioresConEjercicioEnCualquierDia(@Param("ejercicioId") String ejercicioId,
                                                      @Param("antes") Instant antes,
                                                      Pageable pagina);
}
