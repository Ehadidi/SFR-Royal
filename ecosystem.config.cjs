module.exports = {
  apps: [
    {
      name: "sefer-front",
      script: "/home/sefersac/provider.sefer-sa.com/node_modules/.bin/next",
      args: "start",
      cwd: "/home/sefersac/provider.sefer-sa.com",
      exec_mode: "cluster",
      instances: 1,
      env: {
        PORT: "4969",
      },
    },
  ],
};
