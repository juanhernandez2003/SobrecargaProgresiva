package com.juanhernandez.sobrecarga.servicio;

import com.juanhernandez.sobrecarga.api.PerfilDtos.PerfilDto;
import com.juanhernandez.sobrecarga.modelo.Perfil;
import com.juanhernandez.sobrecarga.repositorio.PerfilRepositorio;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RN-56 y RN-58. Si aún no hay perfil, se devuelve el de por defecto (sin altura; recordatorios semanales). */
@Service
@Transactional
public class PerfilServicio {

    private final PerfilRepositorio perfiles;

    public PerfilServicio(PerfilRepositorio perfiles) {
        this.perfiles = perfiles;
    }

    @Transactional(readOnly = true)
    public PerfilDto obtener() {
        return PerfilDto.de(perfiles.findById(Perfil.ID).orElseGet(Perfil::porDefecto));
    }

    public PerfilDto guardar(PerfilDto req) {
        Perfil perfil = perfiles.findById(Perfil.ID).orElseGet(Perfil::porDefecto);
        perfil.actualizar(req.alturaCm(), req.recordatorioPeso(), req.diaPeso(), req.recordatorioFotos(),
                req.diaFotos());
        return PerfilDto.de(perfiles.save(perfil));
    }
}
