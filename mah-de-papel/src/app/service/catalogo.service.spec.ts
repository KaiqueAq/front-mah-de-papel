import { TestBed } from '@angular/core/testing';
import { CatalogoService } from './catalogo.service';

describe('CatalogoService', () => {
  let service: CatalogoService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CatalogoService);
  });

  it('deve ser criado', () => {
    expect(service).toBeTruthy();
  });

  it('deve retornar os 6 produtos do catálogo e 3 destaques', () => {
    expect(service.getProdutos().length).toBe(6);
    expect(service.getDestaques().length).toBe(3);
  });

  it('deve manter o nome original dos arquivos de imagem (com # codificado)', () => {
    const logo = service.getProjetos()[0].imagens[0].src;
    expect(decodeURIComponent(logo)).toBe('assets/Capa do projeto Passaporte.jpeg');
  });

  it('deve retornar projetos/depoimentos e banners', () => {
    expect(service.getProjetos().length).toBe(3);
    expect(service.getDepoimentos().every((p) => p.depoimento.length > 0)).toBe(true);
    expect(service.getBanners().length).toBeGreaterThan(0);
  });

  it('deve cadastrar, atualizar e remover produtos em memória', () => {
    const base = service.getProdutos()[0];
    const novo = service.salvarProduto({ ...base, nome: 'Marcador de página', preco: 9.9, id: undefined });
    expect(service.getProdutos().length).toBe(7);
    service.salvarProduto({ ...novo, preco: 12 });
    expect(service.getProdutoPorId(novo.id)?.preco).toBe(12);
    service.removerProduto(novo.id);
    expect(service.getProdutos().length).toBe(6);
  });

  it('deve detectar nome de produto duplicado', () => {
    expect(service.nomeJaExiste('caneca PERSONALIZADA')).toBe(true);
    expect(service.nomeJaExiste('Outro nome')).toBe(false);
  });
});
