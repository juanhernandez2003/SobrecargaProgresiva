package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.Serie;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SerieRepositorio extends JpaRepository<Serie, String> {

    List<Serie> findBySesionIdOrderByNumeroAsc(String sesionId);

    List<Serie> findBySesionIdAndEjercicioIdOrderByNumeroAsc(String sesionId, String ejercicioId);

    long countBySesionId(String sesionId);

    boolean existsByEjercicioId(String ejercicioId);

    void deleteBySesionId(String sesionId);
}
