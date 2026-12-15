import { DataSource } from 'typeorm';
import { User, UserRole } from './src/modules/users/user.entity';

async function promote() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: 'localhost',
    port: 5433,
    username: 'postgres',
    password: 'password',
    database: 'soom',
    entities: [User],
  });

  try {
    await dataSource.initialize();
    const userRepository = dataSource.getRepository(User);
    
    const phone = '09999999999';
    const user = await userRepository.findOneBy({ phone });

    if (user) {
      user.role = UserRole.ADMIN;
      await userRepository.save(user);
      console.log(`✅ Success: User with phone ${phone} is now an ADMIN.`);
    } else {
      console.log(`❌ Error: User with phone ${phone} not found. Please register first in the app.`);
    }
  } catch (error) {
    console.error('❌ Database connection error:', error);
  } finally {
    await dataSource.destroy();
  }
}

promote();
