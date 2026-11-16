import chalk from 'chalk';
import boxen from 'boxen';
import clipboardy from 'clipboardy';
import qrcode from 'qrcode-terminal';

export function renderBanner() {
  console.log(
    chalk.bold.hex('#FF6B6B')('\n  ⚡ BLINK') +
      chalk.gray(' - Ephemeral Frontend Hosting (Zero-Signup)\n')
  );
}

export async function copyToClipboard(url: string): Promise<boolean> {
  try {
    await clipboardy.write(url);
    return true;
  } catch {
    return false;
  }
}

export function renderSuccess(data: {
  url: string;
  expiresAt: string;
  durationMinutes: number;
  copied: boolean;
  fileCount: number;
  sizeBytes: number;
}) {
  const expiresDate = new Date(data.expiresAt);
  const formattedTime = expiresDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const sizeMb = (data.sizeBytes / (1024 * 1024)).toFixed(2);

  const copiedBadge = data.copied
    ? chalk.greenBright(' ✔ Copied to clipboard!')
    : chalk.gray(' (Use Ctrl+C to copy)');

  const content = [
    `${chalk.bold.green('✔ Successfully Deployed!')}`,
    '',
    `  ${chalk.bold('URL:')}         ${chalk.cyan.underline.bold(data.url)}${copiedBadge}`,
    `  ${chalk.bold('Expires In:')}  ${chalk.yellow.bold(`${data.durationMinutes} minutes`)} ${chalk.gray(`(at ${formattedTime})`)}`,
    `  ${chalk.bold('Files:')}       ${chalk.white(data.fileCount)} files ${chalk.gray(`(${sizeMb} MB compressed)`)}`,
    '',
    chalk.dim('  Site will automatically self-destruct when time expires.'),
  ].join('\n');

  console.log(
    boxen(content, {
      padding: 1,
      margin: 1,
      borderColor: 'green',
      borderStyle: 'round',
    })
  );
}

export function renderQrCode(url: string) {
  console.log(chalk.bold.gray('\n  Scan with phone to preview:'));
  qrcode.generate(url, { small: true });
}

export function renderActiveStatus(data: {
  url: string;
  siteId: string;
  createdAt: string;
  expiresAt: string;
  remainingMinutes: number;
}) {
  const expiresDate = new Date(data.expiresAt);
  const formattedTime = expiresDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const content = [
    `${chalk.bold.cyan('● Active Blink Deployment')}`,
    '',
    `  ${chalk.bold('URL:')}         ${chalk.cyan.underline.bold(data.url)}`,
    `  ${chalk.bold('Site ID:')}     ${chalk.gray(data.siteId)}`,
    `  ${chalk.bold('Time Left:')}   ${chalk.yellow.bold(`${data.remainingMinutes}m remaining`)} ${chalk.gray(`(until ${formattedTime})`)}`,
    '',
    chalk.dim('  To delete early: ') + chalk.bold('blink delete'),
  ].join('\n');

  console.log(
    boxen(content, {
      padding: 1,
      margin: 1,
      borderColor: 'cyan',
      borderStyle: 'round',
    })
  );
}
