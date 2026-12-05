package com.electromatic.api.service;

import com.electromatic.api.model.recepcion.*;
import com.electromatic.api.repository.recepcion.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class EquipoService {

    private final EquipoRepository equipos;
    private final ClienteRepository clientes;
    private final TipoEquipoRepository tipos;

    public EquipoService(
            EquipoRepository e,
            ClienteRepository c,
            TipoEquipoRepository t) {

        equipos = e;
        clientes = c;
        tipos = t;
    }

    // LISTAR TODOS LOS EQUIPOS

    public List<Equipo> listar() {
        return equipos.findAll();
    }

    // LISTAR EQUIPOS POR CLIENTE

    public List<Equipo> listarPorCliente(Long idCliente) {

        if (!clientes.existsById(idCliente)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Cliente no encontrado.");
        }

        return equipos.findByIdCliente(idCliente);
    }

    // REGISTRAR EQUIPO

    @Transactional
    public Equipo registrar(Equipo e) {

        Cliente cliente = clientes.findById(e.getIdCliente())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cliente no encontrado."));

        if (!"ACTIVO".equals(cliente.getEstado())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El cliente se encuentra inactivo.");
        }

        if (e.getIdTipoEquipo() == null ||
                !tipos.existsById(e.getIdTipoEquipo())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tipo de equipo no válido.");
        }

        if (e.getMarca() == null || e.getMarca().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La marca es obligatoria.");
        }

        if (e.getModelo() == null || e.getModelo().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El modelo es obligatorio.");
        }

        e.setMarca(e.getMarca().trim());
        e.setModelo(e.getModelo().trim());

        // VALIDAR NÚMERO DE SERIE

        String serie = e.getNumeroSerie();

        if (serie != null && !serie.isBlank()) {

            serie = serie.trim();

            e.setNumeroSerie(serie);

            boolean existe = equipos.existsByIdClienteAndMarcaIgnoreCaseAndModeloIgnoreCaseAndNumeroSerieIgnoreCase(
                    e.getIdCliente(),
                    e.getMarca(),
                    e.getModelo(),
                    serie);

            if (existe) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Este equipo ya se encuentra registrado.");
            }

        } else {

            e.setNumeroSerie(null);
        }

        // REGISTRAR COMO NUEVO EQUIPO

        e.setIdEquipo(null);

        return equipos.save(e);
    }
}