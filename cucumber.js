module.exports = {
  default: {
    paths: ['tests/bdd/features/**/*.feature'],
    require: ['tests/bdd/steps/**/*.js'],
    format: [
      'progress-bar',
      'html:docs/evidencias/relatorio-bdd.html',
      'json:docs/evidencias/relatorio-bdd.json',
    ],
  },
};
