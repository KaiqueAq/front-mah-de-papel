import { Injectable, computed, signal } from '@angular/core';
import { BannerSlide, Projeto } from '../model/projeto.model';
import { Produto } from '../model/produto.model';

/** Monta o caminho de uma imagem de public/assets mantendo o nome original (espaços, acentos, "#", etc.). */
const img = (nome: string): string => 'assets/' + encodeURIComponent(nome);

const PRODUTOS_INICIAIS: Produto[] = [
  {
    id: 1, nome: 'Cartão de visita', arte: 'cartoes', preco: 39.9, prazo: '10 a 20 dias úteis',
    descricao: 'Sua marca apresentada com personalidade em cada detalhe.',
    imagem: img('Cartão de visita..png'), alt: 'Cartões de visita personalizados Mah de Papel em azul e preto',
  },
  {
    id: 2, nome: 'Caneca personalizada', arte: 'caneca', preco: 45.9, prazo: '7 a 12 dias úteis',
    descricao: 'Um toque de personalidade para cada pausa do dia.',
    imagem: img('Caneca personalizada..png'), alt: 'Caneca azul personalizada com ilustração e logo Mah de Papel',
  },
  {
    id: 3, nome: 'Caderno personalizado', arte: 'caderno', preco: 59.9, prazo: '10 a 15 dias úteis',
    descricao: 'Para suas ideias, histórias e planos terem um lugar só seu.',
    imagem: img('Caderno personalizado..png'), alt: 'Caderno espiral azul personalizado com ilustração na capa',
  },
  {
    id: 4, nome: 'Adesivos personalizados', arte: 'memorias', preco: 29.9, prazo: '7 a 12 dias úteis',
    descricao: 'Pequenos detalhes que deixam presentes e embalagens ainda mais especiais.',
    imagem: img('Adesivos personalizados..png'), alt: 'Três adesivos personalizados com personagens e logo Mah de Papel',
  },
  {
    id: 5, nome: 'Embalagem personalizada', arte: 'cartoes', preco: 49.9, prazo: '10 a 20 dias úteis',
    descricao: 'Um toque autoral para encantar antes mesmo de abrir o presente.',
    imagem: img('Embalagem personalizada..png'), alt: 'Caixa de embalagem azul personalizada com logo Mah de Papel',
  },
  {
    id: 6, nome: 'Tag personalizada', arte: 'caderno', preco: 24.9, prazo: '7 a 12 dias úteis',
    descricao: 'Um acabamento cheio de carinho para acompanhar cada criação.',
    imagem: img('Tag personalizada..png'), alt: 'Recortes personalizados Mah de Papel como referência visual para tags',
  },
];

const PROJETOS: Projeto[] = [
  {
    id: 'passaporte', titulo: 'Passaporte', subtitulo: 'Arquivo de Bordo', estrelas: 5,
    descricao: 'Um passaporte de viagem criado para guardar carimbos, lembranças e rotas favoritas, com capa azul e miolo cheio de detalhes.',
    depoimento: 'Cada detalhe ficou ainda mais especial do que eu imaginava. Uma lembrança cheia de cuidado!',
    imagens: [
      { src: img('Capa do projeto Passaporte.jpeg'), alt: 'Capa azul do Arquivo de Bordo, projeto Passaporte' },
      { src: img('Interior do projeto Passaporte.jpg'), alt: 'Interior aberto do Passaporte Arquivo de Bordo com carimbos de viagem sobre mesa de corte verde' },
    ],
  },
  {
    id: 'album', titulo: 'Álbum personalizado', subtitulo: 'Se o tempo passar', estrelas: 5,
    descricao: 'Um álbum feito para guardar memórias importantes, com capa e contracapa ilustradas em azul e nuvens.',
    depoimento: 'Uma forma linda de guardar memórias importantes. Tudo muito delicado e caprichado.',
    imagens: [
      { src: img('Capa do Álbum Personalizado.jpeg'), alt: 'Capa do álbum personalizado Se o tempo passar' },
      { src: img('Se o tempo passar.jpeg'), alt: 'Contracapa azul com nuvens do álbum personalizado' },
    ],
  },
  {
    id: 'oraculo', titulo: 'Oráculo Personalizado', subtitulo: 'Cartas e conteúdo interno', estrelas: 5,
    descricao: 'Um baralho de cartas coloridas com mensagens escritas sob medida, pensado para quem gosta de ritual e afeto.',
    depoimento: 'Foi tão gostoso escolher as cores e ver minha ideia tomando forma. Amei o resultado!',
    imagens: [
      { src: img('Cartas do Oráculo Personalizado.jpg'), alt: 'Cartas coloridas do Oráculo Personalizado' },
      { src: img('Conteúdo interno do Oráculo Personalizado.jpg'), alt: 'Conteúdo escrito nas cartas do Oráculo Personalizado' },
    ],
  },
];

const BANNERS: BannerSlide[] = [
  {
    src: img('Imagem principal do banner.png'),
    alt: 'Banner azul com a frase Tudo o que você imaginou, aqui! e uma mulher de óculos olhando para cima',
    tipo: 'imagem',
  },
  {
    src: img('Banner (1).gif'),
    alt: 'GIF de chaveiro personalizado Mah de Papel',
    tipo: 'gif',
  },
  {
    src: img('Banner (2).gif'),
    alt: 'GIF de caneca personalizada Mah de Papel',
    tipo: 'gif',
  },
  {
    src: img('Banner (3).gif'),
    alt: 'GIF de botão personalizado Mah de Papel',
    tipo: 'gif',
  },
];

/** Dados estáticos do site: produtos do catálogo, projetos/depoimentos e banners. Sem HTTP. */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly _produtos = signal<Produto[]>(PRODUTOS_INICIAIS.map((p) => ({ ...p })));

  readonly produtos = this._produtos.asReadonly();
  readonly destaques = computed(() => this._produtos().slice(0, 3));

  /** Imagens de produto disponíveis para escolher no painel administrativo. */
  readonly imagensDisponiveis = PRODUTOS_INICIAIS.map((p) => ({ nome: p.nome, src: p.imagem }));

  getProdutos(): Produto[] { return this._produtos(); }
  getDestaques(): Produto[] { return this.destaques(); }
  getProdutoPorId(id: number): Produto | undefined { return this._produtos().find((p) => p.id === id); }
  getProjetos(): Projeto[] { return PROJETOS; }
  getDepoimentos(): Projeto[] { return PROJETOS; }
  getBanners(): BannerSlide[] { return BANNERS; }

  /** Cadastra (sem id) ou atualiza (com id) um produto, apenas em memória durante a sessão. */
  salvarProduto(dados: Omit<Produto, 'id'> & { id?: number }): Produto {
    if (dados.id !== undefined) {
      const atualizado = { ...dados, id: dados.id } as Produto;
      this._produtos.update((lista) => lista.map((p) => (p.id === atualizado.id ? atualizado : p)));
      return atualizado;
    }
    const novoId = Math.max(0, ...this._produtos().map((p) => p.id)) + 1;
    const novo: Produto = { ...dados, id: novoId };
    this._produtos.update((lista) => [...lista, novo]);
    return novo;
  }

  removerProduto(id: number): void {
    this._produtos.update((lista) => lista.filter((p) => p.id !== id));
  }

  nomeJaExiste(nome: string, ignorarId?: number): boolean {
    const alvo = nome.trim().toLowerCase();
    return this._produtos().some((p) => p.id !== ignorarId && p.nome.toLowerCase() === alvo);
  }
}
