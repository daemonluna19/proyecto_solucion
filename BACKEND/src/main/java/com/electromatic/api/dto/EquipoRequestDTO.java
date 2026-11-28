package com.electromatic.api.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
public record EquipoRequestDTO(
@NotNull (message = "El tipo de equipo es obligatorio" )
@Positive (message = "El tipo del ID del equipo debe ser un número positivo")
Long idTipoEquipo,
@NotNull (message = "El ID del cliente es obligatorio")
@Positive (message = "El ID del cliente debe ser un número positivo")
Long idCliente,
@NotBlank (message = "La marca es obligatoria")
@Size (max = 60, message = "La marca no puede tener más de 60 caracteres")
String marca,
@NotBlank (message = "El modelo es obligatorio")
@Size (max = 80, message = "El modelo no puede tener más de 80 caracteres")
String modelo,
@Size (max = 80, message = "El número de serie no puede tener más de 80 caracteres")
String numeroSerie,
@Size (max = 250, message = "La descripción no puede tener más de 250 caracteres")
String descripcion

){}
