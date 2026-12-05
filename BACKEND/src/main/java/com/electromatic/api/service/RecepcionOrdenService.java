
package com.electromatic.api.service;

import com.electromatic.api.dto.OrdenRecepcionDTO;
import com.electromatic.api.model.recepcion.*;
import com.electromatic.api.repository.recepcion.*;
import com.electromatic.api.repository.seguridad.UsuarioRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.List;

@Service
public class RecepcionOrdenService {

    private final OrdenServicioRepository ordenes;
    private final ClienteRepository clientes;
    private final EquipoRepository equipos;
    private final HistorialOrdenRepository historial;
    private final UsuarioRepository usuarios;
    private final InspeccionRecepcionRepository inspecciones;
    private final AccesorioRecibidoRepository accesorios;

    // Estados de órdenes de servicio activas
    private static final List<Short> ESTADOS_ACTIVOS = List.of(
            (short) 1, // RECEPCIONADA
            (short) 2, // EN_DIAGNOSTICO
            (short) 3, // EN_MANTENIMIENTO
            (short) 4, // ESPERA_REPUESTO
            (short) 5, // EN_CALIDAD
            (short) 6 // LISTA_ENTREGA
    );

    // ==========================================
    // CONSTRUCTOR
    // ==========================================

    public RecepcionOrdenService(
            OrdenServicioRepository o,
            ClienteRepository c,
            EquipoRepository e,
            HistorialOrdenRepository h,
            UsuarioRepository u,
            InspeccionRecepcionRepository i,
            AccesorioRecibidoRepository a) {

        ordenes = o;
        clientes = c;
        equipos = e;
        historial = h;
        usuarios = u;
        inspecciones = i;
        accesorios = a;
    }

    public OrdenRecepcionDTO convertirDTO(OrdenServicio orden) {

        String nombreCliente = clientes
                .findById(orden.getIdCliente())
                .map(Cliente::getNombreRazonSocial)
                .orElse("Cliente no disponible");

        String nombreEquipo = equipos
                .findById(orden.getIdEquipo())
                .map(e -> e.getMarca() + " " + e.getModelo())
                .orElse("Equipo no disponible");

        String nombreUsuario = usuarios
                .findById(orden.getIdUsuarioRegistra())
                .map(u -> u.getNombre())
                .orElse("Usuario no disponible");

        return new OrdenRecepcionDTO(

                orden.getIdOrdenServicio(),

                orden.getIdCliente(),
                nombreCliente,

                orden.getIdEquipo(),
                nombreEquipo,

                orden.getIdEstadoOrden(),

                orden.getIdUsuarioRegistra(),
                nombreUsuario,

                orden.getCodigoSeguimiento(),
                orden.getFechaRecepcion()

        );

    }

    // ==========================================
    // REGISTRAR ORDEN DE SERVICIO
    // ==========================================
    @Transactional(readOnly = true)
    public List<OrdenRecepcionDTO> listarOrdenes() {

        return ordenes.findAll()
                .stream()
                .map(this::convertirDTO)
                .toList();

    }

    @Transactional(readOnly = true)
    public OrdenRecepcionDTO obtenerOrden(Long idOrden) {

        OrdenServicio orden = ordenes.findById(idOrden)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Orden de servicio no encontrada."));

        return convertirDTO(orden);

    }

    @Transactional
    public OrdenServicio registrar(
            Long idCliente,
            Long idEquipo,
            Long idUsuario,
            String condicion,
            String danos,
            String listaAccesorios) {

        // ==========================================
        // 01. VALIDAR CLIENTE
        // ==========================================

        Cliente cliente = clientes.findById(idCliente)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cliente no encontrado."));

        if (!"ACTIVO".equals(cliente.getEstado())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede registrar una orden para un cliente inactivo.");
        }

        // ==========================================
        // 02. VALIDAR USUARIO
        // ==========================================

        if (idUsuario == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "No se identificó al usuario autenticado.");
        }

        boolean usuarioActivo = usuarios.findById(idUsuario)
                .filter(u -> "ACTIVO".equals(u.getEstado()))
                .isPresent();

        if (!usuarioActivo) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "El usuario que registra debe estar activo.");
        }

        // ==========================================
        // 03. VALIDAR Y BLOQUEAR EQUIPO
        // ==========================================

        Equipo equipo = equipos.buscarParaActualizar(idEquipo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Equipo no encontrado."));

        if (!idCliente.equals(equipo.getIdCliente())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El equipo no pertenece al cliente indicado.");
        }

        // ==========================================
        // 04. VALIDAR DUPLICIDAD DE ORDEN
        // ==========================================

        boolean tieneOrdenActiva = ordenes.existsByIdEquipoAndIdEstadoOrdenIn(
                idEquipo,
                ESTADOS_ACTIVOS);

        if (tieneOrdenActiva) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El equipo ya tiene una orden de servicio en proceso.");
        }

        // ==========================================
        // 05. CREAR ORDEN DE SERVICIO
        // ==========================================

        OrdenServicio orden = new OrdenServicio();

        orden.setIdCliente(idCliente);
        orden.setIdEquipo(idEquipo);
        orden.setIdUsuarioRegistra(idUsuario);
        orden.setIdEstadoOrden((short) 1);
        orden.setFechaRecepcion(LocalDateTime.now());

        // Generar código de seguimiento único

        String codigo;

        do {

            codigo = "OS-" + UUID.randomUUID()
                    .toString()
                    .replace("-", "")
                    .substring(0, 12)
                    .toUpperCase();

        } while (ordenes.existsByCodigoSeguimiento(codigo));

        orden.setCodigoSeguimiento(codigo);

        orden = ordenes.save(orden);

        // ==========================================
        // 06. REGISTRAR INSPECCIÓN FÍSICA
        // ==========================================

        InspeccionRecepcion inspeccion = new InspeccionRecepcion();

        inspeccion.setIdOrdenServicio(
                orden.getIdOrdenServicio());

        inspeccion.setCondicionFisica(
                condicion == null || condicion.isBlank()
                        ? "Sin detalle"
                        : condicion.trim());

        inspeccion.setDanosVisibles(
                danos == null || danos.isBlank()
                        ? "Sin detalle"
                        : danos.trim());

        inspeccion.setObservaciones(
                "Inspección registrada al recibir el equipo.");

        inspeccion.setFechaInspeccion(
                LocalDateTime.now());

        inspecciones.save(inspeccion);

        // ==========================================
        // 07. REGISTRAR ACCESORIOS
        // ==========================================

        if (listaAccesorios != null &&
                !listaAccesorios.isBlank()) {

            for (String nombre : listaAccesorios.split(",")) {

                if (!nombre.isBlank()) {

                    AccesorioRecibido accesorio = new AccesorioRecibido();

                    accesorio.setIdOrdenServicio(
                            orden.getIdOrdenServicio());

                    accesorio.setNombre(nombre.trim());
                    accesorio.setCantidad(1);

                    accesorios.save(accesorio);
                }
            }
        }

        // ==========================================
        // 08. REGISTRAR HISTORIAL
        // ==========================================

        HistorialOrden registroHistorial = new HistorialOrden();

        registroHistorial.setIdOrdenServicio(
                orden.getIdOrdenServicio());

        registroHistorial.setIdUsuario(idUsuario);

        registroHistorial.setFechaHora(
                LocalDateTime.now());

        registroHistorial.setAccion(
                "ORDEN_CREADA");

        registroHistorial.setIdEstadoNuevo(
                (short) 1);

        registroHistorial.setDetalle(
                "Orden registrada en recepción.");

        historial.save(registroHistorial);

        // ==========================================
        // 09. RETORNAR ORDEN REGISTRADA
        // ==========================================

        return orden;
    }
}
