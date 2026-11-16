import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import prompts from 'prompts';
import { CONFIG } from './config.js';
import { getMachineId } from './machine.js';
import { resolveDeployDirectory } from './detector.js';
import { packageDirectory } from './packager.js';
import { BlinkApi } from './api.js';
import {
  renderBanner,
  renderSuccess,
  renderQrCode,
  renderActiveStatus,
  copyToClipboard,
} from './ui.js';
import { DeployOptions } from './types.js';

const program = new Command();

program
  .name('blink')
  .description('Deploy static frontend websites temporarily without signing up')
  .version('1.0.0')
  .argument('[directory]', 'Frontend build directory to deploy (auto-detected if omitted)')
  .option('-t, --time <minutes>', 'Expiration time: 15, 35, or 45 mins', (val) => parseInt(val, 10))
  .option('-n, --name <alias>', 'Custom subdomain alias (e.g. "my-project")')
  .option('--qr', 'Display a terminal QR code for phone scanning')
  .option('--replace', 'Automatically replace any active deployment without prompting')
  .option('--server <url>', 'Custom Blink server URL', CONFIG.DEFAULT_SERVER_URL)
  .action(async (directoryArg: string | undefined, options: DeployOptions) => {
    try {
      renderBanner();

      const serverUrl = options.server || CONFIG.DEFAULT_SERVER_URL;
      const api = new BlinkApi(serverUrl);

      // 1. Resolve & detect folder
      const spinner = ora('Detecting frontend directory...').start();
      let detection;
      try {
        detection = resolveDeployDirectory(directoryArg);
        spinner.succeed(
          `Found directory: ${chalk.cyan(detection.targetPath)} ${chalk.gray(`(${detection.totalFiles} files)`)}`
        );
      } catch (err: any) {
        spinner.fail(err.message);
        process.exit(1);
      }

      // Check for index.html
      if (!detection.hasIndexHtml) {
        console.log(
          chalk.yellow('  ⚠ Warning: No "index.html" found in the root of the target directory.')
        );
        console.log(chalk.gray('    Visitors might see a 404 unless your frontend has an index.html.\n'));
      }

      // 2. Resolve Duration (TTL)
      let duration = options.time;
      if (!duration || !CONFIG.ALLOWED_DURATIONS.includes(duration as any)) {
        if (process.stdout.isTTY) {
          const response = await prompts({
            type: 'select',
            name: 'selectedDuration',
            message: 'Select deployment duration (auto-deleted when expired):',
            choices: [
              { title: '15 minutes (Default)', value: 15 },
              { title: '35 minutes', value: 35 },
              { title: '45 minutes', value: 45 },
            ],
            initial: 0,
          });

          if (!response.selectedDuration) {
            console.log(chalk.gray('\nDeployment cancelled.'));
            process.exit(0);
          }
          duration = response.selectedDuration;
        } else {
          duration = CONFIG.DEFAULT_DURATION;
        }
      }

      // 3. Resolve Machine GUID
      const machineSpinner = ora('Authenticating machine...').start();
      const machineId = await getMachineId();
      machineSpinner.succeed(`Machine verified: ${chalk.gray(machineId.substring(0, 12) + '...')}`);

      // 4. Compress directory
      const packSpinner = ora('Packaging website assets...').start();
      let packageResult;
      try {
        packageResult = await packageDirectory(detection.targetPath);
        packSpinner.succeed(
          `Packaged ${packageResult.fileCount} files (${(packageResult.sizeBytes / (1024 * 1024)).toFixed(2)} MB)`
        );
      } catch (err: any) {
        packSpinner.fail(err.message);
        process.exit(1);
      }

      // 5. Deploy to Blink Server
      const deploySpinner = ora('Deploying to Blink cloud...').start();
      let deployResult;
      let shouldReplace = options.replace || false;

      try {
        deployResult = await api.deploy({
          buffer: packageResult.buffer,
          machineId,
          duration: duration!,
          alias: options.name,
          replace: shouldReplace,
        });
      } catch (err: any) {
        deploySpinner.stop();

        // Handle active site exists error
        if (err.code === 'ACTIVE_SITE_EXISTS' && err.activeSite) {
          console.log(
            chalk.yellow(
              `\n  ⚠ You already have an active deployment: ${chalk.bold.cyan(err.activeSite.url)}`
            )
          );

          if (process.stdout.isTTY) {
            const confirm = await prompts({
              type: 'confirm',
              name: 'replace',
              message: 'Would you like to replace your active deployment?',
              initial: true,
            });

            if (confirm.replace) {
              const retrySpinner = ora('Replacing active deployment...').start();
              try {
                deployResult = await api.deploy({
                  buffer: packageResult.buffer,
                  machineId,
                  duration: duration!,
                  alias: options.name,
                  replace: true,
                });
                retrySpinner.succeed('Replacement complete!');
              } catch (retryErr: any) {
                retrySpinner.fail(retryErr.message);
                process.exit(1);
              }
            } else {
              console.log(
                chalk.gray('\nDeployment kept as-is. Run ') +
                  chalk.bold('blink delete') +
                  chalk.gray(' to remove it.\n')
              );
              process.exit(0);
            }
          } else {
            console.error(
              chalk.red(
                'Deployment rejected: active site already running. Use --replace to overwrite.\n'
              )
            );
            process.exit(1);
          }
        } else {
          deploySpinner.fail(err.message);
          process.exit(1);
        }
      }

      if (deployResult) {
        deploySpinner.succeed('Uploaded & configured!');

        // 6. Copy URL to clipboard
        const copied = await copyToClipboard(deployResult.url);

        // 7. Render success banner
        renderSuccess({
          url: deployResult.url,
          expiresAt: deployResult.expiresAt,
          durationMinutes: deployResult.durationMinutes,
          copied,
          fileCount: packageResult.fileCount,
          sizeBytes: packageResult.sizeBytes,
        });

        // 8. Optional QR code
        if (options.qr) {
          renderQrCode(deployResult.url);
        }
      }
    } catch (err: any) {
      console.error(chalk.red(`\nError: ${err.message}`));
      process.exit(1);
    }
  });

// Subcommand: blink status
program
  .command('status')
  .description('Check details of your current active Blink deployment')
  .option('--server <url>', 'Custom Blink server URL', CONFIG.DEFAULT_SERVER_URL)
  .action(async (options) => {
    try {
      renderBanner();
      const spinner = ora('Checking deployment status...').start();
      const machineId = await getMachineId();
      const api = new BlinkApi(options.server || CONFIG.DEFAULT_SERVER_URL);

      const status = await api.getStatus(machineId);
      spinner.stop();

      if (status.hasActiveSite && status.url && status.siteId && status.expiresAt) {
        renderActiveStatus({
          url: status.url,
          siteId: status.siteId,
          createdAt: status.createdAt || '',
          expiresAt: status.expiresAt,
          remainingMinutes: status.remainingMinutes || 0,
        });
      } else {
        console.log(chalk.gray('  No active deployment found for this machine.'));
        console.log(chalk.gray('  Run ') + chalk.bold.cyan('blink') + chalk.gray(' in any project folder to deploy.\n'));
      }
    } catch (err: any) {
      console.error(chalk.red(`\nError: ${err.message}`));
      process.exit(1);
    }
  });

// Subcommand: blink delete
program
  .command('delete')
  .alias('destroy')
  .description('Immediately delete your current active Blink deployment')
  .option('--server <url>', 'Custom Blink server URL', CONFIG.DEFAULT_SERVER_URL)
  .action(async (options) => {
    try {
      renderBanner();
      const machineId = await getMachineId();
      const api = new BlinkApi(options.server || CONFIG.DEFAULT_SERVER_URL);

      const spinner = ora('Deleting active deployment...').start();
      const result = await api.deleteCurrentSite(machineId);
      spinner.succeed(result.message || 'Active deployment deleted successfully.');
      console.log('');
    } catch (err: any) {
      console.error(chalk.red(`\nError: ${err.message}`));
      process.exit(1);
    }
  });

program.parse(process.argv);
