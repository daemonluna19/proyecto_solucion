
import {
  Component,
  inject,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  FormsModule,
  Validators
} from '@angular/forms';

import { RouterLink } from '@angular/router';
import { finalize, timeout } from 'rxjs';

import { ClienteService } from '../../services/cliente.service';

import {
  EquipoService,
  Equipo,
  TipoEquipo
} from '../../services/equipo.service';

import {
  RecepcionService,
  OrdenRecepcion,
  HistorialOrden
} from '../../services/recepcion.service';

interface ClienteRecepcion {

  idCliente: number;
  estado: string;
  nombreRazonSocial: string;
  tipoCliente?: string;
  documento?: string;
  correo?: string;
  direccion?: string;
  telefono?: string;

  nombres?: string;
  apellidos?: string;
  nombre?: string;
  apellido?: string;
  razonSocial?: string;
  numeroDocumento?: string;
  dni?: string;
  ruc?: string;

}

@Component({
  selector: 'app-recepcion',
  standalone: true,

  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterLink
  ],

  templateUrl: './recepcion.html',
  styleUrl: './recepcion.css'
})

export class Recepcion implements OnInit {

  private readonly fb = inject(FormBuilder);
private readonly cdr = inject(ChangeDetectorRef);
  private readonly clienteService =
    inject(ClienteService);

  private readonly equipoService =
    inject(EquipoService);

  private readonly recepcionService =
    inject(RecepcionService);

  // ==========================================
  // VARIABLES DE CONTROL
  // ==========================================

  vistaActual: 'listado' | 'formulario' | 'detalle' =
    'listado';

  cargando = false;
  cargandoEquipos = false;
  cargandoHistorial = false;
  guardando = false;
  guardandoEquipo = false;

  mensaje = '';
  exito = false;

  busquedaCliente = '';
  busquedaOrden = '';
  filtroEstado = '';

  mostrarNuevoEquipo = false;

  // ==========================================
  // DATOS DEL SERVIDOR
  // ==========================================

  clientes: ClienteRecepcion[] = [];

  equipos: Equipo[] = [];

  equiposCliente: Equipo[] = [];

  tiposEquipo: TipoEquipo[] = [];

  ordenesServidor: OrdenRecepcion[] = [];

  historialServidor: HistorialOrden[] = [];

  clienteSeleccionado: ClienteRecepcion | null = null;

  ordenActual: OrdenRecepcion | null = null;

  private readonly estadosActivos = [
    1, 2, 3, 4, 5, 6
  ];

  readonly estados = [
    { id: 1, nombre: 'Recepcionada' },
    { id: 2, nombre: 'En diagnóstico' },
    { id: 3, nombre: 'En mantenimiento' },
    { id: 4, nombre: 'Espera de repuesto' },
    { id: 5, nombre: 'En calidad' },
    { id: 6, nombre: 'Lista para entrega' },
    { id: 7, nombre: 'Entregada' },
    { id: 8, nombre: 'Cancelada' }
  ];

  // ==========================================
  // FORMULARIO DE RECEPCIÓN
  // ==========================================

  recepcionForm = this.fb.group({

    idEquipo: this.fb.control<number | null>(
      null,
      Validators.required
    ),

    condicionFisica: [
      '',
      Validators.required
    ],

    danosVisibles: [
      'Sin daños visibles'
    ],

    accesorios: ['']

  });

  // ==========================================
  // FORMULARIO DE NUEVO EQUIPO
  // ==========================================

  equipoForm = this.fb.group({

    idTipoEquipo: this.fb.control<number | null>(
      null,
      Validators.required
    ),

    marca: [
      '',
      [
        Validators.required,
        Validators.maxLength(60)
      ]
    ],

    modelo: [
      '',
      [
        Validators.required,
        Validators.maxLength(80)
      ]
    ],

    numeroSerie: [
      '',
      Validators.maxLength(80)
    ],

    descripcion: [
      '',
      Validators.maxLength(250)
    ]

  });

  // ==========================================
  // INICIALIZACIÓN
  // ==========================================

  ngOnInit(): void {

    this.cargarDatos();

  }
nombreAccion(accion: string): string {

  const acciones: Record<string, string> = {

    ORDEN_CREADA: 'Orden creada',

    ORDEN_CANCELADA: 'Orden cancelada',

    CAMBIO_ESTADO: 'Cambio de estado',

    DIAGNOSTICO_REGISTRADO: 'Diagnóstico registrado',

    MANTENIMIENTO_INICIADO: 'Mantenimiento iniciado',

    MANTENIMIENTO_FINALIZADO: 'Mantenimiento finalizado',

    ORDEN_ENTREGADA: 'Orden entregada'

  };

  return acciones[accion] ||
    accion.replace(/_/g, ' ');

}
 cargarDatos(): void {

  this.cargando = true;
  this.mensaje = '';

  // CARGAR ÓRDENES

  this.recepcionService.listarOrdenes()
    .pipe(
      timeout(15000),
      finalize(() => {
        this.cargando = false;
        this.cdr.markForCheck();
      })
    )
    .subscribe({

      next: (ordenes) => {

        console.log('Órdenes recibidas:', ordenes);

        this.ordenesServidor = [...ordenes].sort(
          (a, b) =>
            b.idOrdenServicio - a.idOrdenServicio
        );

        this.cdr.markForCheck();

      },

      error: (error) => {

        console.error('Error al cargar órdenes:', error);
console.table(this.clientes);

console.log(
  'Cliente 26:',
  (this.clientes as ClienteRecepcion[]).find(
    c => Number(c.idCliente) === 26
  )
);
        this.mostrarMensaje(
          'No se pudieron cargar las órdenes de servicio.',
          false
        );

        this.cdr.markForCheck();

      }

    });
    

  // CARGAR CLIENTES

  this.clienteService.listar()
    .pipe(timeout(15000))
    .subscribe({

      next: (clientes) => {

        console.log('Clientes recibidos:', clientes);

        this.clientes = clientes as ClienteRecepcion[];

        this.cdr.markForCheck();

      },

      error: (error) => {

        console.error('Error al cargar clientes:', error);

        this.mostrarMensaje(
          'No se pudieron cargar los clientes.',
          false
        );

        this.cdr.markForCheck();

      }

    });

  // CARGAR EQUIPOS

  this.equipoService.listar()
    .pipe(timeout(15000))
    .subscribe({

      next: (equipos) => {

        console.log('Equipos recibidos:', equipos);

        this.equipos = equipos;

        this.cdr.markForCheck();

      },

      error: (error) => {

        console.error('Error al cargar equipos:', error);

        this.mostrarMensaje(
          'No se pudieron cargar los equipos.',
          false
        );

        this.cdr.markForCheck();

      }

    });

  // CARGAR TIPOS DE EQUIPO

  this.equipoService.listarTipos()
    .pipe(timeout(15000))
    .subscribe({

      next: (tipos) => {

        console.log('Tipos de equipo recibidos:', tipos);

        this.tiposEquipo = tipos;

        this.cdr.markForCheck();

      },

      error: (error) => {

        console.error('Error al cargar tipos:', error);

        this.mostrarMensaje(
          'No se pudieron cargar los tipos de equipo.',
          false
        );

        this.cdr.markForCheck();

      }

    });



  }

  // ==========================================
  // ESTADÍSTICAS
  // ==========================================

  get totalOrdenes(): number {

    return this.ordenesServidor.length;

  }

  get ordenesRecepcionadas(): number {

    return this.ordenesServidor.filter(
      o => o.idEstadoOrden === 1
    ).length;

  }

  get ordenesEnProceso(): number {

    return this.ordenesServidor.filter(
      o => [2, 3, 4, 5, 6].includes(
        o.idEstadoOrden
      )
    ).length;

  }

  get ordenesEntregadas(): number {

    return this.ordenesServidor.filter(
      o => o.idEstadoOrden === 7
    ).length;

  }

  // ==========================================
  // BUSCADOR DE CLIENTES
  // ==========================================

  get clientesFiltrados(): ClienteRecepcion[] {

    const termino = this.normalizar(
      this.busquedaCliente
    );

    if (!termino) {
      return [];
    }

    return this.clientes
      .filter(cliente => {

        const texto = this.normalizar(
          `${this.nombreCliente(cliente)}
           ${this.documentoCliente(cliente)}`
        );

        return texto.includes(termino);

      })
      .slice(0, 10);

  }

  nombreCliente(cliente: ClienteRecepcion): string {

  return cliente.nombreRazonSocial?.trim() ||
    cliente.razonSocial ||
    [
      cliente.nombres || cliente.nombre,
      cliente.apellidos || cliente.apellido
    ]
    .filter(Boolean)
    .join(' ') ||
    `Cliente #${cliente.idCliente}`;

  }

  documentoCliente(cliente: ClienteRecepcion): string {

    return cliente.numeroDocumento ||
      cliente.documento ||
      cliente.dni ||
      cliente.ruc ||
      '';

  }

  seleccionarCliente(cliente: ClienteRecepcion): void {

    if (this.guardando || this.guardandoEquipo) {
      return;
    }

    if (cliente.estado !== 'ACTIVO') {

      this.mostrarMensaje(
        'No se puede seleccionar un cliente inactivo.',
        false
      );

      return;

    }

    this.mensaje = '';

    this.clienteSeleccionado = cliente;

    this.busquedaCliente = '';

    this.equiposCliente = [];

    this.recepcionForm.controls.idEquipo.reset();

    this.equipoForm.reset();

    this.mostrarNuevoEquipo = false;

    this.cargarEquiposCliente(cliente.idCliente);

  }

  cambiarCliente(): void {

    if (this.guardando || this.guardandoEquipo) {
      return;
    }

    this.clienteSeleccionado = null;

    this.busquedaCliente = '';

    this.equiposCliente = [];

    this.cargandoEquipos = false;

    this.mostrarNuevoEquipo = false;

    this.recepcionForm.controls.idEquipo.reset();

    this.equipoForm.reset();

  }

  // ==========================================
  // EQUIPOS DEL CLIENTE
  // ==========================================

  cargarEquiposCliente(idCliente: number): void {

    this.cargandoEquipos = true;

    this.equipoService
      .listarPorCliente(idCliente)
      .subscribe({

        next: (equipos) => {

          if (
            this.clienteSeleccionado?.idCliente
            !== idCliente
          ) {
            return;
          }

          this.equiposCliente = equipos;

          this.cargandoEquipos = false;

        },

        error: (error) => {

          if (
            this.clienteSeleccionado?.idCliente
            !== idCliente
          ) {
            return;
          }

          this.cargandoEquipos = false;

          this.mostrarMensaje(
            this.obtenerError(
              error,
              'No se pudieron cargar los equipos.'
            ),
            false
          );

        }

      });

  }

  equipoTieneOrdenActiva(
    idEquipo: number | undefined
  ): boolean {

    return this.ordenesServidor.some(
      orden =>
        orden.idEquipo === idEquipo &&
        this.estadosActivos.includes(
          orden.idEstadoOrden
        )
    );

  }

  get equipoSeleccionado(): Equipo | undefined {

    return this.equiposCliente.find(
      equipo =>
        equipo.idEquipo ===
        this.recepcionForm.controls.idEquipo.value
    );

  }

  nombreTipoEquipo(idTipoEquipo: number): string {

    return this.tiposEquipo.find(
      tipo => tipo.idTipoEquipo === idTipoEquipo
    )?.nombre || 'Equipo';

  }

  // ==========================================
  // REGISTRAR NUEVO EQUIPO
  // ==========================================

  abrirNuevoEquipo(): void {

    if (!this.clienteSeleccionado) {
      return;
    }

    this.mensaje = '';

    this.mostrarNuevoEquipo = true;

    this.recepcionForm.controls.idEquipo.reset();

    this.equipoForm.reset();

  }

  cancelarNuevoEquipo(): void {

    this.mostrarNuevoEquipo = false;

    this.equipoForm.reset();

  }

  guardarNuevoEquipo(): void {

    if (
      this.guardandoEquipo ||
      !this.clienteSeleccionado
    ) {
      return;
    }

    this.equipoForm.markAllAsTouched();

    const datos = this.equipoForm.getRawValue();

    if (
      this.equipoForm.invalid ||
      !datos.marca?.trim() ||
      !datos.modelo?.trim() ||
      datos.idTipoEquipo === null
    ) {

      this.mostrarMensaje(
        'Completa los campos obligatorios del equipo.',
        false
      );

      return;

    }

    const equipo: Equipo = {

      idCliente:
        this.clienteSeleccionado.idCliente,

      idTipoEquipo:
        datos.idTipoEquipo,

      marca:
        datos.marca.trim(),

      modelo:
        datos.modelo.trim(),

      numeroSerie:
        datos.numeroSerie?.trim() || undefined,

      descripcion:
        datos.descripcion?.trim() || undefined

    };

    this.guardandoEquipo = true;

    this.mensaje = '';

    this.equipoService.registrar(equipo)
      .pipe(
        finalize(() => this.guardandoEquipo = false)
      )
      .subscribe({

        next: (nuevoEquipo) => {

          this.equiposCliente = [
            ...this.equiposCliente,
            nuevoEquipo
          ];

          this.equipos = [
            ...this.equipos,
            nuevoEquipo
          ];

          this.recepcionForm.controls.idEquipo
            .setValue(
              nuevoEquipo.idEquipo ?? null
            );

          this.mostrarNuevoEquipo = false;

          this.equipoForm.reset();

          this.mostrarMensaje(
            'Equipo registrado correctamente.',
            true
          );

        },

        error: (error) => {

          this.mostrarMensaje(
            this.obtenerError(
              error,
              'No se pudo registrar el equipo.'
            ),
            false
          );

        }

      });

  }

  // ==========================================
  // REGISTRAR ORDEN DE SERVICIO
  // ==========================================

  guardarOrden(): void {

    if (
      this.guardando ||
      this.guardandoEquipo ||
      this.mostrarNuevoEquipo
    ) {
      return;
    }

    this.recepcionForm.markAllAsTouched();

    const datos = this.recepcionForm.getRawValue();

    if (!this.clienteSeleccionado) {

      this.mostrarMensaje(
        'Selecciona un cliente.',
        false
      );

      return;

    }

    if (
      this.recepcionForm.invalid ||
      !datos.condicionFisica?.trim() ||
      datos.idEquipo === null
    ) {

      this.mostrarMensaje(
        'Selecciona un equipo y completa la inspección.',
        false
      );

      return;

    }

    if (!this.equipoSeleccionado) {

      this.mostrarMensaje(
        'El equipo seleccionado no pertenece al cliente.',
        false
      );

      return;

    }

    if (this.equipoTieneOrdenActiva(datos.idEquipo)) {

      this.mostrarMensaje(
        'El equipo ya tiene una orden activa.',
        false
      );

      return;

    }

    this.guardando = true;

    this.mensaje = '';

    this.recepcionService.crearOrden({

      idCliente:
        this.clienteSeleccionado.idCliente,

      idEquipo:
        datos.idEquipo,

      condicionFisica:
        datos.condicionFisica.trim(),

      danosVisibles:
        datos.danosVisibles?.trim() ||
        'Sin daños visibles',

      accesorios:
        datos.accesorios?.trim() || ''

    })
    .pipe(
      finalize(() => this.guardando = false)
    )
    .subscribe({

      next: (orden) => {

        this.ordenesServidor = [

          orden,

          ...this.ordenesServidor.filter(
            o => o.idOrdenServicio !==
              orden.idOrdenServicio
          )

        ];

        this.verDetalle(orden);

        this.mostrarMensaje(
          'Orden de servicio registrada correctamente.',
          true
        );

      },

      error: (error) => {

        this.mostrarMensaje(
          this.obtenerError(
            error,
            error.status === 409
              ? 'El equipo tiene una orden activa o existe un conflicto de registro.'
              : 'No se pudo registrar la orden.'
          ),
          false
        );

        if (error.status === 409) {
          this.actualizarOrdenes();
        }

      }

    });

  }

  actualizarOrdenes(): void {

    this.recepcionService.listarOrdenes()
      .subscribe({

        next: ordenes => {

          this.ordenesServidor =
            [...ordenes].sort(
              (a, b) =>
                b.idOrdenServicio -
                a.idOrdenServicio
            );

        },

        error: () => {

          // El backend volverá a validar
          // cualquier intento de registro.

        }

      });

  }

  // ==========================================
  // LISTADO Y FILTROS
  // ==========================================

  get ordenesFiltradas(): OrdenRecepcion[] {

    const termino = this.normalizar(
      this.busquedaOrden
    );

    return this.ordenesServidor.filter(orden => {

      const texto = this.normalizar(
        `${orden.idOrdenServicio}
         ${orden.codigoSeguimiento}
         ${this.obtenerNombreCliente(orden.idCliente)}
         ${this.obtenerNombreEquipo(orden.idEquipo)}`
      );

      const coincideBusqueda =
        !termino || texto.includes(termino);

      const coincideEstado =
        !this.filtroEstado ||
        orden.idEstadoOrden ===
          Number(this.filtroEstado);

      return coincideBusqueda && coincideEstado;

    });

  }

 obtenerNombreCliente(idCliente: number): string {

  const cliente = this.clientes.find(
    c => Number(c.idCliente) === Number(idCliente)
  );

  return cliente
    ? this.nombreCliente(cliente)
    : `Cliente #${idCliente}`;

}

  obtenerNombreEquipo(idEquipo: number): string {

    const equipo = this.equipos.find(
      e => e.idEquipo === idEquipo
    );

    return equipo
      ? `${equipo.marca} ${equipo.modelo}`
      : `Equipo #${idEquipo}`;

  }

  obtenerEstado(idEstado: number): string {

    return this.estados.find(
      estado => estado.id === idEstado
    )?.nombre || 'Desconocido';

  }

  // ==========================================
  // DETALLE E HISTORIAL
  // ==========================================

  verDetalle(orden: OrdenRecepcion): void {

    this.mensaje = '';

    this.ordenActual = orden;

    this.historialServidor = [];

    this.vistaActual = 'detalle';

    this.cargarHistorialOrden(
      orden.idOrdenServicio
    );

  }

 cargarHistorialOrden(id: number): void {

  this.cargandoHistorial = true;
  this.historialServidor = [];

  this.cdr.markForCheck();

  this.recepcionService.historialOrden(id)
    .pipe(
      timeout(15000),
      finalize(() => {

        if (this.ordenActual?.idOrdenServicio === id) {

          this.cargandoHistorial = false;
          this.cdr.markForCheck();

        }

      })
    )
    .subscribe({

      next: (historial) => {

        console.log('Historial recibido:', historial);

        if (this.ordenActual?.idOrdenServicio !== id) {
          return;
        }

        this.historialServidor = [...historial];

        this.cdr.markForCheck();

      },

      error: (error) => {

        console.error('Error al cargar historial:', error);

        if (this.ordenActual?.idOrdenServicio !== id) {
          return;
        }

        this.historialServidor = [];

        this.mostrarMensaje(
          this.obtenerError(
            error,
            'No se pudo consultar el historial.'
          ),
          false
        );

        this.cdr.markForCheck();

      }

    });


  }

  // ==========================================
  // NAVEGACIÓN ENTRE VISTAS
  // ==========================================

  mostrarFormulario(): void {

    this.mensaje = '';

    this.clienteSeleccionado = null;

    this.ordenActual = null;

    this.equiposCliente = [];

    this.busquedaCliente = '';

    this.mostrarNuevoEquipo = false;

    this.cargandoEquipos = false;

    this.recepcionForm.reset({

      idEquipo: null,
      condicionFisica: '',
      danosVisibles: 'Sin daños visibles',
      accesorios: ''

    });

    this.equipoForm.reset();

    this.vistaActual = 'formulario';

    this.actualizarOrdenes();

  }

  mostrarListado(): void {

    if (this.guardando || this.guardandoEquipo) {
      return;
    }

    this.mensaje = '';

    this.ordenActual = null;

    this.vistaActual = 'listado';

    this.cargarDatos();

  }

  // ==========================================
  // UTILIDADES
  // ==========================================

 mostrarMensaje(
  mensaje: string,
  exito: boolean
): void {

  this.mensaje = mensaje;
  this.exito = exito;

  this.cdr.markForCheck();

}

  private normalizar(texto: string): string {

    return texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  }

  private obtenerError(
    error: any,
    mensajeDefecto: string
  ): string {

    return error?.error?.message ||
      error?.error?.mensaje ||
      error?.error?.detail ||
      mensajeDefecto;

  }

}
