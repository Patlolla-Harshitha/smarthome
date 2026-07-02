import app from './app';

const PORT = process.env.PORT || 5000;

const server = serverStart();

function serverStart() {
  return app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`🚀 SMARTHOME SERVICES IS UP AND RUNNING  `);
    console.log(`📡 Listening on http://localhost:${PORT} `);
    console.log(`=========================================`);
  });
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🤖 SIGTERM signal received. Shutting down gracefully...');
  server.close(() => {
    console.log('🛑 Server closed.');
    process.exit(0);
  });
});
