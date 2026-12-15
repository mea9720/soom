import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { User } from './src/modules/users/user.entity';

const targetPhone = '09999999999';

const dataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5433,
  username: 'postgres',
  password: 'password',
  database: 'soom',
  entities: [User],
});

async function readHidden(prompt: string): Promise<string> {
  const stdin = process.stdin as any;
  const stdout = process.stdout;

  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this script from an interactive terminal.');
  }

  return new Promise((resolve, reject) => {
    let value = '';
    stdout.write(prompt);
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);
    stdin.resume();

    const finish = (error?: Error) => {
      stdin.removeListener('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === '\u0003') {
          finish(new Error('Cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          finish();
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
        } else if (character >= ' ') {
          value += character;
        }
      }
    };

    stdin.on('data', onData);
  });
}

async function resetLocalPassword() {
  let connected = false;

  try {
    const password = await readHidden(`New password for ${targetPhone}: `);
    if (password.length < 10) {
      throw new Error('Use a password with at least 10 characters.');
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error('Password is too long; bcrypt accepts at most 72 bytes.');
    }

    const confirmation = await readHidden('Confirm new password: ');
    if (password !== confirmation) {
      throw new Error('The passwords do not match. No database changes were made.');
    }

    await dataSource.initialize();
    connected = true;

    const userRepository = dataSource.getRepository(User);
    const user = await userRepository.findOneBy({ phone: targetPhone });
    if (!user) {
      throw new Error(`No account with phone ${targetPhone} exists in this local database.`);
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    await userRepository.save(user);
    console.log(`Password updated for ${targetPhone}. The password was not displayed.`);
  } finally {
    if (connected) await dataSource.destroy();
  }
}

resetLocalPassword().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unexpected error.';
  console.error(`Password reset failed: ${message}`);
  process.exitCode = 1;
});
