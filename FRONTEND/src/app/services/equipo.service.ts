import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Equipo {
  idEquipo?: number;
  idCliente: number;
  idTipoEquipo: number;
  marca: string;
  modelo: string;
  numeroSerie?: string;
  descripcion?: string;
}

export interface TipoEquipo {
  idTipoEquipo: number;
  nombre: string;
  descripcion?: string;
}

@Injectable({
  providedIn: 'root'
})
export class EquipoService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/recepcion`;

  listar(): Observable<Equipo[]> {

    return this.http.get<Equipo[]>(
      `${this.apiUrl}/equipos`
    );

  }

  listarPorCliente(idCliente: number): Observable<Equipo[]> {

    return this.http.get<Equipo[]>(
      `${this.apiUrl}/equipos/cliente/${idCliente}`
    );

  }

  registrar(equipo: Equipo): Observable<Equipo> {

    return this.http.post<Equipo>(
      `${this.apiUrl}/equipos`,
      equipo
    );

  }

  listarTipos(): Observable<TipoEquipo[]> {

    return this.http.get<TipoEquipo[]>(
      `${this.apiUrl}/tipos-equipo`
    );

  }

}