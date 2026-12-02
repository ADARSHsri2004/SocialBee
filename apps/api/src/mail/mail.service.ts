import { Inject, Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { Resend } from 'resend';
import { ENV, type Env } from '../config/env';

@Injectable()
export class MailService {
  private log = new Logger(MailService.name);
  private smtp: Transporter | null;
  private resend: Resend | null;
  constructor(@Inject(ENV) private env: Env) {
    this.resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
    this.smtp = this.resend ? null : createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: false });
  }

  async sendOtp(to: string, code: string) {
    const subject = `Your SocialBee code is ${code}`;
    const text = `Your SocialBee verification code is ${code}. It expires in 10 minutes. If you didn't sign up, ignore this email.`;
    if (this.resend) {
      const { error } = await this.resend.emails.send({ from: this.env.MAIL_FROM, to, subject, text });
      if (error) throw new Error(`Resend failed: ${error.message}`);
    } else {
      await this.smtp!.sendMail({ from: this.env.MAIL_FROM, to, subject, text });
    }
    this.log.log(`OTP email sent to ${to.replace(/(.).+(@.+)/, '$1***$2')}`);
  }
}
