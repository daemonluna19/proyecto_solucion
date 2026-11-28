package com.electromatic.api.dto;

public record EquipoResponseDTO(
    Long idEquipo,
    Long idTipoEquipo,
    Long idCliente,
    String marca,
    String modelo,
    String numeroSerie,
    String descripcion

) {}
