import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { provideRouter, Router } from '@angular/router';
import { InicioComponent } from './inicio.component';
import { PedidoService } from '../../service/pedido.service';

describe('InicioComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('deve criar', () => {
    expect(TestBed.createComponent(InicioComponent).componentInstance).toBeTruthy();
  });

  it('deve exibir banner, 3 produtos em destaque e 3 depoimentos', () => {
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#main-banner-image')).toBeTruthy();
    expect(el.querySelectorAll('#featured-grid .product-card').length).toBe(3);
    expect(el.querySelectorAll('.quote').length).toBe(3);
    expect(el.querySelector('#testimonial-keychain')).toBeTruthy();
  });

  it('deve fechar a boas-vindas ao entrar', () => {
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#entry-logo')).toBeTruthy();
    fixture.componentInstance.entrar();
    fixture.detectChanges();
    expect(el.querySelector('#entry-logo')).toBeNull();
  });

  it('deve adicionar o produto ao pedido e ir para Fazer Encomenda', () => {
    const fixture = TestBed.createComponent(InicioComponent);
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const pedidos = TestBed.inject(PedidoService);
    fixture.componentInstance.personalizar(fixture.componentInstance.destaques()[0]);
    expect(pedidos.itens().length).toBe(1);
    expect(navegar).toHaveBeenCalledWith(['/fazer-encomenda']);
  });
});
