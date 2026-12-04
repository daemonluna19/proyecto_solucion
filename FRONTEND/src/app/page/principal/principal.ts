
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { ElectromaticApiService } from '../../services/electromatic-api.service';
import { AuthStateService } from '../../services/auth-state.service';

@Component({
  selector: 'app-principal',
  standalone: true,
  imports: [],
  templateUrl: './principal.html',
  styleUrl: './principal.css'
})
export class Principal implements OnInit {

  private api = inject(ElectromaticApiService);
  private auth = inject(AuthStateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  mensajeAcceso = '';

  indicadores: Record<string, number> = {};

  ngOnInit(): void {
    this.verificarPermisos();
    // Leer mensajes de acceso denegado.
    this.route.queryParamMap.subscribe(params => {

      if (params.get('acceso') === 'denegado') {

        const modulo = params.get('modulo') || 'esta sección';

        this.mensajeAcceso =
          `Acceso denegado. No tienes permisos para ingresar a ${modulo}.`;

      }

    });

  }
verificarPermisos(): void {
    console.log('Usuario:', this.auth.obtenerUsuario());

    console.log(
        'Permisos recibidos:',
        this.auth.obtenerPermisos()
    );

    console.log(
        'Tiene permiso de recepción:',
        this.auth.tienePermiso('RECEPCION_GESTIONAR')
    );
}
  // Comprobar si el usuario tiene determinado permiso.
  tienePermiso(permiso: string): boolean {

    return this.auth.tienePermiso(permiso);

  }

  // Controlar el acceso a cada módulo.
  intentarAcceder(
    permiso: string,
    ruta: string,
    modulo: string
  ): void {

    this.mensajeAcceso = '';

    // Verificar sesión.
    if (!this.auth.tieneSesion()) {

      this.router.navigate(['/login']);
      return;

    }

    // Verificar permisos.
    if (!this.tienePermiso(permiso)) {

      this.mensajeAcceso =
        `No tienes autorización para ingresar al módulo ${modulo}. Contacta con el administrador del sistema.`;

      return;

    }

    // Permitir el acceso.
    this.router.navigateByUrl(ruta);

  }

cerrarSesion(): void {

  this.auth.cerrarSesion().subscribe({

    next: () => {

      console.log('Sesión cerrada correctamente.');

      this.router.navigateByUrl('/login', {
        replaceUrl: true
      });

    },

    error: (error) => {

      console.error('Error al cerrar sesión:', error);

      this.router.navigateByUrl('/login', {
        replaceUrl: true
      });

    }

  });

}


}

