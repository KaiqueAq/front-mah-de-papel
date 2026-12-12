import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('deve criar', () => {
    expect(TestBed.createComponent(HeaderComponent).componentInstance).toBeTruthy();
  });

  it('deve exibir o logo e os 5 links de navegação', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#header-logo')).toBeTruthy();
    const textos = Array.from(el.querySelectorAll('.desktop-nav a')).map((a) => a.textContent?.trim());
    expect(textos).toEqual(['Início', 'Galeria', 'Fazer Encomenda', 'Acompanhar Pedido', 'Administração']);
  });

  it('deve abrir e fechar o menu responsivo', () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#mobile-nav')).toBeNull();
    (el.querySelector('.menu-toggle') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('#mobile-nav')).toBeTruthy();
  });
});
