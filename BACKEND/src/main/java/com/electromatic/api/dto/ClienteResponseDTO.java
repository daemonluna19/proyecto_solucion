package com.electromatic.api.dto;

public record ClienteResponseDTO(
    Long idCliente,
    String nombreRazonSocial,
    String tipoCliente,
    String documento,
    String telefono,
    String correo,
    String direccion,
    String estado
) {

}
