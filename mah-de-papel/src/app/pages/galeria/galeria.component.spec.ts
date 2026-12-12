import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GaleriaComponent } from './galeria.component';

describe('GaleriaComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GaleriaComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('deve criar e listar os 6 produtos', () => {
    const fixture = TestBed.createComponent(GaleriaComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#catalog-cat-image')).toBeTruthy();
    expect(el.querySelectorAll('#catalog-grid .product-card').length).toBe(6);
  });

  it('deve filtrar produtos por nome', () => {
    const fixture = TestBed.createComponent(GaleriaComponent);
    fixture.detectChanges();
    fixture.componentInstance.filtrar('Caneca personalizada');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('#catalog-grid .product-card').length).toBe(1);
  });

  it('deve abrir e fechar o modal de um projeto e navegar entre as fotos', () => {
    const fixture = TestBed.createComponent(GaleriaComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const comp = fixture.componentInstance;
    expect(el.querySelector('.modal')).toBeNull();

    comp.abrirProjeto(comp.projetos[0]);
    fixture.detectChanges();
    expect(el.querySelector('.modal')).toBeTruthy();
    expect(comp.indiceImagem()).toBe(0);

    comp.imagemSeguinte();
    expect(comp.indiceImagem()).toBe(1);
    comp.imagemSeguinte();
    expect(comp.indiceImagem()).toBe(0);
    comp.imagemAnterior();
    expect(comp.indiceImagem()).toBe(1);

    comp.fecharProjeto();
    fixture.detectChanges();
    expect(el.querySelector('.modal')).toBeNull();
  });
});
