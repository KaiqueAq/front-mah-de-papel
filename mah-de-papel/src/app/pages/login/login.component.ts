import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';

@Component({ selector: 'app-login', imports: [FormsModule], templateUrl: './login.component.html', styleUrl: './login.component.css' })
export class LoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  usuario = 'admin';
  senha = '';
  readonly erro = signal('');
  readonly logo = 'assets/' + encodeURIComponent('Logo da tela de entrada demonstrativa.png');
  ngOnInit(): void { if (this.auth.autenticado()) void this.router.navigateByUrl('/administracao/painel'); }
  async entrar(): Promise<void> {
    this.erro.set('');
    try {
      await this.auth.entrar(this.usuario, this.senha);
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
      const destino = returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/administracao/painel';
      await this.router.navigateByUrl(destino);
    } catch (erro) { this.erro.set(erro instanceof Error ? erro.message : 'Usuário ou senha incorretos.'); }
  }
}