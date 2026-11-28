
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Login } from './login';

describe('Login', () => {

  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [Login]
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;

    fixture.detectChanges();

  });

  it('should create the login component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with empty credentials', () => {
    expect(component.username).toBe('');
    expect(component.password).toBe('');
  });

  it('should initialize rememberMe as false', () => {
    expect(component.rememberMe).toBeFalsy();
  });

  it('should display an error when credentials are empty', () => {

    component.login();

    expect(component.errorMessage)
      .toBe('Ingresa tu usuario y contraseña.');

  });

  it('should display an error when username is empty', () => {

    component.password = '123456';

    component.login();

    expect(component.errorMessage)
      .toBe('Ingresa tu usuario y contraseña.');

  });

  it('should display an error when password is empty', () => {

    component.username = 'admin';

    component.login();

    expect(component.errorMessage)
      .toBe('Ingresa tu usuario y contraseña.');

  });

  it('should toggle password visibility', () => {

    expect(component.showPassword).toBeFalsy();

    component.togglePassword();

    expect(component.showPassword).toBeTruthy();

  });

  it('should clear previous errors when credentials are valid', () => {

    component.username = 'admin';
    component.password = '123456';
    component.errorMessage = 'Error anterior';

    component.login();

    expect(component.errorMessage).toBe('');

  });

});
