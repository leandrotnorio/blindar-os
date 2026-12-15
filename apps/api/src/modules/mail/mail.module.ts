import { Global, Module } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { ENV, type Env } from '../../config/env';
import { LogOnlyMailer, MAILER, SmtpMailer } from './mailer';
import { MailService } from './mail.service';

@Global()
@Module({
  providers: [
    {
      provide: MAILER,
      inject: [ENV, PinoLogger],
      useFactory: (env: Env, logger: PinoLogger) => {
        logger.setContext('Mailer');
        return env.SMTP_HOST ? new SmtpMailer(env) : new LogOnlyMailer(logger);
      },
    },
    MailService,
  ],
  exports: [MailService],
})
export class MailModule {}
