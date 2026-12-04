import { Routes } from '@angular/router';
import { Principal } from './page/principal/principal';
import {Administracion} from './page/administracion/administracion';
import {Recepcion} from './page/recepcion/recepcion';
import {Tecnico} from './page/tecnico/tecnico';
import {Calidad} from './page/calidad/calidad';
import {Login} from './page/login/login';
import {Almacen} from './page/almacen/almacen';
import { ClienteFormComponent } from './page/cliente/cliente';
import { permissionGuard } from './services/permisso.guard';

export const routes: Routes = [
 {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: 'login',
    component: Login
  },

  {
    path: 'principal',
    component: Principal
  },

  {
    path: 'cliente',
    component: ClienteFormComponent,
    canActivate: [permissionGuard],
    data: {
      permisos: ['CLIENTES_VER', 'CLIENTES_GESTIONAR'],
      modulo: 'Clientes'
    }
  },

  {
    path: 'recepcion',
    component: Recepcion,
    canActivate: [permissionGuard],
    data: {
      permiso: 'RECEPCION_GESTIONAR',
      modulo: 'Recepción'
    }
  },

  {
    path: 'tecnico',
    component: Tecnico,
    canActivate: [permissionGuard],
    data: {
      permiso: 'TECNICA_GESTIONAR',
      modulo: 'Técnico'
    }
  },

  {
    path: 'administracion',
    component: Administracion,
    canActivate: [permissionGuard],
    data: {
      permisos: ['USUARIOS_GESTIONAR'],
      modulo: 'Administración'
    }
  },

  {
    path: 'calidad',
    component: Calidad,
    canActivate: [permissionGuard],
    data: {
      permiso: 'CALIDAD_GESTIONAR',
      modulo: 'Calidad'
    }
  },

  {
    path: 'almacen',
    component: Almacen,
    canActivate: [permissionGuard],
    data: {
      permisos: ['ALMACEN_GESTIONAR','COMPRAS_GESTIONAR','INVENTARIO_STOCK_NEGATIVO'],
      modulo: 'Almacén'
    }
  },

  {
    path: '**',
    redirectTo: 'login'
  }
 
];
