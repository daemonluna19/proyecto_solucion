
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { environment } from '../../environments/environment';

interface AuthSession {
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
export class AuthStateService {

  private http = inject(HttpClient);

  private obtenerSesion(): AuthSession | null {

    const data =
      sessionStorage.getItem('auth_session') ||
      localStorage.getItem('auth_session');

    if (!data) return null;

    try {
      const session = JSON.parse(data) as AuthSession;

      if (!session.token || !session.expira) {
        return null;
      }

      if (new Date(session.expira).getTime() <= Date.now()) {
        this.cerrarSesionLocal();
        return null;
      }

      return session;

    } catch {
      return null;
    }
  }

  tieneSesion(): boolean {
    return this.obtenerSesion() !== null;
  }

  tienePermiso(permiso: string): boolean {
    const session = this.obtenerSesion();

    return session?.permisos.includes(permiso) ?? false;
  }

  obtenerUsuario(): string | null {
    return this.obtenerSesion()?.usuario ?? null;
  }

  obtenerRoles(): string[] {
    return this.obtenerSesion()?.roles ?? [];
  }

  obtenerPermisos(): string[] {
    return this.obtenerSesion()?.permisos ?? [];
  }

  // Cerrar sesión en backend y frontend.
  cerrarSesion(): Observable<void> {

    const session = this.obtenerSesion();

    if (!session) {
      this.cerrarSesionLocal();
      return of(void 0);
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${session.token}`
    });

    return this.http.post<void>(
      `${environment.apiUrl}/auth/logout`,
      {
        idSesion: session.idSesion
      },
      { headers }
    ).pipe(

      catchError(error => {

        console.error(
          'Error al cerrar sesión en el servidor:',
          error
        );

        return of(void 0);

      }),

      finalize(() => {
        this.cerrarSesionLocal();
      })

    );
  }

  // Eliminar sesión local.
  cerrarSesionLocal(): void {

    localStorage.removeItem('auth_session');
    sessionStorage.removeItem('auth_session');

  }
  obtenerToken(): string | null {
  return this.obtenerSesion()?.token ?? null;
}
}
