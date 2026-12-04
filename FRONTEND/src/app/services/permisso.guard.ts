
import { inject } from '@angular/core';
import {
  CanActivateFn,
  Router
} from '@angular/router';

import { AuthStateService } from '../services/auth-state.service';

export const permissionGuard: CanActivateFn = (route) => {

  const auth = inject(AuthStateService);
  const router = inject(Router);

  const permisos = (
    route.data['permisos'] ??
    (route.data['permiso'] ? [route.data['permiso']] : [])
  ) as string[];

  const modulo = route.data['modulo'] || 'esta sección';

  console.log('========== AUTH GUARD ==========');
  console.log('Ruta:', route.routeConfig?.path);
  console.log('Permisos requeridos:', permisos);
  console.log('Permisos del usuario:', auth.obtenerPermisos());
  console.log('Tiene sesión:', auth.tieneSesion());

  if (!auth.tieneSesion()) {
    return router.createUrlTree(['/login']);
  }

  // Comprobar si tiene al menos uno de los permisos.
  const autorizado = permisos.some(
    permiso => auth.tienePermiso(permiso)
  );

  console.log('Tiene permiso:', autorizado);
  console.log('================================');

  if (!autorizado) {
    return router.createUrlTree(['/principal'], {
      queryParams: {
        acceso: 'denegado',
        modulo
      }
    });
  }

  return true;
};
