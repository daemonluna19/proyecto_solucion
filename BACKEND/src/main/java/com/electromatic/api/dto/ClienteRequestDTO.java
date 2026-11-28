package com.electromatic.api.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
public record ClienteRequestDTO(
    @NotBlank (message = "El nombre es obligatorio")
    @Size (max = 150, message = "El nombre no puede tener más de 150 caracteres")
    String nombreRazonSocial,
    @NotBlank (message = "El tipo de cliente es obligatorio")   
    String tipoCliente,
    @NotBlank (message = "El documento es obligatorio") 
    @Size (max = 20, message = "El documento no puede tener más de 20 caracteres")
    String documento,
    @Size (max = 20, message = "El teléfono no puede tener más de 20 caracteres")
    String telefono,
    @Size (max = 150, message = "El correo no puede tener más de 150 caracteres")
    String correo,
    @Size (max = 250, message = "La dirección no puede tener más de 250 caracteres")
    String direccion,
    @NotBlank (message = "El estado es obligatorio")
    @Size (max = 15, message = "El estado no puede tener más de 15 caracteres")
    String estado   
) {

}
