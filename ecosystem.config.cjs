module.exports = {
  apps: [
    {
      name: "wrapurs",
      script: "npm",
      args: "start",
      cwd: __dirname,
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "900M",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
        STORE_UPLOADS_IN_DB: "false",
        UPLOAD_DIR: "/var/www/wrapurs-uploads",
      },
    },
  ],
};
