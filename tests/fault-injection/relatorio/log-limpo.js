// Script auxiliar (não é teste): mostra cada erro registrado pela API em uma única
// linha, sem o stack trace do Jest. Usado por `npm run fault:report`.

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation((...args) => {
    const cenario = expect.getState().currentTestName.match(/Cenário [\w.]+/)?.[0];
    process.stdout.write(`${cenario} | falha registrada pela API: ${args.join(' ')}\n`);
  });
});
