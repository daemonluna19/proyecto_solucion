package com.electromatic.api.service;

import com.electromatic.api.model.tecnica.Diagnostico;
import com.electromatic.api.model.recepcion.OrdenServicio;
import com.electromatic.api.model.recepcion.HistorialOrden;

import com.electromatic.api.repository.tecnica.DiagnosticoRepository;
import com.electromatic.api.repository.recepcion.OrdenServicioRepository;
import com.electromatic.api.repository.recepcion.HistorialOrdenRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class DiagnosticoService {

        private final DiagnosticoRepository diagnosticos;
        private final OrdenServicioRepository ordenes;
        private final HistorialOrdenRepository historial;

        public DiagnosticoService(
                        DiagnosticoRepository diagnosticos,
                        OrdenServicioRepository ordenes,
                        HistorialOrdenRepository historial) {

                this.diagnosticos = diagnosticos;
                this.ordenes = ordenes;
                this.historial = historial;
        }

        public List<Diagnostico> listar() {
                return diagnosticos.findAll();
        }

        public Diagnostico obtenerPorOrden(Long idOrden) {

                return diagnosticos
                                .findFirstByIdOrdenServicioOrderByIdDiagnosticoDesc(
                                                idOrden)
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "La orden todavía no tiene diagnóstico."));
        }

        @Transactional
        public Diagnostico registrar(Diagnostico diagnostico) {

                if (diagnostico.getIdOrdenServicio() == null) {
                        throw new IllegalArgumentException(
                                        "La orden de servicio es obligatoria.");
                }

                if (diagnostico.getIdUsuarioTecnico() == null) {
                        throw new IllegalArgumentException(
                                        "No se pudo identificar al técnico.");
                }

                OrdenServicio orden = ordenes
                                .findById(diagnostico.getIdOrdenServicio())
                                .orElseThrow(() -> new IllegalArgumentException(
                                                "Orden de servicio no encontrada."));

                if (!Short.valueOf((short) 1)
                                .equals(orden.getIdEstadoOrden())) {

                        throw new IllegalArgumentException(
                                        "Solo se pueden diagnosticar órdenes recepcionadas.");
                }

                if (diagnosticos.existsByIdOrdenServicio(
                                orden.getIdOrdenServicio())) {

                        throw new IllegalArgumentException(
                                        "La orden ya cuenta con un diagnóstico.");
                }

                if (diagnostico.getSintomas() == null ||
                                diagnostico.getSintomas().isBlank()) {

                        throw new IllegalArgumentException(
                                        "Los síntomas son obligatorios.");
                }

                String clasificacion = diagnostico.getClasificacionMantenimiento();

                if (clasificacion == null ||
                                !List.of("PREVENTIVO", "CORRECTIVO")
                                                .contains(clasificacion)) {

                        throw new IllegalArgumentException(
                                        "La clasificación debe ser PREVENTIVO o CORRECTIVO.");
                }

                diagnostico.setIdDiagnostico(null);
                diagnostico.setFechaRegistro(LocalDateTime.now());

                Diagnostico guardado = diagnosticos.save(diagnostico);

                Short estadoAnterior = orden.getIdEstadoOrden();

                orden.setIdEstadoOrden((short) 2);

                ordenes.save(orden);

                HistorialOrden registro = new HistorialOrden();

                registro.setIdOrdenServicio(
                                orden.getIdOrdenServicio());

                registro.setIdUsuario(
                                diagnostico.getIdUsuarioTecnico());

                registro.setFechaHora(LocalDateTime.now());
                registro.setAccion("DIAGNOSTICO_REGISTRADO");
                registro.setIdEstadoAnterior(estadoAnterior);
                registro.setIdEstadoNuevo((short) 2);

                registro.setDetalle(
                                "Diagnóstico registrado. Clasificación: "
                                                + clasificacion);

                historial.save(registro);

                return guardado;
        }
}