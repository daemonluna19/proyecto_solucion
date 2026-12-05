import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  FormsModule,
  Validators
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  Cliente,
  ClienteService
} from '../../services/cliente.service';

import { finalize, timeout } from 'rxjs/operators';
@Component({
  selector: 'app-cliente',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './cliente.html',
  styleUrl: './cliente.css'
})
export class ClienteFormComponent implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly clienteService = inject(ClienteService);

  clientesServidor: Cliente[] = [];
  clienteActual: Cliente | null = null;

vistaActual:
  | 'listado'
  | 'formulario'
  | 'detalle'
  | 'eliminar'
  | 'eliminarDefinitivo' = 'listado';
  modoEdicion = false;
  guardando = false;
  cargando = false;
  exito = false;

  mensaje = '';
  busqueda = '';
  filtroEstado = 'TODOS';

  formulario = this.fb.nonNullable.group({
    tipoCliente: ['PERSONA' as 'PERSONA' | 'EMPRESA', Validators.required],
    nombreRazonSocial: ['', Validators.required],
    documento: ['', Validators.required],
    correo: ['', [
      Validators.required,
      Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u)
    ]],
    telefono: ['', Validators.required],
    direccion: ['']
  });

  ngOnInit(): void {
    this.cargarClientes();
  }

  // ==========================================
  // ESTADÍSTICAS
  // ==========================================

  get totalClientes(): number {
    return this.clientesServidor.length;
  }

  get clientesActivos(): number {
    return this.clientesServidor.filter(
      c => c.estado === 'ACTIVO'
    ).length;
  }

  get clientesInactivos(): number {
    return this.clientesServidor.filter(
      c => c.estado === 'INACTIVO'
    ).length;
  }

  // ==========================================
  // BUSCADOR Y FILTROS
  // ==========================================

  get clientesFiltrados(): Cliente[] {

    const texto = this.busqueda.trim().toLowerCase();

    return this.clientesServidor.filter(cliente => {

      const nombre = (
        cliente.nombreRazonSocial ?? ''
      ).toLowerCase();

      const documento = (
        cliente.documento ?? ''
      ).toLowerCase();

      const correo = (
        cliente.correo ?? ''
      ).toLowerCase();

      const telefono = cliente.telefono ?? '';

      const coincideBusqueda =
        nombre.includes(texto) ||
        documento.includes(texto) ||
        correo.includes(texto) ||
        telefono.includes(texto);

      const coincideEstado =
        this.filtroEstado === 'TODOS' ||
        cliente.estado === this.filtroEstado;

      return coincideBusqueda && coincideEstado;
    });
  }

  // ==========================================
  // LISTAR CLIENTES
  // ==========================================
// ==========================================
// REACTIVAR CLIENTE
// ==========================================

reactivarCliente(): void {

  const id = this.clienteActual?.idCliente;

  if (!id || this.guardando) return;

  this.guardando = true;
  this.mensaje = '';
  this.exito = false;

  this.clienteService.reactivar(id).pipe(

    finalize(() => {
      this.guardando = false;
      this.changeDetector.markForCheck();
    })

  ).subscribe({

    next: cliente => {

      this.clienteActual = cliente;

      this.exito = true;

      this.mensaje =
        'Cliente reactivado correctamente.';

      this.vistaActual = 'detalle';

      this.cargarClientes();

    },

    error: error => {

      this.mostrarError(
        'No se pudo reactivar el cliente.',
        error
      );

    }

  });

}
  private cargarClientes(): void {

    this.cargando = true;

    this.clienteService.listar().pipe(
      finalize(() => {
        this.cargando = false;
        this.changeDetector.markForCheck();
      })
    ).subscribe({

      next: clientes => {
        this.clientesServidor = clientes;
      },

      error: error => {
        this.mostrarError(
          'No se pudieron cargar los clientes.',
          error
        );
      }
    });
  }

  // ==========================================
  // NAVEGACIÓN ENTRE VISTAS
  // ==========================================
// ==========================================
// CONFIRMAR ELIMINACIÓN DEFINITIVA
// ==========================================

confirmarEliminacionDefinitiva(): void {

  if (!this.clienteActual?.idCliente || this.guardando) return;

  this.mensaje = '';
  this.exito = false;

  this.vistaActual = 'eliminarDefinitivo';

}
  mostrarListado(): void {

    this.vistaActual = 'listado';
    this.modoEdicion = false;
    this.clienteActual = null;
    this.mensaje = '';

    this.formulario.reset();

    this.cargarClientes();
  }
// ==========================================
// ELIMINAR CLIENTE DEFINITIVAMENTE
// ==========================================

eliminarClienteDefinitivamente(): void {

  const id = this.clienteActual?.idCliente;

  if (!id || this.guardando) return;

  this.guardando = true;
  this.mensaje = '';
  this.exito = false;

  this.clienteService.eliminar(id).pipe(

    finalize(() => {
      this.guardando = false;
      this.changeDetector.markForCheck();
    })

  ).subscribe({

    next: () => {

      this.clienteActual = null;

      this.vistaActual = 'listado';

      this.exito = true;

      this.mensaje =
        'Cliente eliminado definitivamente.';

      this.cargarClientes();

    },

    error: error => {

      this.mostrarError(
        'No se pudo eliminar el cliente.',
        error
      );

    }

  });

}
  mostrarFormulario(): void {

    this.vistaActual = 'formulario';
    this.modoEdicion = false;
    this.clienteActual = null;
    this.mensaje = '';
    this.exito = false;

    this.formulario.reset({
      tipoCliente: 'PERSONA'
    });
  }

  verDetalle(cliente: Cliente): void {

    this.clienteActual = cliente;
    this.vistaActual = 'detalle';
    this.mensaje = '';
    this.exito = false;
  }

  // ==========================================
  // REGISTRAR O ACTUALIZAR CLIENTE
  // ==========================================

  registrar(): void {

    // Evitar múltiples solicitudes simultáneas
    if (this.guardando) return;

    this.mensaje = '';
    this.exito = false;

    if (this.formulario.invalid) {

      this.formulario.markAllAsTouched();

      this.mensaje =
        'Completa correctamente los campos obligatorios.';

      return;
    }

    const value = this.formulario.getRawValue();

    const cliente: Cliente = {
      tipoCliente: value.tipoCliente,
      nombreRazonSocial: value.nombreRazonSocial.trim(),
      documento: value.documento.trim(),
      correo: value.correo.trim(),
      telefono: value.telefono.trim(),
      direccion: value.direccion.trim()
    };

    if (this.modoEdicion) {
      this.actualizarCliente(cliente);
      return;
    }

    // Validación preventiva en frontend
    const existe = this.clientesServidor.some(
      c => c.documento === cliente.documento
    );

    if (existe) {

      this.mensaje =
        'Ya existe un cliente registrado con este documento.';

      return;
    }

    this.guardando = true;

    this.clienteService.crearCliente(cliente).pipe(

      timeout({ first: 15000 }),

      finalize(() => {
        this.guardando = false;
        this.changeDetector.markForCheck();
      })

    ).subscribe({

      next: clienteRegistrado => {

        this.clienteActual = clienteRegistrado;

        this.exito = true;

        this.mensaje =
          'Cliente registrado correctamente.';

        this.vistaActual = 'detalle';

        this.formulario.reset();

        this.cargarClientes();
      },

      error: error => {

        this.mostrarError(
          'No se pudo registrar el cliente.',
          error
        );
      }
    });
  }

  // ==========================================
  // EDITAR CLIENTE
  // ==========================================

  editarCliente(): void {

    if (!this.clienteActual?.idCliente) return;

    this.modoEdicion = true;
    this.vistaActual = 'formulario';
    this.mensaje = '';
    this.exito = false;

    this.formulario.patchValue({

      tipoCliente:
        this.clienteActual.tipoCliente ?? 'PERSONA',

      nombreRazonSocial:
        this.clienteActual.nombreRazonSocial ?? '',

      documento:
        this.clienteActual.documento ?? '',

      correo:
        this.clienteActual.correo ?? '',

      telefono:
        this.clienteActual.telefono ?? '',

      direccion:
        this.clienteActual.direccion ?? ''
    });
  }

  private actualizarCliente(cliente: Cliente): void {

    const id = this.clienteActual?.idCliente;

    if (!id || this.guardando) return;

    this.guardando = true;

    this.clienteService.actualizarCliente(id, cliente).pipe(

      finalize(() => {
        this.guardando = false;
        this.changeDetector.markForCheck();
      })

    ).subscribe({

      next: clienteActualizado => {

        this.clienteActual = clienteActualizado;

        this.exito = true;

        this.mensaje =
          'Datos del cliente actualizados correctamente.';

        this.vistaActual = 'detalle';

        this.modoEdicion = false;

        this.cargarClientes();
      },

      error: error => {

        this.mostrarError(
          'No se pudo actualizar el cliente.',
          error
        );
      }
    });
  }

  // ==========================================
  // DESACTIVAR CLIENTE
  // ==========================================
// REACTIVAR CLIENTE



  confirmarEliminacion(): void {

    this.mensaje = '';
    this.vistaActual = 'eliminar';
  }

  cancelarEliminacion(): void {

    this.mensaje = '';
    this.vistaActual = 'detalle';
  }

  desactivarCliente(): void {

    const id = this.clienteActual?.idCliente;

    if (!id || this.guardando) return;

    this.guardando = true;

    this.clienteService.desactivar(id).pipe(

      finalize(() => {
        this.guardando = false;
        this.changeDetector.markForCheck();
      })

    ).subscribe({

      next: cliente => {

        this.clienteActual = cliente;

        this.exito = true;

        this.mensaje =
          'Cliente desactivado correctamente.';

        this.vistaActual = 'listado';

        this.clienteActual = null;

        this.cargarClientes();
      },

      error: error => {

        this.mostrarError(
          'No se pudo desactivar el cliente.',
          error
        );
      }
    });
  }

  // ==========================================
  // MANEJO DE ERRORES
  // ==========================================

  private mostrarError(contexto: string, error: any): void {

    console.error(contexto, error);

    const detalle =
      error.name === 'TimeoutError'
        ? 'El backend no respondió en 15 segundos.'
        : error.error?.mensaje ??
          error.error?.message ??
          error.message ??
          'Error de conexión con el backend.';

    this.mensaje = `${contexto} ${detalle}`;

    this.exito = false;

    this.changeDetector.markForCheck();
  }
}