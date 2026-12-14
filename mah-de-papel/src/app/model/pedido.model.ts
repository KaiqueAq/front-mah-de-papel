export type StatusPedido =
  | 'Novo'
  | 'Aguardando Pagamento'
  | 'Em Produção'
  | 'Aguardando Aprovação'
  | 'Finalizado';

export const STATUS_PEDIDO: StatusPedido[] = [
  'Novo',
  'Aguardando Pagamento',
  'Em Produção',
  'Aguardando Aprovação',
  'Finalizado',
];

export const CLASSE_STATUS: Record<StatusPedido, string> = {
  'Novo': 'novo',
  'Aguardando Pagamento': 'pagamento',
  'Em Produção': 'producao',
  'Aguardando Aprovação': 'aprovacao',
  'Finalizado': 'finalizado',
};

export const ETAPAS_PEDIDO: string[] = [
  'Escolha do produto',
  'Personalização',
  'Referências',
  'Data de entrega',
  'Dados de contato',
  'Revisão do pedido',
];

export interface ItemPedido {
  produtoId: number;
  nome: string;
  quantidade: number;
  /** Preço inicial por unidade. */
  preco: number;
  prazo: string;
}

export interface RascunhoPedido {
  tema: string;
  nomeFrase: string;
  paleta: string;
  observacoes: string;
  linkReferencia: string;
  nomeArquivoReferencia: string;
  arquivoReferencia: string;
  /** Data no formato AAAA-MM-DD. */
  dataDesejada: string;
  cliente: string;
  telefone: string;
  email: string;
}

export interface Pedido extends RascunhoPedido {
  id: number;
  codigo: string;
  itens: ItemPedido[];
  valor: number;
  /** ISO 8601. */
  criadoEm: string;
  status: StatusPedido;
  temArquivoReferencia: boolean;
}
