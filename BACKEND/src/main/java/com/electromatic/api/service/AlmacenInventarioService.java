package com.electromatic.api.service;

import com.electromatic.api.model.almacen.*;
import com.electromatic.api.repository.almacen.*;
import com.electromatic.api.model.tecnica.*;
import com.electromatic.api.model.administracion.SolicitudCompra;
import com.electromatic.api.repository.tecnica.*;
import com.electromatic.api.repository.administracion.DetalleOrdenCompraRepository;
import com.electromatic.api.repository.administracion.SolicitudCompraRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class AlmacenInventarioService {
    private final MaterialRepository materiales;
    private final MovimientoInventarioRepository movimientos;
    private final RequerimientoRepuestoRepository requerimientos;
    private final DetalleRequerimientoRepository detalles;
    private final AtencionRequerimientoRepository atenciones;
    private final DetalleAtencionRepository detallesAtencion;
    private final DetalleOrdenCompraRepository detallesCompra;
    private final SolicitudCompraRepository solicitudesCompra;

    public AlmacenInventarioService(MaterialRepository m, MovimientoInventarioRepository r,
            RequerimientoRepuestoRepository rr, DetalleRequerimientoRepository dr, AtencionRequerimientoRepository a,
            DetalleAtencionRepository da, DetalleOrdenCompraRepository dc, SolicitudCompraRepository sc) {
        materiales = m;
        movimientos = r;
        requerimientos = rr;
        detalles = dr;
        atenciones = a;
        detallesAtencion = da;
        detallesCompra = dc;
        solicitudesCompra = sc;
    }

    public List<Material> materiales() {
        return materiales.findAll();
    }

    @Transactional
    public Map<String, Object> crearMaterial(Material material, BigDecimal stockInicial, Long idUsuario,
            String justificacion) {
        if (material.getCodigo() == null || material.getCodigo().isBlank())
            throw new IllegalArgumentException("El código del producto es obligatorio.");
        material.setCodigo(material.getCodigo().trim());
        if (materiales.existsByCodigo(material.getCodigo()))
            throw new IllegalArgumentException("Ya existe un producto con ese código.");
        if (material.getNombre() == null || material.getNombre().isBlank())
            throw new IllegalArgumentException("El nombre del producto es obligatorio.");
        if (material.getTipo() == null
                || !List.of("REPUESTO", "INSUMO", "HERRAMIENTA").contains(material.getTipo().toUpperCase()))
            throw new IllegalArgumentException("Tipo inválido. Usa REPUESTO, INSUMO o HERRAMIENTA.");
        material.setTipo(material.getTipo().toUpperCase());
        if (material.getUnidadMedida() == null || material.getUnidadMedida().isBlank())
            throw new IllegalArgumentException("La unidad de medida es obligatoria.");
        material.setUnidadMedida(material.getUnidadMedida().trim());
        if (material.getStockMinimo() == null || material.getStockMinimo().signum() < 0)
            throw new IllegalArgumentException("El stock mínimo debe ser cero o mayor.");
        if (stockInicial == null || stockInicial.signum() <= 0)
            throw new IllegalArgumentException("La cantidad inicial debe ser mayor que cero.");
        if (idUsuario == null)
            throw new IllegalArgumentException("No se pudo identificar al usuario que registra el producto.");
        if (justificacion == null || justificacion.isBlank())
            throw new IllegalArgumentException("La justificación del ingreso inicial es obligatoria.");
        Material guardado = materiales.save(material);
        MovimientoInventario ingreso = new MovimientoInventario();
        ingreso.setIdMaterial(guardado.getIdMaterial());
        ingreso.setIdUsuario(idUsuario);
        ingreso.setTipoMovimiento("INGRESO");
        ingreso.setCantidad(stockInicial);
        ingreso.setFechaHora(LocalDateTime.now());
        ingreso.setJustificacion(justificacion.trim());
        movimientos.save(ingreso);
        return Map.of("material", guardado, "movimiento", ingreso, "stockActual", stockInicial);
    }

    public BigDecimal stock(Long id) {
        if (!materiales.existsById(id))
            throw new IllegalArgumentException("Material no encontrado.");
        BigDecimal q = movimientos.stockActual(id);
        return q == null ? BigDecimal.ZERO : q;
    }
public Map<Long, BigDecimal> stockPorMaterial() {
    Map<Long, BigDecimal> resultado = new java.util.LinkedHashMap<>();

    for (Material material : materiales.findAll()) {
        resultado.put(
            material.getIdMaterial(),
            stock(material.getIdMaterial())
        );
    }

    return resultado;
}
    @Transactional
    public MovimientoInventario movimiento(MovimientoInventario m) {
        if (m.getCantidad() == null)
            throw new IllegalArgumentException("La cantidad es obligatoria.");
        if (m.getJustificacion() == null || m.getJustificacion().isBlank())
            throw new IllegalArgumentException("Justificación obligatoria.");
        Material material = materiales.bloquearPorId(m.getIdMaterial())
                .orElseThrow(() -> new IllegalArgumentException("Material no encontrado."));
        if (!List.of("INGRESO", "SALIDA", "AJUSTE").contains(m.getTipoMovimiento()))
            throw new IllegalArgumentException("Tipo de movimiento inválido.");
        if (!"AJUSTE".equals(m.getTipoMovimiento()) && m.getCantidad().compareTo(BigDecimal.ZERO) == 0)
            throw new IllegalArgumentException("La cantidad debe ser distinta de cero.");
        if (m.getIdDetalleAtencion() != null && m.getIdDetalleCompra() != null)
            throw new IllegalArgumentException(
                    "Un movimiento puede vincularse a una atención o a una compra, no a ambas.");
        if (m.getIdDetalleAtencion() != null) {
            if (!detallesAtencion.existsById(m.getIdDetalleAtencion()))
                throw new IllegalArgumentException("El detalle de atención indicado no existe.");
            if (!"SALIDA".equals(m.getTipoMovimiento()))
                throw new IllegalArgumentException(
                        "Un detalle de atención solo puede vincularse a un movimiento de tipo SALIDA.");
        }
        if (m.getIdDetalleCompra() != null) {
            if (!detallesCompra.existsById(m.getIdDetalleCompra()))
                throw new IllegalArgumentException("El detalle de compra indicado no existe.");
            if (!"INGRESO".equals(m.getTipoMovimiento()))
                throw new IllegalArgumentException(
                        "Un detalle de compra solo puede vincularse a un movimiento de tipo INGRESO.");
        }
        if (!"AJUSTE".equals(m.getTipoMovimiento()) && m.getCantidad().signum() < 0)
            throw new IllegalArgumentException("La cantidad debe ser positiva.");
        BigDecimal actual = stock(m.getIdMaterial());
        BigDecimal delta = m.getCantidad();
        if ("SALIDA".equals(m.getTipoMovimiento()))
            delta = delta.negate();
        else if ("AJUSTE".equals(m.getTipoMovimiento()))
            delta = delta.subtract(actual);
        if (actual.add(delta).signum() < 0)
            throw new IllegalArgumentException("Stock insuficiente. El inventario no puede quedar negativo.");
        m.setFechaHora(LocalDateTime.now());
        return movimientos.save(m);
    }

    @Transactional
    public AtencionRequerimiento atender(Long idRequerimiento, Long idUsuario, String observaciones) {
        RequerimientoRepuesto r = requerimientos.findById(idRequerimiento)
                .orElseThrow(() -> new IllegalArgumentException("Requerimiento no encontrado."));
        if (!"PENDIENTE".equals(r.getEstado()) && !"EN_COMPRA".equals(r.getEstado()))
            throw new IllegalArgumentException("El requerimiento no está pendiente de atención.");
        List<DetalleRequerimiento> lineas = detalles.findByIdRequerimiento(idRequerimiento);
        if (lineas.isEmpty())
            throw new IllegalArgumentException("El requerimiento no tiene artículos.");
        AtencionRequerimiento at = new AtencionRequerimiento();
        at.setIdRequerimiento(idRequerimiento);
        at.setIdUsuarioAtiende(idUsuario);
        at.setFechaAtencion(LocalDateTime.now());
        at.setObservaciones(observaciones);
        at.setEstado("PARCIAL");
        at = atenciones.save(at);
        boolean completa = true;
        for (DetalleRequerimiento linea : lineas) {
            Material mat = materiales.bloquearPorId(linea.getIdMaterial())
                    .orElseThrow(() -> new IllegalArgumentException("Artículo no encontrado."));
            BigDecimal yaEntregada = detallesAtencion.totalEntregado(linea.getIdDetalle());
            BigDecimal pendiente = linea.getCantidadSolicitada().subtract(yaEntregada).max(BigDecimal.ZERO);
            BigDecimal disponible = stock(mat.getIdMaterial()).max(BigDecimal.ZERO);
            BigDecimal salida = disponible.min(pendiente);
            DetalleAtencion da = new DetalleAtencion();
            da.setIdAtencion(at.getIdAtencion());
            da.setIdDetalleRequerimiento(linea.getIdDetalle());
            da.setCantidadReservada(salida);
            da.setCantidadEntregada(salida);
            da = detallesAtencion.save(da);
            if (salida.signum() > 0) {
                MovimientoInventario mov = new MovimientoInventario();
                mov.setIdMaterial(mat.getIdMaterial());
                mov.setIdUsuario(idUsuario);
                mov.setIdDetalleAtencion(da.getIdDetalleAtencion());
                mov.setTipoMovimiento("SALIDA");
                mov.setCantidad(salida);
                mov.setFechaHora(LocalDateTime.now());
                mov.setJustificacion("Entrega de requerimiento " + r.getCodigoRequerimiento());
                movimientos.save(mov);
            }
            if (salida.compareTo(pendiente) < 0) {
                completa = false;
                SolicitudCompra sc = new SolicitudCompra();
                sc.setIdRequerimiento(idRequerimiento);
                sc.setIdUsuarioSolicita(idUsuario);
                sc.setFechaSolicitud(LocalDateTime.now());
                sc.setEstado("PENDIENTE");
                sc.setJustificacion("Stock insuficiente para material " + mat.getCodigo() + ": aún pendiente "
                        + pendiente.subtract(salida));
                solicitudesCompra.save(sc);
            }
        }
        at.setEstado(completa ? "COMPLETA" : "PARCIAL");
        atenciones.save(at);
        r.setEstado(completa ? "ATENDIDO" : "EN_COMPRA");
        requerimientos.save(r);
        return at;
    }
}
