import { Injectable, signal } from '@angular/core';
import { api, lerToken, salvarToken } from './api';

interface LoginResponse { token: string; tokenType: string; expiresAt: string; usuario: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly estado = signal(!!lerToken());
  readonly autenticado = this.estado.asReadonly();

  async entrar(usuario: string, senha: string): Promise<boolean> {
    const resposta = await api<LoginResponse>('/auth/login', {
      method: 'POST', body: JSON.stringify({ usuario, senha }),
    });
    salvarToken(resposta.token);
    this.estado.set(true);
    return true;
  }

  sair(): void { salvarToken(null); this.estado.set(false); }
}