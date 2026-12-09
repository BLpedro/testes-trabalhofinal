# Teste de desempenho

## Configuração dos experimentos

| Item                                   | Valor                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoint (igual nos dois experimentos) | `GET /appointments/availability?date=2026-12-10&serviceId=1`                                                                                                             |
| Data da consulta                       | 10/12/2026, dia seguinte ao da execução, calculada pelo script (`dataFutura(1)` em `tests/performance/run.js`)                                                           |
| Ferramenta                             | autocannon 8, `tests/performance/run.js`                                                                                                                                 |
| Experimento A                          | 10 conexões simultâneas (usuários virtuais) por 60 s                                                                                                                     |
| Experimento B                          | 30 conexões simultâneas (usuários virtuais) por 60 s                                                                                                                     |
| Execução                               | Docker Compose: serviço `api` (`agendafacil-api`) e perfil `perf` (`agendafacil-perf`), na mesma rede                                                                    |
| Banco                                  | SQLite em volume Docker, recriado do zero e semeado com `npm run seed:perf` antes de cada experimento. A semente cria 4 serviços e 500 agendamentos ativos, entre 10/12/2026 e 19/02/2027. |
| Resposta do endpoint em 10/12/2026     | `{"data":"2026-12-10","serviceId":1,"duracaoMin":30,"horariosDisponiveis":["09:30","17:30"]}`                                                                            |
| Ambiente                               | Docker Desktop no Windows 11, 16 CPUs e 8 GB de memória disponíveis para o Docker; gerador de carga e API na mesma máquina                                               |

O endpoint foi escolhido por exercitar o banco: cada requisição consulta os agendamentos ativos do dia e calcula os horários livres.

Como reproduzir (detalhes no `README.md`):

```bash
docker compose down -v
docker compose up -d --wait api
docker compose exec -T api npm run seed:perf
docker compose --profile perf run --rm -T --name agendafacil-perf perf npm run perf:10
```

Para o experimento B, repetir os quatro comandos trocando `perf:10` por `perf:30`.

## Como as métricas são obtidas

- **Tempo médio:** `latency.average` do autocannon.
- **p95:** calculado pelo script a partir do tempo de cada resposta individual (evento `response`).
- **RPS:** `requests.average` do autocannon (média das amostras de 1 segundo).
- **Taxa de erros:** `(errors + timeouts + non2xx) / (requisições + errors + timeouts)`.

## Resultados

| Métrica                                   | A (10 usuários) | B (30 usuários) |
| ----------------------------------------- | --------------- | --------------- |
| Tempo médio (ms)                          | 2,21            | 7,43            |
| p95 (ms)                                  | 4,48            | 11,41           |
| RPS                                       | 3.830,44        | 3.783,24        |
| Taxa de erros (%)                         | 0               | 0               |
| Total de requisições                      | 229.795         | 226.967         |
| Latência máxima (ms), saída do autocannon | 20              | 50              |

Os tempos foram arredondados para duas casas decimais na exibição; os valores exatos estão nos arquivos JSON.

Arquivos: `tests/performance/results/resultado-10vu.json`, `resultado-30vu.json` e a saída completa do terminal em `saida-10vu.txt` e `saida-30vu.txt`. O `resultado-10vu.json` foi regravado a partir da saída original do terminal (`saida-10vu.txt`) depois de ser sobrescrito por uma execução posterior.

## Comparação 10 x 30 usuários

| Métrica       | A (10 usuários) | B (30 usuários) | Variação de A para B      |
| ------------- | --------------- | --------------- | ------------------------- |
| Tempo médio   | 2,21 ms         | 7,43 ms         | **+236,20%** (3,36 vezes) |
| p95           | 4,48 ms         | 11,41 ms        | **+154,52%** (2,55 vezes) |
| RPS           | 3.830,44        | 3.783,24        | **-1,23%**                |
| Taxa de erros | 0%              | 0%              | sem variação              |

**Vazão.** O RPS praticamente não mudou ao triplicar os usuários virtuais: caiu 1,23%, de 3.830,44 para 3.783,24, e o total de requisições passou de 229.795 para 226.967. As conexões adicionais não geraram mais trabalho concluído por segundo.

**Latência.** Com a vazão estável, o tempo extra foi todo de espera: o tempo médio subiu de 2,21 ms para 7,43 ms (+236,20%) e o p95, de 4,48 ms para 11,41 ms (+154,52%). O tempo médio acompanha a relação conexões ÷ RPS (10 ÷ 3.830,44 = 2,61 ms e 30 ÷ 3.783,24 = 7,93 ms), próxima dos valores medidos. Vazão constante com latência crescente sugere que o sistema já estava saturado com 10 usuários e que as conexões extras ficaram na fila. Isso é uma hipótese: não houve coleta de CPU nem de memória, então não se sabe se o gargalo está na API, no banco, no gerador de carga ou na disputa por CPU na mesma máquina.

**Erros.** A taxa de erros foi 0% nos dois experimentos, sem falhas, timeouts nem respostas fora de 2xx. De 10 para 30 usuários houve, portanto, degradação apenas de latência, não por falhas.

**Variação entre execuções.** A execução descartada do experimento A (2,28 ms de tempo médio, 4,73 ms de p95 e 3.604,14 RPS) diferiu da execução usada (2,21 ms, 4,48 ms e 3.830,44 RPS). No RPS, essa diferença entre duas execuções de A é maior que a diferença entre A e B (3.830,44 contra 3.783,24), então a queda de 1,23% não permite afirmar que houve perda real de vazão. Já os tempos de B ficaram bem acima dos observados nas duas execuções de A, e esse aumento é maior que a variação entre execuções.

**Limitações da comparação.** Cada experimento foi executado uma única vez, sem repetições que permitam estimar a dispersão. Além disso, o dia consultado (10/12/2026) tinha apenas 2 horários livres para o serviço 1, então a resposta é pequena e o custo medido pode diferir do de um dia com mais horários livres.

## Limitações observadas

- **Uma única execução por experimento.** Uma execução anterior do experimento A, descartada porque o container do gerador de carga ficou com nome gerado automaticamente, deu 2,28 ms de tempo médio, 4,73 ms de p95 e 3.604,14 RPS (216.220 requisições, 0% de erros). Em relação à execução usada (2,21 ms, 4,48 ms, 3.830,44 RPS) isso dá uma ideia da variação entre execuções, que não foi medida de forma sistemática.
- **Gerador de carga e API na mesma máquina e no mesmo host Docker.** Os dois competem por CPU, e a rede entre containers não representa uma rede real.
- **Dados pequenos.** Os experimentos usaram 500 agendamentos distribuídos em 72 dias, e o dia consultado já estava quase ocupado (2 horários livres para o serviço 1). Um banco maior mudaria o custo da consulta.
- **Apenas leitura.** O experimento não mede o custo de `POST /appointments` nem de cancelamentos, que escrevem no banco.
- **Uso de CPU e memória não foi coletado.** A explicação de que o limite está na API (um único processo Node.js e acesso síncrono ao SQLite com `better-sqlite3`) é uma hipótese coerente com o RPS estável, mas não foi confirmada com medição de CPU.
- **Só duas cargas.** Com apenas 10 e 30 usuários não dá para saber onde fica o ponto de saturação nem em que carga os erros começariam.

## Propostas de melhoria

1. **Medir o limite real:** repetir cada experimento várias vezes e acrescentar cargas intermediárias e maiores (por exemplo 50, 100 e 200 usuários) até aparecerem erros, registrando CPU e memória do container (`docker stats`).
2. **Rodar o gerador de carga em outra máquina**, para separar o consumo de CPU da API e do autocannon.
3. **Índice em `appointments(status, inicio)`**, hoje inexistente, para a consulta de conflitos e de disponibilidade não varrer a tabela inteira conforme ela cresce.
4. **Cache curto da resposta de disponibilidade por data e serviço**, invalidado quando um agendamento é criado ou cancelado, já que o resultado só muda nessas operações.
5. **Mais de um processo da API** (módulo `cluster` do Node.js ou várias réplicas atrás de um balanceador), aproveitando os vários núcleos. Com SQLite em arquivo, vale ligar o modo WAL (`journal_mode = WAL`) para leituras concorrentes. Para escala maior, migrar para um banco cliente-servidor.
6. **Incluir um experimento de escrita** (`POST /appointments` e cancelamento) para avaliar a contenção do SQLite sob gravações concorrentes.
