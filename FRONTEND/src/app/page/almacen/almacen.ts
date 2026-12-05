import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { timeout, take, finalize } from 'rxjs';
import { ElectromaticApiService, MaterialApi, MovimientoInventarioApi, MovimientoInventarioRegistroApi, RequerimientoRepuestoApi, StockMaterialApi } from '../../services/electromatic-api.service';

@Component({
  selector: 'app-almacen',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './almacen.html',
  styleUrls: ['./almacen.css', '../cliente/cliente.css', './almacen.css']
})
export class Almacen implements OnInit {
  private api = inject(ElectromaticApiService);
  private cdr = inject(ChangeDetectorRef);
  materialesServidor: MaterialApi[] = [];
  stockActualPorMaterial: Record<number, number> = {};
  movimientosServidor: MovimientoInventarioRegistroApi[] = [];
  requerimientosServidor: RequerimientoRepuestoApi[] = [];
  atencionesServidor: any[] = [];
  guardando = false;
  mensajeProducto = '';
  exitoProducto = false;
  vistaActual: string = 'listado'; // 'listado', 'formulario', 'detalle'
  subTabActiva: string = 'requerimientos'; // 'requerimientos', 'inventario', 'movimientos'
  modoEdicion: boolean = false;
  itemActual: any = null;

  almacenForm: FormGroup;
  productoForm: FormGroup;
  movimientoForm: FormGroup;

  constructor(private fb: FormBuilder) {
    this.almacenForm = this.fb.group({
      idRequerimiento: ['', [Validators.required, Validators.pattern('^[0-9]+$')]],
      observaciones: ['']
    });
    this.productoForm = this.fb.group({
      codigo: ['', [Validators.required, Validators.maxLength(30)]],
      nombre: ['', [Validators.required, Validators.maxLength(150)]],
      tipo: ['REPUESTO', Validators.required],
      unidadMedida: ['unidad', [Validators.required, Validators.maxLength(15)]],
      stockMinimo: [0, [Validators.required, Validators.min(0)]],
      stockInicial: [1, [Validators.required, Validators.min(0.01)]],
      justificacion: ['', Validators.required]
    });
    this.movimientoForm = this.fb.group({
      idMaterial: ['', Validators.required],
      idDetalleAtencion: ['', [Validators.min(1), Validators.pattern('^[0-9]+$')]],
      idDetalleCompra: ['', [Validators.min(1), Validators.pattern('^[0-9]+$')]],
      tipoMovimiento: ['INGRESO', Validators.required],
      cantidad: ['', [Validators.required, Validators.pattern('^-?\\d+(\\.\\d{1,2})?$')]],
      justificacion: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.api.materiales().subscribe({
      next: rows => {
        this.materialesServidor = rows;
        this.cargarStocks(rows);
      },
      error: e => console.error('No se cargaron materiales:', e)
    });
    this.api.movimientos().subscribe({ next: rows => this.movimientosServidor = rows, error: e => console.error('No se cargaron movimientos:', e) });
    this.api.requerimientosAlmacen().subscribe({ next: rows => this.requerimientosServidor = rows, error: e => console.error('No se cargaron requerimientos:', e) });
    this.api.atencionesAlmacen().subscribe({ next: rows => this.atencionesServidor = rows as any[], error: e => console.error('No se cargaron atenciones:', e) });
  }

  get totalRegistrosActuales(): number {
    if (this.subTabActiva === 'requerimientos') return this.requerimientosServidor.length;
    if (this.subTabActiva === 'inventario') return this.materialesServidor.length;
    return this.movimientosServidor.length;
  }

  cambiarSubTab(tab: string) {
    this.subTabActiva = tab;
    this.vistaActual = 'listado';
    this.mensajeProducto = '';
    this.busqueda = '';
    this.filtroSeleccionado = 'Todos';
  }

  // ---------- Búsqueda, filtros y resúmenes del listado ----------
  busqueda = '';
  filtroSeleccionado = 'Todos';

  private norm(valor: unknown): string {
    return String(valor ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  get opcionesFiltro(): string[] {
    if (this.subTabActiva === 'requerimientos') return ['Todos', 'PENDIENTE', 'EN_ATENCION', 'EN_COMPRA', 'ATENDIDO', 'CANCELADO'];
    if (this.subTabActiva === 'inventario') return ['Todos', 'Stock bajo', 'REPUESTO', 'INSUMO', 'HERRAMIENTA'];
    return ['Todos', 'INGRESO', 'SALIDA', 'AJUSTE'];
  }

  stockBajo(m: MaterialApi): boolean {
    const stock = this.stockActualPorMaterial[m.idMaterial];
    return stock !== undefined && stock <= Number(m.stockMinimo);
  }

  nombreMaterial(id: number): string {
    const m = this.materialesServidor.find(x => x.idMaterial === id);
    return m ? `${m.codigo} · ${m.nombre}` : String(id);
  }

  get requerimientosFiltrados(): RequerimientoRepuestoApi[] {
    const q = this.norm(this.busqueda);
    return this.requerimientosServidor.filter(r =>
      (this.filtroSeleccionado === 'Todos' || r.estado === this.filtroSeleccionado) &&
      (!q || this.norm([r.codigoRequerimiento, r.idOrdenServicio, r.prioridad, r.estado].join(' ')).includes(q)));
  }

  get materialesFiltrados(): MaterialApi[] {
    const q = this.norm(this.busqueda);
    return this.materialesServidor.filter(m =>
      (this.filtroSeleccionado === 'Todos' ||
        (this.filtroSeleccionado === 'Stock bajo' ? this.stockBajo(m) : m.tipo === this.filtroSeleccionado)) &&
      (!q || this.norm([m.codigo, m.nombre, m.tipo].join(' ')).includes(q)));
  }

  get movimientosFiltrados(): MovimientoInventarioRegistroApi[] {
    const q = this.norm(this.busqueda);
    return this.movimientosServidor.filter(m =>
      (this.filtroSeleccionado === 'Todos' || m.tipoMovimiento === this.filtroSeleccionado) &&
      (!q || this.norm([this.nombreMaterial(m.idMaterial), m.justificacion, m.tipoMovimiento].join(' ')).includes(q)));
  }

  get totalFiltrados(): number {
    if (this.subTabActiva === 'requerimientos') return this.requerimientosFiltrados.length;
    if (this.subTabActiva === 'inventario') return this.materialesFiltrados.length;
    return this.movimientosFiltrados.length;
  }

  get cantidadStockBajo(): number {
    return this.materialesServidor.filter(m => this.stockBajo(m)).length;
  }

  get tarjetaUno(): number {
    if (this.subTabActiva === 'requerimientos')
      return this.requerimientosServidor.filter(r => ['PENDIENTE', 'EN_ATENCION', 'EN_COMPRA'].includes(r.estado)).length;
    return this.movimientosServidor.filter(m => m.tipoMovimiento === 'INGRESO').length;
  }

  get tarjetaDos(): number {
    if (this.subTabActiva === 'requerimientos')
      return this.requerimientosServidor.filter(r => r.estado === 'ATENDIDO').length;
    return this.movimientosServidor.filter(m => m.tipoMovimiento === 'SALIDA').length;
  }

  get requerimientosPendientes(): RequerimientoRepuestoApi[] {
    return this.requerimientosServidor.filter(r => r.estado === 'PENDIENTE' || r.estado === 'EN_COMPRA');
  }

  mostrarFormularioProducto(): void {
    this.mensajeProducto = '';
    this.exitoProducto = false;
    this.productoForm.reset({ tipo: 'REPUESTO', unidadMedida: 'unidad', stockMinimo: 0, stockInicial: 1, codigo: '', nombre: '', justificacion: '' });
    this.vistaActual = 'producto';
  }

  guardarProducto(): void {
    // Evita envíos duplicados mientras existe una petición en curso.
    if (this.guardando) return;

    if (this.productoForm.invalid) {
      this.productoForm.markAllAsTouched();
      this.mensajeProducto = 'Completa los datos y revisa que la cantidad inicial sea mayor que cero.';
      this.exitoProducto = false;
      return;
    }

    const formulario = this.productoForm.getRawValue();
    const datos = {
      ...formulario,
      codigo: String(formulario.codigo ?? '').trim(),
      nombre: String(formulario.nombre ?? '').trim(),
      unidadMedida: String(formulario.unidadMedida ?? '').trim(),
      stockMinimo: Number(formulario.stockMinimo),
      stockInicial: Number(formulario.stockInicial),
      justificacion: String(formulario.justificacion ?? '').trim()
    };

    if (!datos.codigo || !datos.nombre || !datos.unidadMedida || !datos.justificacion ||
        !Number.isFinite(datos.stockInicial) || !Number.isFinite(datos.stockMinimo)) {
      this.productoForm.markAllAsTouched();
      this.mensajeProducto = 'Verifica los campos obligatorios y las cantidades ingresadas.';
      this.exitoProducto = false;
      return;
    }

    this.guardando = true;
    this.mensajeProducto = '';
    this.exitoProducto = false;

    this.api.crearMaterial(datos).pipe(
      // Si el backend no responde, se informa el problema en lugar de dejar el botón cargando.
      timeout({ first: 15000 }),
      // HttpClient normalmente completa solo; take(1) también cubre observables que no completan.
      take(1),
      // Siempre libera el estado, tanto en éxito como en error o timeout.
      finalize(() => {
        this.guardando = false;
        this.cdr.detectChanges();
      })
    ).subscribe({
      next: response => {
        // La respuesta HTTP ya llegó: libera el botón inmediatamente.
        this.guardando = false;
        const material = response?.material;

        if (!material?.idMaterial) {
          this.exitoProducto = false;
          this.mensajeProducto = 'El servidor respondió, pero no devolvió el material registrado. Verifica el inventario antes de volver a enviarlo.';
          return;
        }

        this.materialesServidor = [
          ...this.materialesServidor.filter(m => m.idMaterial !== material.idMaterial),
          material
        ];
        this.stockActualPorMaterial[material.idMaterial] = Number(response.stockActual ?? datos.stockInicial);
        if (response.movimiento) {
          this.movimientosServidor = [response.movimiento, ...this.movimientosServidor];
        }

        this.subTabActiva = 'inventario';
        this.vistaActual = 'listado';
        this.exitoProducto = true;
        this.mensajeProducto = `Producto ${material.nombre} ingresado al inventario.`;
      },
      error: e => {
        this.guardando = false;
        this.exitoProducto = false;
        if (e?.name === 'TimeoutError') {
          this.mensajeProducto = 'El servidor no respondió en 15 segundos. Verifica la conexión y revisa el inventario antes de intentar nuevamente.';
        } else {
          this.mensajeProducto = e?.error?.mensaje ?? e?.error?.message ?? 'No se pudo ingresar el producto. Revisa los datos y vuelve a intentarlo.';
        }
      }
    });
  }

  mostrarListado() {
    this.vistaActual = 'listado';
    this.modoEdicion = false;
    this.almacenForm.reset();
    this.movimientoForm.reset({ tipoMovimiento: 'INGRESO' });
  }

  mostrarFormulario() {
    this.vistaActual = 'formulario';
    this.modoEdicion = false;
    this.almacenForm.reset();
  }

  mostrarFormularioMovimiento(): void {
    this.subTabActiva = 'movimientos';
    this.vistaActual = 'formularioMovimiento';
    this.movimientoForm.reset({ tipoMovimiento: 'INGRESO' });
  }

  guardarMovimiento(): void {
    if (this.movimientoForm.invalid) {
      this.movimientoForm.markAllAsTouched();
      alert('Completa los campos obligatorios y verifica los IDs de detalle opcionales.');
      return;
    }

    const v = this.movimientoForm.getRawValue();
    const idDetalleAtencion = v.idDetalleAtencion ? Number(v.idDetalleAtencion) : undefined;
    const idDetalleCompra = v.idDetalleCompra ? Number(v.idDetalleCompra) : undefined;
    if (idDetalleAtencion !== undefined && idDetalleCompra !== undefined) {
      alert('Vincula el movimiento a una atención o a una compra, no a ambas.');
      return;
    }
    if (idDetalleAtencion !== undefined && v.tipoMovimiento !== 'SALIDA') {
      alert('El ID de detalle de atención solo corresponde a movimientos SALIDA.');
      return;
    }
    if (idDetalleCompra !== undefined && v.tipoMovimiento !== 'INGRESO') {
      alert('El ID de detalle de compra solo corresponde a movimientos INGRESO.');
      return;
    }

    const datos: MovimientoInventarioApi = {
      idMaterial: Number(v.idMaterial),
      tipoMovimiento: v.tipoMovimiento,
      cantidad: Number(v.cantidad),
      justificacion: v.justificacion.trim(),
      idDetalleAtencion,
      idDetalleCompra
    };

    this.guardando = true;
    this.api.registrarMovimiento(datos).subscribe({
      next: movimiento => {
        this.movimientosServidor = [...this.movimientosServidor, movimiento];
        this.api.stockMaterial(movimiento.idMaterial).subscribe({
          next: stock => {
            this.stockActualPorMaterial[movimiento.idMaterial] = Number(stock.stockActual);
            this.subTabActiva = 'movimientos';
            this.vistaActual = 'listado';
            this.movimientoForm.reset({ tipoMovimiento: 'INGRESO' });
            this.guardando = false;
          },
          error: e => {
            this.subTabActiva = 'movimientos';
            this.vistaActual = 'listado';
            this.movimientoForm.reset({ tipoMovimiento: 'INGRESO' });
            this.guardando = false;
            alert(e.error?.mensaje ?? 'El movimiento se guardó, pero no se pudo consultar el stock actualizado.');
          }
        });
      },
      error: e => {
        this.guardando = false;
        alert(e.error?.mensaje ?? 'No se pudo registrar el movimiento.');
      }
    });
  }

  guardarItem() {
    if (this.almacenForm.invalid) { this.almacenForm.markAllAsTouched(); alert('Indica el ID numérico del requerimiento que se atenderá.'); return; }
    const v = this.almacenForm.getRawValue();
    this.guardando = true;
    this.api.atenderRequerimiento(Number(v.idRequerimiento), v.observaciones)
      .subscribe({ next: row => { this.itemActual = row; this.vistaActual = 'detalle'; this.modoEdicion = false; this.guardando = false; this.ngOnInit(); }, error: e => { this.guardando = false; alert(e.error?.mensaje ?? 'No se pudo atender el requerimiento.'); } });
  }

  editarItem() {
    this.vistaActual = 'formulario';
    this.modoEdicion = true;
    if (this.itemActual) {
      this.almacenForm.patchValue(this.itemActual);
    }
  }

  verDetalle() {
    this.vistaActual = 'detalle';
  }

  private cargarStocks(materiales: MaterialApi[]): void {
    this.api.stockTodos().subscribe({
      next: mapa => Object.entries(mapa).forEach(([id, stock]) => this.stockActualPorMaterial[Number(id)] = Number(stock)),
      error: () => materiales.forEach(m => this.cargarStockMaterial(m.idMaterial))
    });
  }

  private cargarStockMaterial(idMaterial: number): void {
    this.api.stockMaterial(idMaterial).subscribe({
      next: (stock: StockMaterialApi) => this.stockActualPorMaterial[idMaterial] = Number(stock.stockActual),
      error: e => console.error(`No se pudo consultar el stock del material ${idMaterial}:`, e)
    });
  }
}
