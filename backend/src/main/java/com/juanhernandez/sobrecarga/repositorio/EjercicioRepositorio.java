package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.Ejercicio;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EjercicioRepositorio extends JpaRepository<Ejercicio, String> {

    Optional<Ejercicio> findByNombreNormalizado(String nombreNormalizado);

    List<Ejercicio> findAllByOrderByNombreAsc();
}
