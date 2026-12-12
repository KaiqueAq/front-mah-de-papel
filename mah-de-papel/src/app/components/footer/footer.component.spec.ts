import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('deve criar', () => {
    expect(TestBed.createComponent(FooterComponent).componentInstance).toBeTruthy();
  });

  it('deve exibir o coelhinho (#hero-bunny) e os contatos', () => {
    const fixture = TestBed.createComponent(FooterComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#hero-bunny')).toBeTruthy();
    expect(el.textContent).toContain('(71) 99109-2987');
    expect(el.querySelectorAll('.footer-links a').length).toBe(5);
  });
});
