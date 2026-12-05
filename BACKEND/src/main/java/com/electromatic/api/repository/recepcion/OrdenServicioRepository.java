package com.electromatic.api.repository.recepcion;

import com.electromatic.api.model.recepcion.OrdenServicio;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.Collection;

public interface OrdenServicioRepository
        extends JpaRepository<OrdenServicio, Long> {

    boolean existsByCodigoSeguimiento(
            String codigoSeguimiento);

    boolean existsByIdCliente(
            Long idCliente);

    Optional<OrdenServicio> findFirstByIdEquipoAndIdEstadoOrdenOrderByIdOrdenServicioDesc(
            Long idEquipo,
            Short idEstadoOrden);

    boolean existsByIdEquipoAndIdEstadoOrdenIn(
            Long idEquipo,
            Collection<Short> estados);
}