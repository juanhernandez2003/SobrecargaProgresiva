package com.juanhernandez.sobrecarga.repositorio;

import com.juanhernandez.sobrecarga.modelo.Perfil;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PerfilRepositorio extends JpaRepository<Perfil, String> {
}
