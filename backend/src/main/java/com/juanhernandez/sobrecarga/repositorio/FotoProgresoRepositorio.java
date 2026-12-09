package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.FotoProgreso;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FotoProgresoRepositorio extends JpaRepository<FotoProgreso, String> {

    List<FotoProgreso> findAllByOrderByFechaDescCreadaEnDesc();
}
