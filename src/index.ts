import dotenv from 'dotenv';
import createApp from './app';
import sequelize from './config/database';

dotenv.config();

const PORT = process.env.PORT || 3000;

/**
 * Start the Express server
 */
const startServer = async () => {
  try {
    // Test database connection
    await sequelize.authenticate();
    console.log('✓ Database connection established successfully');

    // Create Express app
    const app = createApp();

    // Start listening
    app.listen(PORT, () => {
      console.log(`✓ Server is running on port ${PORT}`);
      console.log(`✓ Health check: http://localhost:${PORT}/health`);
      console.log(`✓ Interest endpoint: http://localhost:${PORT}/api/accrue-daily-interest`);
    });
  } catch (error) {
    console.error('✗ Unable to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();