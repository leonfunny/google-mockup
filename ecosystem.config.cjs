module.exports = {
  apps: [{
    name: 'google-mockup',
    script: 'npm',
    args: 'run preview',
    cwd: '/var/www/rftools/google-mockup-app',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: '/var/www/rftools/storage/logs/google-mockup-error.log',
    out_file: '/var/www/rftools/storage/logs/google-mockup-out.log',
    time: true,
    autorestart: true,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
