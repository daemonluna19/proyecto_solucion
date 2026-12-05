package com.electromatic.api.repository.tecnica;

import com.electromatic.api.model.tecnica.DetalleRequerimiento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DetalleRequerimientoRepository
        extends JpaRepository<DetalleRequerimiento, Long> {

    List<DetalleRequerimiento> findByIdRequerimiento(Long idRequerimiento);
}