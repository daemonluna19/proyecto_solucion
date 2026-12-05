package com.electromatic.api.service;

import com.electromatic.api.model.recepcion.Cliente;
import com.electromatic.api.repository.recepcion.ClienteRepository;
import com.electromatic.api.repository.recepcion.EquipoRepository;
import com.electromatic.api.repository.recepcion.OrdenServicioRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class ClienteService {
    private final ClienteRepository repository;
    private final EquipoRepository equipos;
    private final OrdenServicioRepository ordenes;

    public ClienteService(
            ClienteRepository repository,
            EquipoRepository equipos,
            OrdenServicioRepository ordenes) {

        this.repository = repository;
        this.equipos = equipos;
        this.ordenes = ordenes;
    }

    public List<Cliente> listar() {
        return repository.findAll();
    }

    public Cliente obtener(Long id) {
        return repository.findById(id).orElse(null);
    }

    @Transactional
    public Cliente crear(Cliente cliente) {
        if (cliente.getDocumento() == null || cliente.getDocumento().isBlank())
            throw new IllegalArgumentException("El documento es obligatorio.");
        if (repository.existsByDocumento(cliente.getDocumento()))
            throw new IllegalArgumentException("El documento ya está registrado.");
        cliente.setEstado("ACTIVO");
        return repository.save(cliente);
    }

    @Transactional
    public Cliente actualizar(Long id, Cliente cambios) {
        Cliente cliente = obtener(id);
        if (cliente == null)
            return null;
        if (cambios.getDocumento() != null && !cliente.getDocumento().equals(cambios.getDocumento())
                && repository.existsByDocumento(cambios.getDocumento()))
            throw new IllegalArgumentException("El documento ya está registrado.");
        if (cambios.getTipoCliente() != null)
            cliente.setTipoCliente(cambios.getTipoCliente());
        if (cambios.getNombreRazonSocial() != null)
            cliente.setNombreRazonSocial(cambios.getNombreRazonSocial());
        if (cambios.getDocumento() != null)
            cliente.setDocumento(cambios.getDocumento());
        cliente.setTelefono(cambios.getTelefono());
        cliente.setCorreo(cambios.getCorreo());
        cliente.setDireccion(cambios.getDireccion());
        return repository.save(cliente);
    }

    @Transactional
    public Cliente desactivar(Long id) {
        Cliente cliente = obtener(id);
        if (cliente == null)
            return null;
        cliente.setEstado("INACTIVO");
        return repository.save(cliente);
    }

    @Transactional
    public Cliente reactivar(Long id) {
        Cliente cliente = obtener(id);
        if (cliente == null)
            return null;
        cliente.setEstado("ACTIVO");
        return repository.save(cliente);
    }

    @Transactional
    public void eliminar(Long id) {

        Cliente cliente = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cliente no encontrado."));

        // Validar que el cliente esté inactivo
        if (!"INACTIVO".equals(cliente.getEstado())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Debe desactivar al cliente antes de eliminarlo.");
        }

        // Validar órdenes asociadas
        if (ordenes.existsByIdCliente(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede eliminar un cliente con órdenes de servicio.");
        }

        // Validar equipos asociados
        if (equipos.existsByIdCliente(id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede eliminar un cliente con equipos registrados.");
        }

        repository.delete(cliente);
        repository.flush();
    }
}
