// A API roda em 3000 por padrão; API_URL permite apontar para outra porta sem editar o arquivo.
module.exports = {
  '/api': {
    target: process.env.API_URL ?? 'http://localhost:3000',
    changeOrigin: true,
  },
};
