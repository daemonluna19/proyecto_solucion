import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// ==========================================
// INTERFACES
// ==========================================

export interface Diagnostico {
  idDiagnostico: number;
  idOrdenServicio: number;
  idUsuarioTecnico: number;
  sintomas: string;
  causaProbable: string;
  observaciones: string;
  recomendaciones: string;
  clasificacionMantenimiento: 'PREVENTIVO' | 'CORRECTIVO';
  alcance: string;
  fechaRegistro: string;
}

export interface CrearDiagnostico {
  idOrdenServicio: number;
  sintomas: string;
  causaProbable: string;
  observaciones: string;
  recomendaciones: string;
  clasificacionMantenimiento: 'PREVENTIVO' | 'CORRECTIVO';
  alcance: string;
}

export interface Mantenimiento {
  idMantenimiento: number;
  idOrdenServicio: number;
  idUsuarioTecnico: number;
  fechaInicio: string;
  fechaFin?: string;
  estado: string;
  observaciones?: string;
}

export interface Requerimiento {
  idRequerimiento: number;
  idOrdenServicio: number;
  idUsuarioSolicita: number;
  codigoRequerimiento: string;
  fechaSolicitud: string;
  prioridad: string;
  estado: string;
}

export interface CrearRequerimiento {
  idOrdenServicio: number;
  idMaterial: number;
  cantidad: number;
  prioridad: string;
  justificacionTecnica: string;
}

export interface PruebaFuncional {
  idPrueba: number;
  idMantenimiento: number;
  nombrePrueba: string;
  resultado: string;
  estado: string;
  observaciones: string;
  fechaPrueba: string;
}

export interface Material {
  idMaterial: number;
  codigo: string;
  nombre: string;
  tipo: string;
  unidadMedida: string;
  stockMinimo: number;
}

// ==========================================
// SERVICE
// ==========================================

@Injectable({
  providedIn: 'root'
})
export class TecnicoService {

  private readonly http = inject(HttpClient);

  private readonly api =
    `${environment.apiUrl}/tecnico`;

  private readonly almacenApi =
    `${environment.apiUrl}/almacen`;

  // DIAGNÓSTICOS

  listarDiagnosticos(): Observable<Diagnostico[]> {
    return this.http.get<Diagnostico[]>(
      `${this.api}/diagnosticos`
    );
  }

  obtenerDiagnostico(idOrden: number): Observable<Diagnostico> {
    return this.http.get<Diagnostico>(
      `${this.api}/ordenes/${idOrden}/diagnostico`
    );
  }

  registrarDiagnostico(
    datos: CrearDiagnostico
  ): Observable<Diagnostico> {

    return this.http.post<Diagnostico>(
      `${this.api}/diagnosticos`,
      datos
    );
  }

  // MANTENIMIENTOS

  listarMantenimientos(): Observable<Mantenimiento[]> {
    return this.http.get<Mantenimiento[]>(
      `${this.api}/mantenimientos`
    );
  }

  iniciarMantenimiento(
    idOrdenServicio: number
  ): Observable<Mantenimiento> {

    return this.http.post<Mantenimiento>(
      `${this.api}/mantenimientos`,
      { idOrdenServicio }
    );
  }

  // REQUERIMIENTOS

  listarRequerimientos(): Observable<Requerimiento[]> {
    return this.http.get<Requerimiento[]>(
      `${this.api}/requerimientos`
    );
  }

  crearRequerimiento(
    datos: CrearRequerimiento
  ): Observable<Requerimiento> {

    return this.http.post<Requerimiento>(
      `${this.api}/requerimientos`,
      datos
    );
  }

  // MATERIALES

  listarMateriales(): Observable<Material[]> {
    return this.http.get<Material[]>(
      `${this.almacenApi}/materiales`
    );
  }

  consultarStock(idMaterial: number): Observable<{
    idMaterial: number;
    stockActual: number;
  }> {

    return this.http.get<{
      idMaterial: number;
      stockActual: number;
    }>(
      `${this.almacenApi}/materiales/${idMaterial}/stock`
    );
  }

  // PRUEBAS FUNCIONALES

  registrarPrueba(
    idMantenimiento: number,
    resultado: 'APROBADA' | 'FALLIDA',
    observaciones: string
  ): Observable<PruebaFuncional> {

    return this.http.post<PruebaFuncional>(
      `${this.api}/mantenimientos/${idMantenimiento}/prueba-inicial`,
      {
        resultado,
        observaciones
      }
    );
  }
}