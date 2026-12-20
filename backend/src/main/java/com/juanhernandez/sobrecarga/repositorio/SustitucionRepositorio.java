package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.Sustitucion;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SustitucionRepositorio extends JpaRepository<Sustitucion, String> {

    List<Sustitucion> findBySesionId(String sesionId);

    void deleteBySesionId(String sesionId);
}
