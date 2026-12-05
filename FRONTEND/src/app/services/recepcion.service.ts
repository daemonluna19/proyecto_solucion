import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CrearOrdenRecepcion {

  idCliente: number;
  idEquipo: number;
  condicionFisica: string;
  danosVisibles: string;
  accesorios: string;
}

export interface OrdenRecepcion {

  idOrdenServicio: number;

  idCliente: number;
  nombreCliente: string;

  idEquipo: number;
  nombreEquipo: string;

  idEstadoOrden: number;

  idUsuarioRegistra: number;
  nombreUsuarioRegistra: string;

  codigoSeguimiento: string;
  fechaRecepcion: string;

}


export interface HistorialOrden {

  idHistorial: number;
  idOrdenServicio: number;
  idUsuario: number;

  fechaHora: string;
  accion: string;
  detalle: string;

  idEstadoAnterior: number | null;
  idEstadoNuevo: number | null;

}

@Injectable({
  providedIn: 'root'
})
export class RecepcionService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/recepcion`;

  listarOrdenes(): Observable<OrdenRecepcion[]> {

    return this.http.get<OrdenRecepcion[]>(
      `${this.apiUrl}/ordenes`
    );

  }

  obtenerOrden(id: number): Observable<OrdenRecepcion> {

    return this.http.get<OrdenRecepcion>(
      `${this.apiUrl}/ordenes/${id}`
    );

  }

  crearOrden(
    datos: CrearOrdenRecepcion
  ): Observable<OrdenRecepcion> {

    return this.http.post<OrdenRecepcion>(
      `${this.apiUrl}/ordenes`,
      datos
    );

  }

  historialOrden(id: number): Observable<HistorialOrden[]> {

    return this.http.get<HistorialOrden[]>(
      `${this.apiUrl}/ordenes/${id}/historial`
    );

  }
}
