package com.electromatic.api.repository.tecnica;

import java.util.List;
import com.electromatic.api.model.tecnica.ActividadMantenimiento;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActividadMantenimientoRepository extends JpaRepository<ActividadMantenimiento, Long> {
    List<ActividadMantenimiento> findByIdMantenimientoOrderByFechaHoraAsc(
            Long idMantenimiento);

    boolean existsByIdMantenimiento(Long idMantenimiento);
}
