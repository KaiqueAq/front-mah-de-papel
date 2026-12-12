import { Injectable, signal } from '@angular/core';

const CHAVE_AUTENTICACAO = 'mah-de-papel-admin-auth';
const SENHA_DEMO = 'admin123';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly estado = signal(this.lerEstado());
  readonly autenticado = this.estado.asReadonly();

  entrar(_usuario: string, senha: string): boolean {
    const credenciaisValidas = senha === SENHA_DEMO;

    if (!credenciaisValidas) return false;

    this.estado.set(true);
    try { localStorage.setItem(CHAVE_AUTENTICACAO, 'true'); } catch { /* sessão válida enquanto a aplicação estiver aberta */ }
    return true;
  }

  sair(): void {
    this.estado.set(false);
    try { localStorage.removeItem(CHAVE_AUTENTICACAO); } catch { /* estado em memória também é limpo */ }
  }

  private lerEstado(): boolean {
    try { return typeof localStorage !== 'undefined' && localStorage.getItem(CHAVE_AUTENTICACAO) === 'true'; }
    catch { return false; }
  }
}
