import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ElectromaticApiService, MaterialApi, MovimientoInventarioApi, MovimientoInventarioRegistroApi, RequerimientoRepuestoApi, StockMaterialApi } from '../../services/electromatic-api.service';

@Component({
  selector: 'app-almacen',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './almacen.html',
  styleUrls: ['./almacen.css', '../cliente/cliente.css']
})
export class Almacen implements OnInit {
  private api = inject(ElectromaticApiService);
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
        rows.forEach(material => this.cargarStockMaterial(material.idMaterial));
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
  }

  mostrarFormularioProducto(): void {
    this.mensajeProducto = '';
    this.exitoProducto = false;
    this.productoForm.reset({ tipo: 'REPUESTO', unidadMedida: 'unidad', stockMinimo: 0, stockInicial: 1, codigo: '', nombre: '', justificacion: '' });
    this.vistaActual = 'producto';
  }

  guardarProducto(): void {
    if (this.productoForm.invalid) { this.productoForm.markAllAsTouched(); this.mensajeProducto = 'Completa los datos y revisa que la cantidad inicial sea mayor que cero.'; this.exitoProducto = false; return; }
    this.guardando = true;
    this.mensajeProducto = '';
    this.api.crearMaterial(this.productoForm.getRawValue()).subscribe({
      next: response => {
        const material = response.material;
        this.materialesServidor = [...this.materialesServidor, material];
        this.stockActualPorMaterial[material.idMaterial] = Number(response.stockActual);
        this.movimientosServidor = [response.movimiento, ...this.movimientosServidor];
        this.guardando = false;
        this.subTabActiva = 'inventario';
        this.vistaActual = 'listado';
        this.exitoProducto = true;
        this.mensajeProducto = `Producto ${material.nombre} ingresado al inventario.`;
      },
      error: e => {
        this.guardando = false;
        this.exitoProducto = false;
        this.mensajeProducto = e.error?.mensaje ?? 'No se pudo ingresar el producto.';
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

  private cargarStockMaterial(idMaterial: number): void {
    this.api.stockMaterial(idMaterial).subscribe({
      next: (stock: StockMaterialApi) => this.stockActualPorMaterial[idMaterial] = Number(stock.stockActual),
      error: e => console.error(`No se pudo consultar el stock del material ${idMaterial}:`, e)
    });
  }
}
