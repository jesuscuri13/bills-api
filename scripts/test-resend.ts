import 'dotenv/config';
import { Resend } from 'resend';

const apiKey = process.env.RESEND_API_KEY;
if (!apiKey) {
  console.error('RESEND_API_KEY no está definida en .env');
  process.exit(1);
}

const resend = new Resend(apiKey);

const TEST_EMAIL = 'vopejix646@nriza.com';

async function main() {
  console.log(`Enviando email de prueba a: ${TEST_EMAIL}\n`);

  const result = await resend.emails.send({
    from: 'Aura Finance <admin@chocolatestambopata.com>',
    to: TEST_EMAIL,
    subject: 'Test de entrega',
    html: '<p>Test</p>',
  });

  console.log('Respuesta completa de Resend:');
  console.log(JSON.stringify(result, null, 2));

  if (result.error) {
    console.log('\n❌ ERROR:');
    console.log('  name:', result.error.name);
    console.log('  message:', result.error.message);
  } else {
    console.log('\n✅ Email enviado. ID:', result.data?.id);
  }
}

main().catch(console.error);
