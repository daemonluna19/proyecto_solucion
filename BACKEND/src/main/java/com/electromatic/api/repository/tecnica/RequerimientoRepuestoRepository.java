package com.electromatic.api.repository.tecnica;

import com.electromatic.api.model.tecnica.RequerimientoRepuesto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RequerimientoRepuestoRepository
        extends JpaRepository<RequerimientoRepuesto, Long> {

    List<RequerimientoRepuesto> findByIdOrdenServicio(Long idOrdenServicio);

    boolean existsByIdOrdenServicioAndEstadoIn(
            Long idOrdenServicio,
            List<String> estados);
}