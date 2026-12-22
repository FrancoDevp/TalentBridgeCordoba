import type { Locale, StudentProfile } from '../types/domain';

export const COORDINATOR_EMAIL = 'lisandro@test.com';

function buildGmailComposeUrl(subject: string, body: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: COORDINATOR_EMAIL,
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildCancelMatchMailto(params: {
  locale: Locale;
  student: StudentProfile;
  vacancyTitle: string;
  companyName: string;
  statusLabel?: string;
}): string {
  const { locale, student, vacancyTitle, companyName, statusLabel } = params;
  const fullName = `${student.firstName} ${student.lastName}`.trim();

  if (locale === 'en') {
    const subject = `Cancellation request — ${vacancyTitle} (${companyName})`;
    const body = [
      'Hi Lisandro,',
      '',
      'I am writing to request the cancellation of my application / match:',
      '',
      `- Student: ${fullName} (${student.email})`,
      `- Opportunity: ${vacancyTitle}`,
      `- Company: ${companyName}`,
      statusLabel ? `- Current status: ${statusLabel}` : null,
      '',
      'Reason / additional details for cancelling:',
      '[Write your reason or additional details here...]',
      '',
      'Thank you,',
      fullName,
    ]
      .filter((line) => line !== null)
      .join('\n');

    return buildGmailComposeUrl(subject, body);
  }

  if (locale === 'pt') {
    const subject = `Solicitação de cancelamento — ${vacancyTitle} (${companyName})`;
    const body = [
      'Olá Lisandro,',
      '',
      'Escrevo para solicitar o cancelamento da minha candidatura / match:',
      '',
      `- Estudante: ${fullName} (${student.email})`,
      `- Oportunidade: ${vacancyTitle}`,
      `- Empresa: ${companyName}`,
      statusLabel ? `- Status atual: ${statusLabel}` : null,
      '',
      'Motivo / detalhes adicionais do cancelamento:',
      '[Escreva aqui o motivo ou mais detalhes...]',
      '',
      'Muito obrigado(a),',
      fullName,
    ]
      .filter((line) => line !== null)
      .join('\n');

    return buildGmailComposeUrl(subject, body);
  }

  // Español neutro argentino (default)
  const subject = `Solicitud de cancelación de postulación — ${vacancyTitle} (${companyName})`;
  const body = [
    'Hola Lisandro,',
    '',
    'Te escribo para solicitar la cancelación de mi postulación / match:',
    '',
    `- Estudiante: ${fullName} (${student.email})`,
    `- Postulación: ${vacancyTitle}`,
    `- Empresa: ${companyName}`,
    statusLabel ? `- Estado actual: ${statusLabel}` : null,
    '',
    'Motivo / detalles adicionales por los cuales cancelo:',
    '[Escribí acá los detalles o el motivo de tu cancelación...]',
    '',
    'Muchas gracias,',
    fullName,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return buildGmailComposeUrl(subject, body);
}
