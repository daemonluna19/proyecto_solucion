
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface LoginRequest {
  nombreUsuario: string;
  clave: string;
}

export interface LoginResponse {
  idSesion: number;
  token: string;
  usuario: string;
  roles: string[];
  permisos: string[];
  expira: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthApiService {

  private http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:8080/api/auth';

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.apiUrl}/login`,
      credentials
    );
  }

  logout(idSesion: number): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/logout`,
      { idSesion }
    );
  }
}
