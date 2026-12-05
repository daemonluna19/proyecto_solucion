package com.electromatic.api.dto;

import java.time.LocalDateTime;

public record OrdenRecepcionDTO(

        Long idOrdenServicio,

        Long idCliente,
        String nombreCliente,

        Long idEquipo,
        String nombreEquipo,

        Short idEstadoOrden,

        Long idUsuarioRegistra,
        String nombreUsuarioRegistra,

        String codigoSeguimiento,
        LocalDateTime fechaRecepcion

) {
}
