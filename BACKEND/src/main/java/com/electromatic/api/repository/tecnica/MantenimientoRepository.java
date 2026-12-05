package com.electromatic.api.repository.tecnica;

import com.electromatic.api.model.tecnica.Mantenimiento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MantenimientoRepository
        extends JpaRepository<Mantenimiento, Long> {

    List<Mantenimiento> findByIdOrdenServicio(
            Long idOrdenServicio);

    boolean existsByIdOrdenServicioAndEstado(
            Long idOrdenServicio,
            String estado);

    Optional<Mantenimiento> findFirstByIdOrdenServicioOrderByIdMantenimientoDesc(
            Long idOrdenServicio);
}