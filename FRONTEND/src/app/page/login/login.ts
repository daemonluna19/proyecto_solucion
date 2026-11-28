
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthApiService } from '../../services/auth-api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  private authService = inject(AuthApiService);
  private router = inject(Router);

  username = '';
  password = '';

  rememberMe = false;
  showPassword = false;

  errorMessage = '';
  cargando = false;

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  login(): void {

    this.errorMessage = '';

    if (!this.username.trim() || !this.password.trim()) {
      this.errorMessage = 'Ingresa tu usuario y contraseña.';
      return;
    }

    this.cargando = true;

    this.authService.login({
      nombreUsuario: this.username.trim(),
      clave: this.password
    })
    .pipe(
      finalize(() => {
        this.cargando = false;
      })
    )
    .subscribe({

      next: (response) => {

        const storage = this.rememberMe
          ? localStorage
          : sessionStorage;

        // Eliminar sesiones anteriores de ambos almacenamientos.
        localStorage.removeItem('auth_session');
        sessionStorage.removeItem('auth_session');

        // Guardar la nueva sesión.
        storage.setItem(
          'auth_session',
          JSON.stringify(response)
        );

        console.log('Usuario autenticado:', response.usuario);
        console.log('Roles:', response.roles);
        console.log('Permisos:', response.permisos);

        // Redirigir al sistema.
        this.router.navigate(['/principal']);

      },

      error: (error) => {

        console.error('Error de autenticación:', error);

        if (error.status === 401) {
          this.errorMessage = 'Usuario o contraseña incorrectos.';
        }
        else if (error.status === 403) {
          this.errorMessage = 'No tienes autorización para ingresar.';
        }
        else if (error.status === 0) {
          this.errorMessage = 'No se pudo conectar con el servidor.';
        }
        else {
          this.errorMessage =
            error.error?.mensaje ||
            'Ocurrió un error al iniciar sesión.';
        }

      }

    });

  }

}
