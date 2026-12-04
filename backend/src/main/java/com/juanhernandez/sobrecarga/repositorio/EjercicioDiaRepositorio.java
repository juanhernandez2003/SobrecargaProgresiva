package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.EjercicioDia;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EjercicioDiaRepositorio extends JpaRepository<EjercicioDia, String> {

    List<EjercicioDia> findByDiaIdOrderByOrdenAsc(String diaId);

    boolean existsByDiaIdAndEjercicioId(String diaId, String ejercicioId);

    java.util.Optional<EjercicioDia> findByDiaIdAndEjercicioId(String diaId, String ejercicioId);

    void deleteByDiaId(String diaId);

    @Query("select coalesce(max(e.orden), 0) from EjercicioDia e where e.diaId = :diaId")
    int maxOrden(@Param("diaId") String diaId);
}
