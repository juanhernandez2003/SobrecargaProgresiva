package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.DiaRutina;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface DiaRutinaRepositorio extends JpaRepository<DiaRutina, String> {

    List<DiaRutina> findByActivoTrueOrderByOrdenAsc();

    @Query("select coalesce(max(d.orden), 0) from DiaRutina d")
    int maxOrden();
}
