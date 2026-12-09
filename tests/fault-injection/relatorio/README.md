# Scripts auxiliares do relatório de Fault Injection

Os arquivos desta pasta **não são testes**. Eles só formatam a saída dos testes de [`../services.test.js`](../services.test.js) para gerar as evidências. Os testes não dependem deles: `npm run fault` funciona sem eles.

| Arquivo | Tipo | O que faz |
|---|---|---|
| `log-limpo.js` | Setup do Jest (`setupFilesAfterEnv`) | Substitui o `console.error` da API durante os testes. Cada falha registrada aparece em uma linha, com o cenário (`Cenário 2.1 \| falha registrada pela API: ...`), em vez do bloco de stack trace que o Jest mostra por padrão. |
| `reporter.js` | Reporter do Jest (`reporters`) | Ao fim da execução, grava `docs/evidencias/relatorio-fault.md` com data, versão do Node, totais e uma tabela com o resultado e o tempo de cada cenário. |

## Como usar

Na raiz do projeto:

```bash
# Gera docs/evidencias/fault-saida.txt e docs/evidencias/relatorio-fault.md
docker compose --profile test build tests
docker compose --profile test run --rm -T tests npm run fault:report 2>&1 | tee docs/evidencias/fault-saida.txt

# Sem Docker (Node 20)
npm run fault:report
```

O script `fault:report` está definido em [`package.json`](../../../package.json) e usa os dois arquivos:

```
jest --runInBand --verbose --colors=false
  --setupFilesAfterEnv=<rootDir>/tests/fault-injection/relatorio/log-limpo.js
  --reporters=default
  --reporters=<rootDir>/tests/fault-injection/relatorio/reporter.js
```

Para usar só a saída limpa no terminal (como nos prints em `docs/evidencias/prints/`), sem gerar o Markdown:

```bash
npx jest --runInBand --verbose --setupFilesAfterEnv="<rootDir>/tests/fault-injection/relatorio/log-limpo.js"
```
