package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.PesoCorporal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PesoCorporalRepositorio extends JpaRepository<PesoCorporal, LocalDate> {

    List<PesoCorporal> findAllByOrderByFechaDesc();
}
