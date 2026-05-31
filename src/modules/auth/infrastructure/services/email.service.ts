import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly resend: Resend;

  constructor(private readonly configService: ConfigService) {
    this.resend = new Resend(this.configService.getOrThrow<string>('RESEND_API_KEY'));
  }

  async sendOtp(email: string, code: string, appName = 'Aura Finance'): Promise<void> {
    const { error } = await this.resend.emails.send({
      from: `${appName} <${this.getSenderAddress()}>`,
      to: email,
      subject: `Tu código de acceso — ${appName}`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
          <h2 style="color:#1a1a1a">Código de verificación</h2>
          <p>Usa este código para iniciar sesión. Expira en <strong>10 minutos</strong>.</p>
          <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#3B82F6;padding:24px 0">
            ${code}
          </div>
          <p style="color:#666;font-size:13px">
            Si no solicitaste este código, ignora este mensaje.
          </p>
        </div>
      `,
    });

    if (error) {
      throw new InternalServerErrorException('Error al enviar el correo con código OTP');
    }
  }

  async sendAccountNotAccessibleNotice(email: string, appName = 'Aura Finance'): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:4200';
    const supportEmail = this.configService.get<string>('SUPPORT_EMAIL') ?? 'support@chocolatestambopata.com';
    const { error } = await this.resend.emails.send({
      from: `${appName} <${this.getSenderAddress()}>`,
      to: email,
      subject: `Tu cuenta no está disponible — ${appName}`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
          <h2 style="color:#1a1a1a">Tu cuenta no está disponible</h2>
          <p>Intentaste iniciar sesión con esta dirección, pero la cuenta asociada <strong>no está activa o fue eliminada</strong>.</p>
          <p>Si crees que esto es un error y deseas reactivarla, contáctanos:</p>
          <a href="mailto:${supportEmail}?subject=Reactivar%20cuenta&body=Hola%2C%20necesito%20reactivar%20mi%20cuenta%20asociada%20a%20este%20correo."
             style="display:inline-block;background:#3B82F6;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
            Contactar soporte
          </a>
          <p style="margin-top:16px">O si prefieres empezar con una cuenta nueva:</p>
          <a href="${frontendUrl}/auth/register"
             style="display:inline-block;color:#3B82F6;text-decoration:underline;font-weight:bold">
            Crear cuenta nueva
          </a>
          <p style="color:#666;font-size:13px;margin-top:24px">
            Si no reconoces esta actividad, puedes ignorar este mensaje.
          </p>
        </div>
      `,
    });

    if (error) {
      throw new InternalServerErrorException('Error al enviar correo de cuenta no disponible');
    }
  }

  async sendAccountExistsNotice(email: string, appName = 'Aura Finance'): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:4200';
    const { error } = await this.resend.emails.send({
      from: `${appName} <${this.getSenderAddress()}>`,
      to: email,
      subject: `Ya tienes una cuenta en ${appName}`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
          <h2 style="color:#1a1a1a">Ya tienes una cuenta</h2>
          <p>Alguien (probablemente tú) intentó registrarse con esta dirección de correo, pero <strong>ya existe una cuenta asociada</strong>.</p>
          <p>Para acceder, inicia sesión:</p>
          <a href="${frontendUrl}/auth/login"
             style="display:inline-block;background:#3B82F6;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
            Iniciar sesión
          </a>
          <p style="color:#666;font-size:13px;margin-top:24px">
            Si no reconoces esta actividad, puedes ignorar este mensaje.
          </p>
        </div>
      `,
    });

    if (error) {
      throw new InternalServerErrorException('Error al enviar correo de cuenta existente');
    }
  }

  async sendRegistrationInvite(email: string, appName = 'Aura Finance'): Promise<void> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:4200';
    const { error } = await this.resend.emails.send({
      from: `${appName} <${this.getSenderAddress()}>`,
      to: email,
      subject: `Intento de acceso a tu cuenta — ${appName}`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
          <h2 style="color:#1a1a1a">Intento de inicio de sesión</h2>
          <p>Alguien intentó iniciar sesión con esta dirección de correo, pero <strong>no existe una cuenta asociada</strong>.</p>
          <p>Si fuiste tú y deseas crear una cuenta, puedes registrarte aquí:</p>
          <a href="${frontendUrl}/auth/register"
             style="display:inline-block;background:#3B82F6;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
            Crear cuenta
          </a>
          <p style="color:#666;font-size:13px;margin-top:24px">
            Si no reconoces esta actividad, puedes ignorar este mensaje.
          </p>
        </div>
      `,
    });

    if (error) {
      throw new InternalServerErrorException('Error al enviar correo de invitación de registro');
    }
  }

  private getSenderAddress(): string {
    return this.configService.get<string>('RESEND_FROM') ?? 'onboarding@resend.dev';
  }
}
