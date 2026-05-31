import * as fs from 'fs';
import * as path from 'path';
import * as glob from 'glob';

const replacements: [string, string][] = [
  // Workspace membership
  ["'Not a member of this workspace'", "'No eres miembro de este workspace'"],
  ["'Insufficient permissions'", "'Permisos insuficientes'"],
  ["'Insufficient permissions to complete workspace setup'", "'Permisos insuficientes para completar la configuración del workspace'"],
  ["'Only workspace owner or admin can update settings'", "'Solo el propietario o administrador puede cambiar la configuración'"],
  ["'Only workspace owner can rename the workspace'", "'Solo el propietario puede renombrar el workspace'"],
  ["'Only OWNER can remove members'", "'Solo el propietario puede eliminar miembros'"],
  ["'Only OWNER can change member roles'", "'Solo el propietario puede cambiar roles de miembros'"],
  ["'Member not found in this workspace'", "'Miembro no encontrado en este workspace'"],
  ["'Cannot remove yourself from the workspace'", "'No puedes eliminarte a ti mismo del workspace'"],
  ["'Cannot change your own role'", "'No puedes cambiar tu propio rol'"],
  ["'Workspace not found'", "'Workspace no encontrado'"],
  // Plans
  ["'Your plan does not allow exporting data'", "'Tu plan no permite exportar datos'"],
  ["'Your plan does not allow viewing reports'", "'Tu plan no permite ver reportes'"],
  // Transactions
  ["'toAccountId is required for TRANSFER transactions'", "'toAccountId es requerido para transacciones de transferencia'"],
  ["'contactId is required for loan transactions'", "'contactId es requerido para transacciones de préstamo'"],
  ["'Cannot edit a reversal record'", "'No se puede editar una transacción de anulación'"],
  // Auth / profile
  ["'User not found'", "'Usuario no encontrado'"],
  ["'Current password is incorrect'", "'La contraseña actual es incorrecta'"],
  ["'User not authenticated'", "'Usuario no autenticado'"],
  ["'Admin access required'", "'Se requieren permisos de administrador del sistema'"],
  ["'No file provided'", "'No se proporcionó ningún archivo'"],
  ["'Passkey not found'", "'Passkey no encontrada'"],
  ["'Token and provider are required'", "'El token y el proveedor son requeridos'"],
  // Invitations
  ["'This invitation was sent to a different email address'", "'Esta invitación fue enviada a otro correo electrónico'"],
  // Subscriptions
  ["'User does not have a subscription'", "'El usuario no tiene suscripción activa'"],
  // Payments
  ["'Invalid webhook signature'", "'Firma de webhook inválida'"],
  // Emails (internal errors — keep brief)
  ["'Failed to send OTP email'", "'Error al enviar el correo con código OTP'"],
  ["'Failed to send account not accessible notice email'", "'Error al enviar correo de cuenta no disponible'"],
  ["'Failed to send account exists notice email'", "'Error al enviar correo de cuenta existente'"],
  ["'Failed to send registration invite email'", "'Error al enviar correo de invitación de registro'"],
  // Value objects
  ["'Invalid currency code'", "'Código de moneda inválido'"],
  ["'Invalid email format'", "'Formato de correo electrónico inválido'"],
];

const files = glob.sync('src/**/*.ts', { cwd: path.resolve(__dirname, '..') });
let totalChanges = 0;

for (const file of files) {
  const fullPath = path.resolve(__dirname, '..', file);
  let content = fs.readFileSync(fullPath, 'utf-8');
  let changed = false;

  for (const [from, to] of replacements) {
    if (content.includes(from)) {
      content = content.split(from).join(to);
      changed = true;
      totalChanges++;
    }
  }

  if (changed) {
    fs.writeFileSync(fullPath, content, 'utf-8');
    console.log(`✓ ${file}`);
  }
}

console.log(`\nTotal reemplazos: ${totalChanges}`);
