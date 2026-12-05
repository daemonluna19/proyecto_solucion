import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { ElectromaticApiService, OrdenServicioApi } from '../../services/electromatic-api.service';
import {
  TecnicoService,
  Diagnostico,
  Mantenimiento,
  Requerimiento,
  Material,
} from '../../services/tecnico.service';
@Component({
  selector: 'app-tecnico',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './tecnico.html',
  styleUrls: ['./tecnico.css'],
})
export class Tecnico implements OnInit {
  private api = inject(ElectromaticApiService);
  private tecnico = inject(TecnicoService);
  private fb = inject(FormBuilder);
  private cd = inject(ChangeDetectorRef);
  ordenes: OrdenServicioApi[] = [];
  clientes: any[] = [];
  equipos: any[] = [];
  diagnosticos: Diagnostico[] = [];
  mantenimientos: Mantenimiento[] = [];
  requerimientos: Requerimiento[] = [];
  materiales: Material[] = [];
  historial: any[] = [];
  seleccion: number | null = null;
  vista = 'ordenes';
  tab = 'diagnostico';
  busqueda = '';
  filtro = 0;
  ocupado = false;
  error = '';
  mensaje = '';
  historialCargando = false;
  historialError = '';
  stock: number | null = null;
  stockSolicitud = 0;
  cargados = new Set<string>();
  erroresCarga: Record<string, string> = {};
  estados = [
    '',
    'Recepcionada',
    'En diagnóstico',
    'En mantenimiento',
    'Espera repuesto',
    'En calidad',
    'Lista entrega',
    'Entregada',
    'Cancelada',
  ];
  diagnosticoForm = this.fb.nonNullable.group({
    sintomas: ['', Validators.required],
    causaProbable: [''],
    observaciones: [''],
    recomendaciones: [''],
    clasificacionMantenimiento: ['PREVENTIVO' as 'PREVENTIVO' | 'CORRECTIVO', Validators.required],
    alcance: ['', Validators.maxLength(250)],
  });
  requerimientoForm = this.fb.nonNullable.group({
    idMaterial: [0, Validators.min(1)],
    cantidad: [1, Validators.min(0.01)],
    prioridad: ['MEDIA', Validators.required],
    justificacionTecnica: ['', Validators.required],
  });
  pruebaForm = this.fb.nonNullable.group({
    resultado: ['APROBADA' as 'APROBADA' | 'FALLIDA', Validators.required],
    observaciones: [''],
  });
  ngOnInit(): void {
    this.cargar();

    this.requerimientoForm.controls.idMaterial.valueChanges.subscribe((id) => {
      this.consultarStock(Number(id));
    });
  }
  private leer<T>(clave: string, fuente: Observable<T>, asignar: (v: T) => void) {
    this.cargados.delete(clave);
    delete this.erroresCarga[clave];

    fuente.subscribe({
      next: (v) => {
        console.log(`[${clave}] Datos recibidos:`, v);

        asignar(v);
        this.cargados.add(clave);
        this.cd.markForCheck();
      },

      error: (e) => {
        console.error(`[${clave}] Error:`, e);

        this.erroresCarga[clave] = this.textoError(e);
        this.cd.markForCheck();
      },
    });
  }
  cargar() {
    this.leer('órdenes', this.api.ordenes(), (v) => (this.ordenes = v));
    this.leer('clientes', this.api.clientes(), (v) => (this.clientes = v as any[]));
    this.leer('equipos', this.api.equipos(), (v) => (this.equipos = v as any[]));
    this.leer('diagnósticos', this.tecnico.listarDiagnosticos(), (v) => (this.diagnosticos = v));
    this.leer(
      'mantenimientos',
      this.tecnico.listarMantenimientos(),
      (v) => (this.mantenimientos = v),
    );
    this.leer(
      'requerimientos',
      this.tecnico.listarRequerimientos(),
      (v) => (this.requerimientos = v),
    );
    this.leer('materiales', this.tecnico.listarMateriales(), (v) => {
      console.log('Materiales recibidos:', v);
      this.materiales = v;
    });
  }
  get fallos() {
    return Object.entries(this.erroresCarga);
  }
  nombreCliente(id: number) {
    return (
      this.clientes.find((c) => Number(c.idCliente) === Number(id))?.nombreRazonSocial ||
      `Cliente #${id}`
    );
  }
  nombreEquipo(id: number) {
    const e = this.equipos.find((x) => Number(x.idEquipo) === Number(id));
    return e ? [e.marca, e.modelo].filter(Boolean).join(' ') || `Equipo #${id}` : `Equipo #${id}`;
  }
  estado(id?: number) {
    return this.estados[id ?? 0] || 'Desconocido';
  }
  contar(...estados: number[]) {
    return this.ordenes.filter((o) => estados.includes(o.idEstadoOrden ?? 0)).length;
  }
  get filtradas() {
    const q = this.busqueda.trim().toLowerCase();
    return this.ordenes
      .filter(
        (o) =>
          (!this.filtro || o.idEstadoOrden === this.filtro) &&
          [
            o.idOrdenServicio,
            o.codigoSeguimiento,
            this.nombreCliente(o.idCliente),
            this.nombreEquipo(o.idEquipo),
          ]
            .join(' ')
            .toLowerCase()
            .includes(q),
      )
      .sort((a, b) => (b.idOrdenServicio ?? 0) - (a.idOrdenServicio ?? 0));
  }
  get reqFiltrados() {
    const q = this.busqueda.trim().toLowerCase();
    return this.requerimientos.filter((r) =>
      [r.codigoRequerimiento, r.idOrdenServicio, r.estado, r.prioridad]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }
  get orden() {
    return this.ordenes.find((o) => o.idOrdenServicio === this.seleccion);
  }
  get diagnostico() {
    return this.diagnosticos
      .filter((d) => d.idOrdenServicio === this.seleccion)
      .sort((a, b) => b.idDiagnostico - a.idDiagnostico)[0];
  }
  get mantenimiento() {
    return this.mantenimientos
      .filter((m) => m.idOrdenServicio === this.seleccion)
      .sort((a, b) => b.idMantenimiento - a.idMantenimiento)[0];
  }
  get solicitudes() {
    return this.requerimientos.filter((r) => r.idOrdenServicio === this.seleccion);
  }
  get pendientes() {
    return this.solicitudes.some((r) => !['ATENDIDO', 'CANCELADO'].includes(r.estado));
  }
  get puedeDiagnosticar() {
    return (
      this.cargados.has('diagnósticos') && this.orden?.idEstadoOrden === 1 && !this.diagnostico
    );
  }
  get puedeSolicitar() {
    return !!this.diagnostico && [2, 3, 4].includes(this.orden?.idEstadoOrden ?? 0);
  }
  get puedeIniciar() {
    return (
      this.cargados.has('mantenimientos') &&
      this.cargados.has('requerimientos') &&
      !!this.diagnostico &&
      this.diagnostico.clasificacionMantenimiento === 'PREVENTIVO' &&
      this.orden?.idEstadoOrden === 2 &&
      !this.mantenimiento &&
      !this.pendientes
    );
  }
  get puedeProbar() {
    return (
      this.cargados.has('requerimientos') &&
      this.orden?.idEstadoOrden === 3 &&
      this.mantenimiento?.estado === 'EN_CURSO' &&
      !this.pendientes
    );
  }
  cambiarVista(v: string) {
    this.vista = v;
    this.busqueda = '';
    this.filtro = 0;
    this.error = '';
    this.mensaje = '';
  }
  abrir(id: number) {
    this.seleccion = id;
    this.vista = 'detalle';
    this.tab = 'diagnostico';
    this.error = '';
    this.mensaje = '';
    this.diagnosticoForm.reset();
    this.requerimientoForm.reset();
    this.pruebaForm.reset();
    this.stock = null;
    this.stockSolicitud++;
    this.cargarHistorial();
  }
  cargarHistorial() {
    const id = this.seleccion;
    if (id === null) return;
    this.historial = [];
    this.historialCargando = true;
    this.historialError = '';
    this.api.historialOrden(id).subscribe({
      next: (v) => {
        if (this.seleccion === id) {
          this.historial = v;
          this.historialCargando = false;
          this.cd.markForCheck();
        }
      },
      error: (e) => {
        if (this.seleccion === id) {
          this.historialError = this.textoError(e);
          this.historialCargando = false;
          this.cd.markForCheck();
        }
      },
    });
  }
  consultarStock(id: number) {
    const ticket = ++this.stockSolicitud;
    this.stock = null;
    if (!id) return;
    this.tecnico.consultarStock(id).subscribe({
      next: (v) => {
        if (ticket === this.stockSolicitud) {
          this.stock = v.stockActual;
          this.cd.markForCheck();
        }
      },
      error: () => {
        if (ticket === this.stockSolicitud) {
          this.stock = null;
          this.cd.markForCheck();
        }
      },
    });
  }
  private textoError(e: any) {
    return (
      e.error?.mensaje ||
      e.error?.message ||
      e.error?.detail ||
      `No se pudo completar la consulta (${e.status ?? 'error'}).`
    );
  }
  private ejecutar<T>(fuente: Observable<T>, mensaje: string) {
    if (this.ocupado) return;
    this.ocupado = true;
    this.error = '';
    this.mensaje = '';
    fuente
      .pipe(
        finalize(() => {
          this.ocupado = false;
          this.cd.markForCheck();
        }),
      )
      .subscribe({
        next: () => {
          this.mensaje = mensaje;
          this.cargar();
          this.cargarHistorial();
        },
        error: (e) => (this.error = this.textoError(e)),
      });
  }
  guardarDiagnostico() {
    if (!this.puedeDiagnosticar || this.seleccion === null) return;
    if (this.diagnosticoForm.invalid || !this.diagnosticoForm.value.sintomas?.trim()) {
      this.diagnosticoForm.markAllAsTouched();
      this.error = 'Completa los síntomas y la clasificación.';
      return;
    }
    this.ejecutar(
      this.tecnico.registrarDiagnostico({
        idOrdenServicio: this.seleccion,
        ...this.diagnosticoForm.getRawValue(),
      }),
      'Diagnóstico registrado.',
    );
  }
  guardarRequerimiento() {
    if (!this.puedeSolicitar || this.seleccion === null) return;
    if (
      this.requerimientoForm.invalid ||
      !this.requerimientoForm.value.justificacionTecnica?.trim()
    ) {
      this.error = 'Completa material, cantidad y justificación.';
      return;
    }
    this.ejecutar(
      this.tecnico.crearRequerimiento({
        idOrdenServicio: this.seleccion,
        ...this.requerimientoForm.getRawValue(),
        idMaterial: Number(this.requerimientoForm.value.idMaterial),
      }),
      'Requerimiento registrado.',
    );
  }
  iniciar() {
    if (this.puedeIniciar && this.seleccion !== null)
      this.ejecutar(this.tecnico.iniciarMantenimiento(this.seleccion), 'Mantenimiento iniciado.');
  }
  guardarPrueba() {
    if (this.puedeProbar && this.mantenimiento && this.pruebaForm.valid) {
      const v = this.pruebaForm.getRawValue();
      this.ejecutar(
        this.tecnico.registrarPrueba(
          this.mantenimiento.idMantenimiento,
          v.resultado,
          v.observaciones,
        ),
        'Prueba registrada.',
      );
    }
  }
}
