package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.FotoDatos;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FotoDatosRepositorio extends JpaRepository<FotoDatos, String> {
}
