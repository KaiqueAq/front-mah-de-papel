/** Tipo visual da arte de fundo do cartão de produto (cores do ateliê). */
export type ArteProduto = 'caderno' | 'planner' | 'memorias' | 'caneca' | 'cartoes';

export interface Produto {
  id: number;
  nome: string;
  descricao: string;
  /** Texto exibido, ex.: "10 a 20 dias úteis". */
  prazo: string;
  /** Preço inicial por unidade, em reais. */
  preco: number;
  /** Caminho já codificado para a imagem dentro de public/assets. */
  imagem: string;
  alt: string;
  arte: ArteProduto;
}
