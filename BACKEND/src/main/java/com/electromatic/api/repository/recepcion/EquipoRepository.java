package com.electromatic.api.repository.recepcion;

import com.electromatic.api.model.recepcion.Equipo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

public interface EquipoRepository extends JpaRepository<Equipo, Long> {

    boolean existsByIdCliente(Long idCliente);

    List<Equipo> findByIdCliente(Long idCliente);

    boolean existsByIdClienteAndMarcaIgnoreCaseAndModeloIgnoreCaseAndNumeroSerieIgnoreCase(
            Long idCliente,
            String marca,
            String modelo,
            String numeroSerie);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Equipo e WHERE e.idEquipo = :id")
    Optional<Equipo> buscarParaActualizar(@Param("id") Long id);
}