export interface ImagemProjeto {
  src: string;
  alt: string;
}

/** Projeto do portfólio (Galeria) que também serve como depoimento na página Início. */
export interface Projeto {
  id: string;
  titulo: string;
  subtitulo: string;
  descricao: string;
  depoimento: string;
  estrelas: number;
  imagens: ImagemProjeto[];
}

export interface BannerSlide {
  src: string;
  alt: string;
  tipo: 'imagem' | 'gif';
}
