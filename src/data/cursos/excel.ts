import type { Aula, Etapa, Prova } from "../types";

/**
 * Aulas do Curso de Excel do Zero, montadas a partir da apostila "Excel do Zero" (Edição 2026)
 * de Bruno Wesley: mesma ordem de módulos e aulas, objetivos, exemplos guiados, exemplos do
 * mercado de trabalho, erros de iniciante, dicas e exercícios práticos.
 */

interface AulaExcel {
  modulo: string;
  titulo: string;
  objetivo: string;
  topicos: [titulo: string, texto: string][];
  exemplo: string;
  mercado: string;
  erros: [erro: string, comoEvitar: string][];
  praticas: string[];
  questao: [pergunta: string, opcoes: string[], correta: number, explicacao: string];
}

const M1 = "Módulo 1 — Básico";
const M2 = "Módulo 2 — Intermediário";
const M3 = "Módulo 3 — Avançado Prático";
const M4 = "Módulo 4 — Profissional";

const PASSO_A_PASSO = [
  "Abra o Excel e crie uma pasta em branco.",
  "Monte a mesma tabela do exemplo, célula por célula.",
  "Confira os valores.",
  "Aplique a formatação da aula.",
  "Salve com Ctrl+S com o nome da aula.",
  "Feche e abra de novo.",
];

const DICAS =
  "Use atalhos: Ctrl+S salva, Ctrl+Z desfaz, Ctrl+C copia, Ctrl+V cola, F4 coloca o $. Organize: título em cima, dados embaixo, total no final.";

const INTRODUCAO = `Bem-vindo ao EuAprendoOnline! Se você nunca abriu o Excel, está no lugar certo. Este curso foi feito para quem tem medo de mexer, acha que "não é bom com computador" ou já tentou e desistiu. Aqui tudo é explicado com palavras simples, com exemplo e com exercício. Você não precisa decorar nada — precisa praticar.

## Para quem é este curso?
Para iniciantes absolutos, estudantes, quem busca emprego, quem trabalha com vendas, financeiro, administrativo, loja, igreja ou negócio próprio. Você não precisa saber nada de Excel para começar.

## Como usar o curso e a apostila
1. Leia a teoria com calma (5 a 10 minutos).
2. Faça o passo a passo no computador junto com a aula.
3. Resolva os 4 exercícios práticos.
4. Faça 1 aula por dia — em 14 dias você domina o básico.
5. Antes de começar uma aula nova, revise 5 minutos a aula anterior.

## Por que aprender Excel?
O Excel é o programa mais pedido em vagas de emprego no Brasil para áreas administrativa, financeira, vendas, atendimento, loja, estoque e escritório.

## Como o curso está organizado?
- **Introdução:** por que Excel, como estudar e como não desistir.
- **Módulo 1 — Básico (Aulas 1 a 4):** conhecer o Excel, primeira planilha, formatação e fórmulas básicas.
- **Módulo 2 — Intermediário (Aulas 5 a 7):** funções, $, SE, PROCV e PROCX.
- **Módulo 3 — Avançado Prático (Aulas 8 a 11):** filtros, gráficos e Tabela Dinâmica.
- **Módulo 4 — Profissional (Aulas 12 a 14):** validação, proteção, impressão e Projeto Final.

## Como estudar para realmente aprender
Faça 1 aula por dia, no máximo 2. Leia a teoria com o computador aberto e faça junto — não só leia. Faça os 4 exercícios. Se errar, ótimo: o erro mostra onde você precisa revisar.

## O que você precisa
Um computador ou celular com Excel ou Google Planilhas (gratuito). Não precisa de computador potente.`;

const AULAS: AulaExcel[] = [
  {
    modulo: M1,
    titulo: "Conhecendo o Excel e Perdendo o Medo",
    objetivo: "Entender o que é o Excel, a tela, pastas, planilhas e salvar sem medo.",
    topicos: [
      [
        "O que é uma planilha e por que o Excel é tão usado no trabalho",
        "Uma planilha é uma grande tabela em que você guarda informações e faz contas automaticamente. Empresas usam o Excel para controlar vendas, estoque, pagamentos e listas porque ele organiza tudo em um só lugar e refaz os cálculos sozinho quando um número muda.",
      ],
      [
        "A tela do Excel: Faixa de Opções, Barra de Fórmulas, colunas, linhas e células",
        "No alto fica a Faixa de Opções, com as guias (Página Inicial, Inserir, Dados...) e seus botões. Logo abaixo está a Barra de Fórmulas, que mostra o conteúdo da célula selecionada. As colunas têm letras (A, B, C), as linhas têm números (1, 2, 3) e o encontro das duas é a célula, com endereço como A1 ou C7.",
      ],
      [
        "Pastas de Trabalho x Planilhas x Células",
        "A Pasta de Trabalho é o arquivo inteiro. Dentro dela ficam as planilhas, que aparecem como abas na parte de baixo da tela. Dentro de cada planilha ficam as células. Pense em um fichário (pasta), suas folhas (planilhas) e os quadradinhos de cada folha (células).",
      ],
      [
        "Como criar, salvar, abrir e fechar um arquivo",
        "Para criar, use Arquivo > Novo > Pasta de trabalho em branco. Para salvar, pressione Ctrl+S, escolha o local e dê um nome fácil de achar depois. Para abrir, use Arquivo > Abrir ou dê dois cliques no arquivo. Depois de salvo uma vez, basta apertar Ctrl+S de tempos em tempos.",
      ],
      [
        "A diferença entre Excel no computador, celular e online",
        "O Excel do computador é o mais completo. O Excel online funciona no navegador, é gratuito com uma conta Microsoft e salva sozinho na nuvem. O aplicativo do celular serve para consultar e fazer ajustes rápidos. O Google Planilhas é uma alternativa gratuita muito parecida.",
      ],
    ],
    exemplo:
      "Crie uma pasta chamada 'Meu Primeiro Arquivo', digite seu nome em A1, sua cidade em A2 e seu sonho em A3. Salve com Ctrl+S. Feche e abra de novo.",
    mercado:
      "Vaga real: Assistente Administrativo - 'Organizar planilhas, salvar arquivos e controlar documentos'. No primeiro dia de trabalho, seu chefe vai te pedir: 'Cria uma planilha, salva e me manda'. Se você não sabe salvar, abrir e achar o arquivo, você trava no primeiro dia. É por isso que essa aula existe. Onde você vai usar: escritório, loja, igreja, escola, recepção - em todo lugar onde tem computador.",
    erros: [
      ["Esquecer de salvar e perder tudo.", "Salve logo ao criar o arquivo e aperte Ctrl+S a cada mudança importante."],
      ["Digitar sem clicar na célula certa.", "Antes de digitar, confira o endereço da célula na Caixa de Nome, à esquerda da Barra de Fórmulas."],
      ["Confundir pasta com planilha.", "Lembre: a pasta é o arquivo; as planilhas são as abas dentro dele."],
      ["Ter medo de clicar e 'quebrar' o programa.", "Nada quebra: Ctrl+Z desfaz a última ação quantas vezes for preciso."],
    ],
    praticas: [
      "Abra o Excel e identifique: Faixa de Opções, Barra de Fórmulas, célula A1, abas e Barra de Status.",
      "Crie pasta nova, digite em A1 'EuAprendoOnline', A2 seu nome, A3 sua cidade. Salve como 'Aula 1 - Eu'.",
      "Abra o arquivo salvo, altere A2 para seu apelido, salve com Ctrl+S, feche e abra novamente.",
      "Crie 3 planilhas e renomeie as abas para Janeiro, Fevereiro e Março.",
    ],
    questao: [
      "Qual atalho salva o arquivo no Excel?",
      ["Ctrl+Z", "Ctrl+S", "Ctrl+P", "Ctrl+V"],
      1,
      "Ctrl+S salva o arquivo. Ctrl+Z desfaz, Ctrl+P abre a impressão e Ctrl+V cola.",
    ],
  },
  {
    modulo: M1,
    titulo: "Sua Primeira Planilha na Prática",
    objetivo: "Digitar dados corretamente, entender texto, número e data, ajustar colunas e organizar listas.",
    topicos: [
      [
        "Texto, número e data: como o Excel entende cada um",
        "O Excel trata cada tipo de dado de um jeito: texto serve para nomes e descrições, número serve para contas e data é um número especial que ele sabe ordenar e somar. Se um número for digitado como texto, ele não entra nas somas.",
      ],
      [
        "Alinhamento como pista: texto à esquerda, número à direita",
        "Sem nenhuma formatação, o Excel alinha texto à esquerda e números e datas à direita. Se um número ficou à esquerda, é sinal de que foi entendido como texto, geralmente por causa de um espaço ou de uma letra digitada junto.",
      ],
      [
        "Enter, Tab e setas: como se mover rápido",
        "Enter confirma e desce para a célula de baixo. Tab confirma e vai para a célula da direita, ótimo para preencher uma linha inteira. As setas movem a seleção para qualquer lado sem usar o mouse.",
      ],
      [
        "Ajustar largura de coluna e altura de linha",
        "Quando o conteúdo não cabe, dê dois cliques na divisa entre as letras das colunas e a largura se ajusta sozinha. Você também pode arrastar essa divisa. O mesmo vale para a altura das linhas, na divisa entre os números.",
      ],
      [
        "Criar sua primeira lista organizada do zero",
        "Uma boa lista tem um título em cada coluna na primeira linha, um registro por linha e nenhuma linha em branco no meio. Cada coluna guarda sempre o mesmo tipo de informação: só nomes, só quantidades, só preços.",
      ],
    ],
    exemplo: "Lista de compras. A1 PRODUTO, B1 QUANTIDADE, C1 PREÇO. A2 Arroz, B2 2, C2 25.",
    mercado:
      "Exemplo no trabalho: Estoquista / Caixa de loja. Todo dia ele digita entrada e saída de produtos: nome, quantidade, data. Se digitar número como texto, a soma do estoque sai errada e a loja pensa que tem produto e não tem. Teste de emprego: muitas entrevistas pedem 'digita essa lista aqui em 5 minutos'. Quem digita organizado passa.",
    erros: [
      ["Digitar número com espaço antes.", "O espaço transforma o número em texto. Digite só os algarismos."],
      ["Digitar número como texto e a soma falhar.", "Se o número ficou alinhado à esquerda, apague e digite de novo sem letras nem símbolos."],
      ["Ajustar só uma célula.", "A largura vale para a coluna inteira: ajuste pela divisa das letras, no cabeçalho da coluna."],
      ["Esquecer de colocar título nas colunas.", "Sem título ninguém sabe o que é cada número, e filtros e tabelas dinâmicas não funcionam direito."],
    ],
    praticas: [
      "Crie: A1 Aluno, B1 Idade. Digite 5 nomes e idades. Ajuste a coluna A.",
      "Digite 10/12/2026 e 100. Observe o alinhamento.",
      "Crie lista de 5 produtos da sua casa com quantidade e preço. Título em negrito.",
      "Apague com Delete, digite de novo, use Ctrl+Z e Ctrl+Y.",
    ],
    questao: [
      "Você digitou 250 e o valor ficou alinhado à esquerda da célula. O que isso indica?",
      ["Que o Excel entendeu o valor como texto", "Que o valor é uma data", "Que a coluna está estreita", "Que a célula está protegida"],
      0,
      "Números ficam à direita por padrão. Alinhado à esquerda, o valor foi entendido como texto e não entra nas somas.",
    ],
  },
  {
    modulo: M1,
    titulo: "Formatação Profissional",
    objetivo: "Deixar a planilha bonita, legível e profissional com cores, bordas, moeda e datas.",
    topicos: [
      [
        "Por que formatação importa no trabalho",
        "Uma planilha organizada é lida mais rápido e passa confiança nos números. A formatação não muda os valores: ela só muda a aparência para destacar o que é título, o que é dado e o que é total.",
      ],
      [
        "Cores: no máximo 2 cores + cinza",
        "Escolha uma cor para o cabeçalho e, se precisar, outra para os totais. Use cinza claro para o restante. Muitas cores cansam a vista e escondem o que é importante.",
      ],
      [
        "Moeda, porcentagem e data: como formatar números",
        "Na guia Página Inicial, grupo Número, escolha o formato: Moeda mostra R$ e duas casas decimais, Porcentagem multiplica por 100 e mostra o símbolo %, e Data Abreviada mostra dia/mês/ano. Por isso 0,85 em porcentagem aparece como 85%.",
      ],
      [
        "Bordas, preenchimento e alinhamento",
        "Selecione a tabela e aplique Todas as Bordas para separar as células. O balde de tinta define a cor de preenchimento. Os botões de alinhamento posicionam o conteúdo à esquerda, ao centro ou à direita.",
      ],
      [
        "Negrito, itálico, tamanho da fonte e centralizar",
        "Use negrito (Ctrl+N) nos títulos e totais, e evite itálico em excesso. Mantenha a fonte entre 10 e 12 para os dados e centralize os títulos das colunas.",
      ],
    ],
    exemplo:
      "Pegue a lista da Aula 2. Selecione A1:C1, pinte de azul escuro, letra branca, negrito. Coluna de preço em R$. Toda a tabela com Todas as Bordas.",
    mercado:
      "Exemplo no trabalho: Seu chefe pede um relatório para mostrar para o dono da empresa. Duas pessoas entregam o mesmo relatório: uma bagunçado, sem R$, sem bordas; outra limpo, com R$, cabeçalho azul, bordas. Quem você acha que é promovido? Planilha bonita = confiança. Planilha feia = 'será que essa conta está certa?'",
    erros: [
      ["Usar muitas cores e deixar poluído.", "Fique em duas cores mais o cinza."],
      ["Formatar como moeda um campo que é quantidade.", "R$ é só para dinheiro; quantidade fica como número comum."],
      ["Esquecer de formatar a coluna toda.", "Selecione a coluna inteira antes de aplicar o formato, para valer também nas próximas linhas."],
      ["Usar fonte muito pequena.", "Abaixo de 10 fica difícil de ler, principalmente impresso."],
    ],
    praticas: [
      "Formate sua lista da Aula 2: cabeçalho azul, letra branca, R$, bordas.",
      "Digite 0,85 e formate como %. Qual resultado? E 1,2?",
      "Crie tabela de 4 alunos com nota 8,5, 1 casa decimal e data curta.",
      "Copie a formatação com o Pincel de Formatação.",
    ],
    questao: [
      "Ao formatar a célula com o valor 0,85 como porcentagem, o que aparece?",
      ["0,85%", "8,5%", "85%", "850%"],
      2,
      "O formato de porcentagem multiplica o valor por 100 e acrescenta o símbolo: 0,85 vira 85%.",
    ],
  },
  {
    modulo: M1,
    titulo: "Fórmulas Básicas",
    objetivo: "Fazer o Excel calcular sozinho com = e SOMA.",
    topicos: [
      [
        "Toda fórmula começa com =",
        "O sinal de igual avisa ao Excel que o que vem depois é uma conta. Sem ele, o Excel entende o que você digitou como um texto qualquer e não calcula nada.",
      ],
      [
        "Os 4 operadores: + - * /",
        "Mais (+) soma, menos (-) subtrai, asterisco (*) multiplica e barra (/) divide. Por exemplo, =10*3 resulta em 30 e =10/2 resulta em 5.",
      ],
      [
        "Ordem da matemática: parênteses, multiplicação/divisão, soma/subtração",
        "O Excel resolve primeiro o que está entre parênteses, depois multiplicações e divisões e por último somas e subtrações. Por isso =50+20*2 dá 90, enquanto =(50+20)*2 dá 140.",
      ],
      [
        "Usar células no lugar de números: =B2*C2",
        "Em vez de digitar os números dentro da fórmula, aponte para as células onde eles estão. Assim, quando a quantidade ou o preço mudar, o resultado se atualiza sozinho.",
      ],
      [
        "Função SOMA e o intervalo B2:B5",
        "=SOMA(B2:B5) soma todas as células de B2 até B5. Os dois-pontos significam 'até'. É mais rápido e seguro do que escrever =B2+B3+B4+B5, e continua valendo se você inserir uma linha no meio.",
      ],
    ],
    exemplo: "Em D2 =B2*C2. Arraste. Em D6 =SOMA(D2:D5).",
    mercado:
      "Exemplo no trabalho: Caixa / Vendedor de loja. Cliente compra 2 camisas de R$ 45 + 1 calça de R$ 120. No Excel, =B2*C2 + total com SOMA, e se o cliente mudar a quantidade, o total muda sozinho. Vaga: Auxiliar Financeiro - 'Fazer fechamento de caixa e somar vendas do dia'. Sem SOMA, 1 hora na calculadora. Com SOMA, 1 minuto.",
    erros: [
      ["Esquecer o =.", "Se a fórmula aparece escrita na célula em vez do resultado, falta o sinal de igual no começo."],
      ["Escrever =B2+B3+B4 quando podia usar SOMA.", "Para três células ou mais, use SOMA com o intervalo."],
      ["Confundir * com x.", "A multiplicação no Excel é sempre o asterisco."],
      ["Não usar parênteses.", "Quando a soma precisa acontecer antes da multiplicação, coloque-a entre parênteses."],
    ],
    praticas: [
      "Na lista de compras, crie TOTAL com =QTD*PREÇO e =SOMA dos totais.",
      "Calcule =(50+20)*2 e =50+20*2. Por que diferentes?",
      "Crie A1=100, B1=20. C1 =A1-B1, D1 =A1/B1, E1 =A1*B1.",
      "Some com =SOMA(B2:B10) e depois =B2+B5.",
    ],
    questao: [
      "Qual é o resultado de =50+20*2?",
      ["140", "90", "72", "120"],
      1,
      "A multiplicação vem antes da soma: 20*2 = 40 e 50+40 = 90. Para somar primeiro, use =(50+20)*2, que dá 140.",
    ],
  },
  {
    modulo: M2,
    titulo: "Funções Essenciais",
    objetivo: "Usar funções prontas para analisar notas, vendas e listas.",
    topicos: [
      [
        "O que é uma função",
        "Função é uma fórmula pronta que tem nome. Você escreve o sinal de igual, o nome da função e, entre parênteses, os dados que ela deve usar, como em =SOMA(B2:B10).",
      ],
      ["MÉDIA", "=MÉDIA(B2:B6) soma os valores do intervalo e divide pela quantidade de números. Células vazias e textos são ignorados."],
      [
        "MÁXIMO e MÍNIMO",
        "=MÁXIMO(B2:B6) devolve o maior valor do intervalo e =MÍNIMO(B2:B6) devolve o menor. Servem para achar a maior nota, a melhor venda ou o menor preço.",
      ],
      [
        "CONT.NÚM e CONT.VALORES",
        "=CONT.NÚM conta apenas as células que têm números. =CONT.VALORES conta todas as células que não estão vazias, inclusive as que têm texto. Para contar nomes use CONT.VALORES; para contar notas lançadas use CONT.NÚM.",
      ],
      [
        "Como combinar funções em boletim",
        "Em um boletim, calcule a média de cada aluno na linha dele e arraste a fórmula para os demais. Embaixo da tabela, use MÁXIMO, MÍNIMO e CONT.VALORES para resumir a turma inteira.",
      ],
    ],
    exemplo: "Boletim. Em D2 =MÉDIA(B2:C2). Embaixo =MÁXIMO, =MÍNIMO, =CONT.VALORES.",
    mercado:
      "Exemplo no trabalho: Secretaria de escola / RH. No fim do mês, a secretária precisa: média de notas da turma, maior nota, menor nota, quantos alunos fizeram a prova. Sem função, ela soma 200 notas na calculadora. Com MÉDIA, MÁXIMO, MÍNIMO e CONT, ela faz em 2 minutos. Na entrevista perguntam: 'Você sabe MÉDIA e MÁXIMO?'",
    erros: [
      ["Incluir título no intervalo.", "Comece o intervalo na primeira linha de dados, não na linha do cabeçalho."],
      ["Usar CONT.VALORES para contar notas.", "Ela conta também textos como 'faltou'; para contar só números use CONT.NÚM."],
      ["Esquecer de arrastar.", "Depois de fazer a fórmula na primeira linha, arraste pela alça no canto da célula até a última."],
      ["Usar vírgula onde pede ponto e vírgula.", "No Excel em português, os argumentos da função são separados por ponto e vírgula."],
    ],
    praticas: [
      "Com 5 notas (7,8,9,6,10), calcule MÉDIA, MÁXIMO e MÍNIMO.",
      "Em lista com 8 nomes, use CONT.VALORES e CONT.NÚM.",
      "Crie boletim com 4 alunos, 2 notas e média.",
      "Calcule média de vendas de 6 meses, melhor e pior mês.",
    ],
    questao: [
      "Qual é a média das notas 7, 8, 9, 6 e 10?",
      ["7", "7,5", "8", "8,5"],
      2,
      "A soma das notas é 40. Dividindo por 5 notas, a média é 8, o mesmo resultado de =MÉDIA no intervalo.",
    ],
  },
  {
    modulo: M2,
    titulo: "Referência Absoluta e Relativa: O Segredo do $",
    objetivo: "Entender por que a fórmula muda ao arrastar e travar com $ e F4.",
    topicos: [
      [
        "Referência relativa: anda junto",
        "Ao arrastar uma fórmula para baixo, o Excel ajusta as referências: B2 vira B3, depois B4. É isso que permite escrever a fórmula uma vez e usá-la na coluna inteira.",
      ],
      [
        "Referência absoluta: trava com $",
        "Quando a fórmula precisa sempre olhar para a mesma célula, como a taxa de desconto, coloque $ antes da letra e do número: $F$1. Assim ela não muda ao arrastar.",
      ],
      [
        "Referência mista: $B2 e B$2",
        "Em $B2 a coluna fica travada e a linha anda. Em B$2 a linha fica travada e a coluna anda. É o que se usa em tabelas de dupla entrada, como a tabuada.",
      ],
      [
        "Tecla F4",
        "Com o cursor sobre a referência dentro da fórmula, cada toque em F4 alterna entre $B$2, B$2, $B2 e B2. Não é preciso digitar os cifrões.",
      ],
      [
        "Quando usar cada tipo",
        "Use relativa para os dados que mudam a cada linha, como preço e quantidade. Use absoluta para um valor único que serve para todos, como taxa, desconto ou cotação.",
      ],
    ],
    exemplo: "Preço em B2, desconto 10% em F1. Em C2 =B2*(1-$F$1).",
    mercado:
      "Exemplo no trabalho: Loja com promoção de 10% em tudo. Você tem 200 produtos. Sem $, você teria que digitar a fórmula 200 vezes. Com $F$1, você arrasta 1 fórmula para 200 produtos em 2 segundos e o desconto não quebra. Onde cai em prova de emprego: é a questão que mais reprova.",
    erros: [
      ["Esquecer $ no desconto fixo.", "Ao arrastar, a fórmula passa a olhar para F2, F3... que estão vazias, e o resultado sai errado."],
      ["Travar tudo com $.", "Se você travar também o preço, todas as linhas calculam o mesmo produto."],
      ["Apertar F4 no lugar errado.", "Clique primeiro na referência que quer travar, dentro da fórmula, e só então aperte F4."],
      ["Não testar arrastando.", "Depois de arrastar, clique na última célula e confira se a fórmula aponta para as células certas."],
    ],
    praticas: [
      "Preço R$100 em B2, desconto F1=10%. Calcule com $F$1 e arraste para 4 produtos.",
      "Faça SEM $ e arraste. O que acontece?",
      "Crie tabuada com =$A2*B$1.",
      "Use F4 e observe $B$2, B$2, $B2, B2.",
    ],
    questao: [
      "A taxa de desconto está em F1 e você vai arrastar a fórmula para 200 produtos. Como deve escrever a referência da taxa?",
      ["F1", "$F$1", "F$", "#F1"],
      1,
      "$F$1 trava a coluna e a linha: a fórmula continua olhando para F1 em todas as linhas.",
    ],
  },
  {
    modulo: M2,
    titulo: "Função SE",
    objetivo: "Criar decisões automáticas: APROVADO, META, BÔNUS, ESTOQUE.",
    topicos: [
      [
        "Lógica do SE",
        "A função SE faz uma pergunta e dá uma resposta para cada caso: =SE(teste; valor se for verdadeiro; valor se for falso). É como dizer: se a média for 7 ou mais, escreva APROVADO; senão, escreva REPROVADO.",
      ],
      [
        "Comparações > < >= <= = <>",
        "> é maior, < é menor, >= é maior ou igual, <= é menor ou igual, = é igual e <> é diferente. Preste atenção na diferença entre > e >=: com >7, a nota 7 fica de fora.",
      ],
      [
        "Texto sempre entre aspas",
        'Dentro da fórmula, todo texto vai entre aspas duplas, como "APROVADO". Números e referências de célula não levam aspas.',
      ],
      [
        "SE aninhado",
        `Quando há mais de duas respostas possíveis, coloque um SE dentro do outro: =SE(D2>=9;"ÓTIMO";SE(D2>=7;"BOM";"ESTUDAR MAIS")). O Excel testa na ordem e para na primeira condição verdadeira.`,
      ],
      [
        "SE com E e OU",
        "E exige que todas as condições sejam verdadeiras: =SE(E(B2>=7;C2>=75);...). OU aceita que apenas uma seja verdadeira: =SE(OU(B2>=7;C2>=7);...).",
      ],
    ],
    exemplo: 'Média em D2. Em E2 =SE(D2>=7;"APROVADO";"REPROVADO").',
    mercado:
      "Exemplo no trabalho: 1) RH / Escola: 300 alunos - quem passou? SE faz sozinho. 2) Vendas: vendedor bateu meta de R$ 1.000? SE diz 'META BATIDA' ou 'ABAIXO'. 3) Estoque: produto com menos de 5 unidades? SE diz 'COMPRAR'. Seu chefe não quer que você olhe 300 linhas uma por uma. Ele quer que o Excel avise.",
    erros: [
      ["Esquecer aspas.", "Sem aspas no texto o Excel mostra o erro #NOME?."],
      ["Esquecer ponto e vírgula.", "As três partes do SE são separadas por ponto e vírgula."],
      ["Usar >= no lugar de >.", "Teste a fórmula com o valor exato do limite, como a nota 7, para ver se o resultado é o esperado."],
      ["Aninhar muitos SE.", "Com mais de três níveis a fórmula fica difícil de ler; nesses casos prefira uma tabela com PROCV."],
    ],
    praticas: [
      "Boletim: média >=7 APROVADO, senão REPROVADO, 5 alunos.",
      "Vendas >=R$1.000 'META BATIDA', senão 'ABAIXO'.",
      "SE aninhado: >=9 'ÓTIMO', >=7 'BOM', senão 'ESTUDAR MAIS'.",
      "Estoque <5 'COMPRAR', senão 'OK', 6 produtos.",
    ],
    questao: [
      'Com a fórmula =SE(D2>=7;"APROVADO";"REPROVADO") e D2 igual a 7, o que aparece?',
      ["REPROVADO", "APROVADO", "#NOME?", "7"],
      1,
      "O teste é maior ou igual a 7. Como 7 é igual a 7, a condição é verdadeira e aparece APROVADO.",
    ],
  },
  {
    modulo: M3,
    titulo: "PROCV e PROCX",
    objetivo: "Buscar preço, nome ou dado a partir de um código.",
    topicos: [
      [
        "Problema que PROCV resolve",
        "Você tem uma tabela com códigos e preços e, em outro lugar, quer digitar só o código e ver o preço aparecer. O PROCV procura o código na tabela e traz a informação que está na mesma linha.",
      ],
      [
        "PROCV: o que, onde, qual coluna, 0",
        "=PROCV(B2;$E$2:$F$10;2;0) tem quatro partes: o que procurar (B2), onde procurar (a tabela), de qual coluna da tabela trazer a resposta (2) e o 0, que pede correspondência exata. O valor procurado precisa estar na primeira coluna da tabela.",
      ],
      [
        "PROCX: versão mais moderna",
        "=PROCX(B2;E2:E10;F2:F10) é mais simples: o que procurar, a coluna onde procurar e a coluna de onde trazer a resposta. Já busca por correspondência exata e funciona mesmo quando a resposta está à esquerda. Existe nas versões mais novas do Excel.",
      ],
      [
        "Erro #N/D",
        "#N/D significa que o valor procurado não foi encontrado. As causas mais comuns são código inexistente, espaço digitado a mais ou número guardado como texto.",
      ],
      [
        "Travar intervalo com $",
        "Ao arrastar o PROCV para baixo, a tabela de busca precisa ficar parada. Por isso o intervalo é escrito com $: $E$2:$F$10.",
      ],
    ],
    exemplo: "Em C2 =PROCV(B2;$E$2:$F$10;2;0). Com PROCX: =PROCX(B2;E2:E10;F2:F10).",
    mercado:
      "Exemplo no trabalho: Caixa de farmácia / loja. Cliente chega com código 102. O caixa digita 102 e o preço aparece sozinho - é PROCV. Em escritório, é igual: digita CPF e aparece nome, digita código do produto e aparece preço. Em vaga de Assistente Administrativo, quase sempre pedem: 'Sabe PROCV?'",
    erros: [
      ["Esquecer o 0.", "Sem o 0 no final, o PROCV faz busca aproximada e pode trazer o preço de outro produto."],
      ["Não travar intervalo.", "Use $ na tabela de busca, senão ela desce junto ao arrastar e os últimos códigos deixam de ser encontrados."],
      ["Procurar código com espaço.", "'102 ' com espaço é diferente de '102'. Confira se não há espaços sobrando."],
      ["Não tratar #N/D.", 'Envolva a fórmula com SEERRO para mostrar uma mensagem amigável: =SEERRO(PROCV(...);"Código não encontrado").'],
    ],
    praticas: [
      "Tabela 1=Caneta R$2, 2=Caderno R$15, 3=Mochila R$80. Busque preço do código 2.",
      "Refaça com PROCX.",
      "Busca por nome: digite CPF e traga nome com PROCV.",
      "Provoque #N/D com código 99. Corrija com SEERRO.",
    ],
    questao: [
      "Em =PROCV(B2;$E$2:$F$10;2;0), para que serve o 0 no final?",
      ["Para arredondar o resultado", "Para pedir correspondência exata", "Para trazer a primeira coluna", "Para ignorar erros"],
      1,
      "O 0 (ou FALSO) faz o PROCV procurar exatamente o valor informado. Sem ele, a busca é aproximada.",
    ],
  },
  {
    modulo: M3,
    titulo: "Classificar, Filtrar e Remover Duplicatas",
    objetivo: "Organizar listas grandes em segundos.",
    topicos: [
      [
        "Classificar A-Z e maior para menor",
        "Na guia Dados, Classificar coloca a lista em ordem: textos de A a Z ou de Z a A, números do menor para o maior ou do maior para o menor, e datas da mais antiga para a mais recente.",
      ],
      [
        "Filtrar: ver só o que interessa",
        "Dados > Filtro coloca uma setinha em cada título de coluna. Por ela você escolhe o que quer ver. As outras linhas ficam apenas escondidas, não são apagadas.",
      ],
      [
        "Filtro de número e texto",
        "Além de marcar itens na lista, há filtros prontos: para números, 'Maior do que', 'Entre' e '10 primeiros'; para textos, 'Contém' e 'Começa com'.",
      ],
      [
        "Remover duplicatas",
        "Dados > Remover Duplicatas apaga as linhas repetidas e mantém a primeira ocorrência. Você escolhe quais colunas devem ser comparadas para decidir o que é repetido.",
      ],
      [
        "Regra: sempre expandir seleção",
        "Ao classificar, o Excel pergunta se deve expandir a seleção. Responda sim: assim cada linha anda inteira e o nome continua ao lado do seu próprio valor.",
      ],
    ],
    exemplo: "Tabela vendas. Dados > Filtro, marque só Janeiro. Classifique por Valor maior para menor.",
    mercado:
      "Exemplo no trabalho: Atendimento / Vendas com lista de 2.000 clientes. Chefe pede: 'Me mostra só os clientes de Maranguape que compraram em Janeiro'. Sem filtro, você rola 2.000 linhas. Com filtro, 3 cliques. Lista duplicada: mesmo cliente 3 vezes. Sem remover duplicatas, você manda 3 mensagens para a mesma pessoa.",
    erros: [
      ["Classificar só uma coluna.", "Isso embaralha os dados: os nomes mudam de lugar e os valores ficam. Sempre expanda a seleção."],
      ["Esquecer de limpar filtro.", "Com filtro ligado parece que faltam dados. Use Dados > Limpar antes de continuar."],
      ["Remover duplicatas sem cópia.", "A remoção apaga de verdade. Faça antes uma cópia da planilha."],
      ["Somar só visível.", "SOMA considera também as linhas escondidas pelo filtro. Para somar só o que está visível use SUBTOTAL(109;intervalo)."],
    ],
    praticas: [
      "Lista com 10 nomes, classifique A-Z.",
      "Tabela vendas, filtre só Janeiro.",
      "Nomes duplicados Maria, João, Maria, Ana, João. Remova duplicatas.",
      "Filtre produtos >R$50.",
    ],
    questao: [
      "O que acontece com as linhas que não atendem ao filtro?",
      ["São apagadas da planilha", "Ficam escondidas, mas continuam na planilha", "Vão para outra aba", "Ficam em vermelho"],
      1,
      "O filtro só esconde as linhas. Ao limpar o filtro, todas voltam a aparecer.",
    ],
  },
  {
    modulo: M3,
    titulo: "Gráficos que Impressionam",
    objetivo: "Criar gráficos de coluna, pizza e linha.",
    topicos: [
      [
        "Qual gráfico usar",
        "Colunas comparam valores entre categorias, como vendas por mês. Linhas mostram a evolução ao longo do tempo. Pizza mostra a participação de cada parte no total e só funciona bem com poucas fatias.",
      ],
      [
        "Como selecionar dados",
        "Selecione os títulos e os valores, sem a linha de total. Depois vá em Inserir e escolha o tipo de gráfico. Para selecionar colunas que não estão lado a lado, segure Ctrl.",
      ],
      [
        "Título, rótulos e legenda",
        "O título diz o que o gráfico mostra. Os rótulos de dados exibem o valor em cada coluna ou fatia. A legenda explica as cores quando há mais de uma série. Tudo isso fica no botão + ao lado do gráfico.",
      ],
      [
        "Cores, sem 3D",
        "Use poucas cores e destaque apenas o que importa. Evite efeitos 3D: eles distorcem os tamanhos e dificultam a comparação.",
      ],
      [
        "Gráfico como comunicação",
        "Um bom gráfico responde a uma pergunta em poucos segundos. Antes de criar, decida qual mensagem quer passar, como 'as vendas cresceram em junho'.",
      ],
    ],
    exemplo: "Vendas Jan-Jun, Inserir > Gráfico de Coluna, Título e Rótulos. Título 'Vendas por Mês'.",
    mercado:
      "Exemplo no trabalho: Reunião com o dono da empresa. Ele não vai ler 200 linhas de vendas. Ele quer ver em 5 segundos: 'Vendeu mais em qual mês? Caiu quando?' Gráfico de coluna mostra isso. Quem faz gráfico bom é chamado para reunião. Quem só entrega tabela cheia de número, ninguém lê.",
    erros: [
      ["Pizza com 15 fatias.", "Use pizza com no máximo cinco fatias; acima disso prefira colunas ou barras."],
      ["3D que distorce.", "Escolha sempre a versão 2D do gráfico."],
      ["Gráfico sem título.", "Sem título ninguém sabe o que está vendo. Escreva o assunto e o período."],
      ["Selecionar total junto.", "A coluna do total fica gigante e achata as demais. Deixe o total fora da seleção."],
    ],
    praticas: [
      "Vendas Jan-Jun (100,150,120,200,180,220). Gráfico coluna.",
      "Mesmos dados em linha.",
      "Caneta 40%, Caderno 35%, Mochila 25%. Pizza com %.",
      "Mude cor e título para 'Minhas Vendas - 2026'.",
    ],
    questao: [
      "Qual gráfico é o mais indicado para mostrar a participação de 3 produtos no total de vendas?",
      ["Linhas", "Pizza", "Dispersão", "Área 3D"],
      1,
      "A pizza mostra quanto cada parte representa do total e funciona bem com poucas fatias.",
    ],
  },
  {
    modulo: M3,
    titulo: "Tabelas Dinâmicas",
    objetivo: "Resumir mil linhas em segundos.",
    topicos: [
      [
        "O que é Tabela Dinâmica",
        "É uma ferramenta que resume uma lista grande sem nenhuma fórmula: soma, conta e agrupa os dados conforme você arrasta os campos. A lista original não é alterada.",
      ],
      [
        "Linhas, Colunas, Valores e Filtros",
        "Linhas define o que aparece na lateral, como os vendedores. Colunas define o que aparece no topo, como os meses. Valores é o número que será somado ou contado. Filtros permite mostrar apenas uma parte, como um único produto.",
      ],
      [
        "Arrastar campos",
        "Cada título de coluna da sua lista vira um campo. Basta arrastá-lo para uma das quatro áreas. Se não gostar do resultado, arraste para outra área ou para fora.",
      ],
      [
        "Mudar Soma para Contagem e Média",
        "Clique no campo dentro da área Valores e escolha Configurações do Campo de Valor. Ali você troca Soma por Contagem, Média, Máximo ou Mínimo.",
      ],
      [
        "Atualizar dinâmica",
        "A Tabela Dinâmica não muda sozinha quando a lista original muda. Clique nela com o botão direito e escolha Atualizar.",
      ],
    ],
    exemplo:
      "Tabela vendas, Inserir > Tabela Dinâmica > OK. Arraste VENDEDOR para Linhas, VALOR para Valores.",
    mercado:
      "Exemplo no trabalho - a função que mais paga salário: Gerente pede: 'Quanto cada vendedor vendeu esse mês? E por produto? E por mês?' São 1.000 linhas. Sem Tabela Dinâmica, você leva 2 horas. Com Tabela Dinâmica, 2 minutos. Em vaga de Analista / Assistente Financeiro, Tabela Dinâmica é quase obrigatória.",
    erros: [
      ["Cabeçalho com célula vazia.", "Toda coluna da lista precisa de um título, senão o Excel não cria a Tabela Dinâmica."],
      ["Não atualizar.", "Depois de mudar a lista, use o botão direito > Atualizar."],
      ["Arrastar campo errado.", "Textos vão em Linhas ou Colunas; números vão em Valores."],
      ["Esquecer formatar como moeda.", "Formate os valores em R$ pelas Configurações do Campo de Valor > Formato do Número."],
    ],
    praticas: [
      "Tabela 12 vendas. Dinâmica total por vendedor.",
      "Total por produto. Qual vendeu mais?",
      "Adicione MÊS nas colunas.",
      "Mude Soma para Contagem.",
    ],
    questao: [
      "Para ver o total vendido por vendedor, onde deve ficar o campo VALOR na Tabela Dinâmica?",
      ["Em Linhas", "Em Filtros", "Em Valores", "Em Colunas"],
      2,
      "O campo numérico vai em Valores, onde é somado. O campo VENDEDOR vai em Linhas.",
    ],
  },
  {
    modulo: M4,
    titulo: "Validação, Proteção e Correção de Erros",
    objetivo: "Deixar planilha à prova de erros.",
    topicos: [
      [
        "Validação lista Sim/Não",
        "Em Dados > Validação de Dados, escolha Lista e digite Sim;Não. A célula passa a mostrar uma setinha com as opções e não aceita outro valor.",
      ],
      [
        "Validação número 0 a 10",
        "Na mesma janela, escolha Decimal (ou Número inteiro), 'está entre', mínimo 0 e máximo 10. Se alguém tentar digitar 15, o Excel recusa e mostra um aviso.",
      ],
      [
        "Proteção de planilha",
        "Por padrão, todas as células estão travadas, mas isso só vale depois que a planilha é protegida. Primeiro destrave as células que podem ser preenchidas (Formatar Células > Proteção) e depois use Revisão > Proteger Planilha.",
      ],
      [
        "Erros #DIV/0!, #VALOR!, #####, #N/D",
        "#DIV/0! é divisão por zero ou por célula vazia. #VALOR! é texto usado no lugar de número. ##### significa apenas que a coluna está estreita demais. #N/D é valor não encontrado em uma busca.",
      ],
      [
        "SEERRO",
        '=SEERRO(fórmula;"mensagem") mostra o resultado normal da fórmula e, se ela der erro, mostra a mensagem que você escolheu no lugar do código de erro.',
      ],
    ],
    exemplo:
      'Coluna Pago?, Validação Lista Sim;Não. Proteção: desmarque Travada, Revisão > Proteger. =SEERRO(10/0;"Confira os valores").',
    mercado:
      "Exemplo no trabalho: Financeiro. Um colega digita 'Simm' em vez de 'Sim', ou digita nota 15 em vez de 10, ou apaga uma fórmula sem querer. O relatório vai errado para o chefe e quem leva bronca é você. Com validação, o Excel não deixa digitar errado. Com proteção, ninguém apaga fórmula.",
    erros: [
      ["Proteger sem liberar célula.", "Antes de proteger, destrave as células de digitação, senão ninguém consegue preencher nada."],
      ["Criar validação e não avisar.", "Use a aba Mensagem de Entrada para explicar o que a célula aceita."],
      ["Deixar #DIV/0! visível.", "Envolva a fórmula com SEERRO."],
      ["Usar senha e esquecer.", "Não há como recuperar a senha de proteção. Anote em lugar seguro ou proteja sem senha."],
    ],
    praticas: [
      "Crie lista Sim/Não na coluna 'Pago?'.",
      "Validação 0 a 10 na Nota. Tente 15.",
      "Proteja deixando só valores editáveis.",
      "Corrija =10/0 com SEERRO.",
    ],
    questao: [
      "O que significa quando a célula mostra ##### ?",
      ["A fórmula está errada", "A coluna está estreita para mostrar o valor", "O valor foi apagado", "A planilha está protegida"],
      1,
      "##### não é erro de cálculo: basta alargar a coluna para o valor aparecer.",
    ],
  },
  {
    modulo: M4,
    titulo: "Impressão Perfeita e PDF Profissional",
    objetivo: "Imprimir sem cortar, repetir cabeçalho e salvar em PDF.",
    topicos: [
      [
        "Visualizar com Ctrl+P",
        "Ctrl+P abre a tela de impressão com a prévia de como a planilha vai sair no papel. Confira ali quantas páginas serão usadas e se alguma coluna foi cortada.",
      ],
      [
        "Orientação retrato x paisagem",
        "Retrato é a folha em pé, boa para listas compridas e estreitas. Paisagem é a folha deitada, boa para tabelas com muitas colunas.",
      ],
      [
        "Margens e ajustar à página",
        "Margens Estreitas aproveitam melhor a folha. Na própria tela de impressão, a opção 'Ajustar todas as colunas em uma página' reduz a tabela para caber na largura.",
      ],
      [
        "Repetir títulos",
        "Em Layout da Página > Imprimir Títulos, no campo 'Linhas a repetir na parte superior', informe $1:$1. O cabeçalho passa a aparecer em todas as páginas.",
      ],
      [
        "Salvar como PDF",
        "Use Arquivo > Salvar como (ou Exportar) e escolha o tipo PDF. O arquivo abre igual em qualquer celular ou computador e ninguém altera os números.",
      ],
    ],
    exemplo:
      "Ctrl+P. Se cortar, Layout > Paisagem, Margens Estreitas, Ajustar colunas em uma página. Repetir $1:$1.",
    mercado:
      "Exemplo no trabalho: Você envia relatório para o chefe no WhatsApp. Se enviar em Excel, ele abre no celular e fica todo cortado. Se enviar em PDF, abre bonito, não desconfigura e ninguém mexe nos seus números. Regra profissional: para mostrar, PDF. Para trabalhar junto, Excel.",
    erros: [
      ["Imprimir sem visualizar.", "Sempre olhe a prévia com Ctrl+P antes de mandar para a impressora."],
      ["Cabeçalho só na 1ª página.", "Configure a repetição dos títulos em Imprimir Títulos."],
      ["Enviar Excel quando devia ser PDF.", "Para apenas mostrar um relatório, envie em PDF."],
      ["Relatório em 5 páginas cortadas.", "Use paisagem e ajuste as colunas para uma página de largura."],
    ],
    praticas: [
      "Aperte Ctrl+P. Está cortando? Ajuste para Paisagem.",
      "Configure 1 página de largura e repita cabeçalho.",
      "Salve como PDF 'Relatório - EuAprendoOnline'.",
      "Adicione cabeçalho com nome e rodapé com data.",
    ],
    questao: [
      "Você vai enviar um relatório pronto para o chefe ler no celular. Qual formato é o mais indicado?",
      ["Arquivo do Excel", "PDF", "Foto da tela", "Arquivo de texto"],
      1,
      "O PDF abre igual em qualquer aparelho, não desconfigura e não permite alterar os números.",
    ],
  },
  {
    modulo: M4,
    titulo: "Projeto Final: Controle Financeiro Completo",
    objetivo: "Juntar tudo em projeto real para portfólio.",
    topicos: [
      [
        "Estrutura Entradas, Saídas, Resumo",
        "O projeto tem três abas. Em Entradas você lança o que recebeu; em Saídas, o que pagou; em Resumo ficam os totais e o saldo, calculados a partir das outras duas.",
      ],
      [
        "SOMA, SE, Validação, Dinâmica e Gráfico",
        "Cada recurso do curso tem um papel: SOMA calcula os totais, SE mostra se o saldo é positivo ou negativo, a Validação cria a lista Sim/Não na coluna Pago?, a Tabela Dinâmica resume os gastos por categoria e o gráfico mostra esse resumo.",
      ],
      [
        "Formatação Condicional verde/vermelho",
        "Em Página Inicial > Formatação Condicional > Realçar Regras das Células, crie uma regra para pintar de verde quando o saldo for maior ou igual a zero e outra para pintar de vermelho quando for menor.",
      ],
      [
        "Checklist de entrega",
        "Antes de entregar, confira: os totais usam fórmulas e não números digitados, as referências fixas têm $, os valores estão em R$, o gráfico tem título e o arquivo foi salvo também em PDF.",
      ],
      [
        "Como apresentar em entrevista",
        "Leve o PDF e o arquivo do Excel. Explique em um minuto qual problema a planilha resolve e mostre uma fórmula funcionando ao mudar um valor.",
      ],
    ],
    exemplo:
      'Entradas, Saídas + Pago?, Resumo: Total Entradas =SOMA, Saldo, Status =SE(Saldo>=0;"POSITIVO";"NEGATIVO"). Dinâmica + pizza. Salve em PDF.',
    mercado:
      "Exemplo no trabalho - use na entrevista: O entrevistador pergunta: 'Você sabe Excel?' Todo mundo diz 'sei'. Você diz: 'Sei, olha meu Projeto Final'. E mostra: Entradas, Saídas, Resumo com Saldo, SE, Validação, Tabela Dinâmica e Gráfico em PDF. Pronto, você provou. Esse projeto serve para: loja, igreja, negócio próprio, salão, MEI, e para entrevista de Assistente Administrativo, Financeiro e Vendas.",
    erros: [
      ["Projeto só com valores, sem fórmulas.", "Totais digitados à mão não se atualizam. Use SOMA e as demais funções."],
      ["Esquecer $.", "Confira as referências fixas antes de arrastar as fórmulas."],
      ["Resumo sem formatação.", "Aplique R$, negrito nos totais e as cores do saldo."],
      ["Não salvar em PDF.", "É o PDF que você vai mostrar na entrevista. Salve as duas versões."],
    ],
    praticas: [
      "Crie 3 abas com 5 lançamentos em cada.",
      "No Resumo, Total Entradas, Saídas e Saldo com SOMA.",
      "Adicione SE e Formatação Condicional.",
      "Crie Dinâmica + pizza e salve em PDF.",
    ],
    questao: [
      "No Resumo, qual fórmula mostra POSITIVO quando o saldo em B4 é zero ou maior?",
      ['=SE(B4>=0;"POSITIVO";"NEGATIVO")', '=SOMA(B4;"POSITIVO")', "=SE(B4;POSITIVO;NEGATIVO)", '=PROCV(B4;"POSITIVO";0)'],
      0,
      "O SE testa se o saldo é maior ou igual a zero e devolve um texto para cada caso, sempre entre aspas.",
    ],
  },
];

function conteudoDaAula(aula: AulaExcel): string {
  return [
    `**Objetivo:** ${aula.objetivo}`,
    "## Teoria — leia com calma, com o Excel aberto",
    ...aula.topicos.flatMap(([titulo, texto], i) => [`### ${i + 1}. ${titulo}`, texto]),
    "## Exemplo guiado — faça junto",
    aula.exemplo,
    `> **No mercado de trabalho — onde você vai usar isso.** ${aula.mercado}`,
    "## Passo a passo detalhado",
    ...PASSO_A_PASSO.map((passo, i) => `${i + 1}. ${passo}`),
    "## Erros que todo iniciante comete (e como evitar)",
    ...aula.erros.map(([erro, comoEvitar]) => `- **${erro}** ${comoEvitar}`),
    "## Dicas do professor",
    DICAS,
    "## Resumo rápido da aula",
    `Nesta aula você aprendeu: ${aula.objetivo}`,
    "## Exercícios práticos — faça no Excel",
    ...aula.praticas.map((pratica, i) => `${i + 1}. ${pratica}`),
  ].join("\n");
}


const PROVA_REVISAO_EXCEL: [string, string[], number][] = [
  ["Qual é a diferença entre Pasta de Trabalho e Planilha no Excel?", ["Pasta é uma célula; planilha é a linha", "Pasta de Trabalho é o arquivo; planilhas são as abas dentro dele", "São nomes diferentes para a mesma coisa", "Planilha é o arquivo; pasta é o gráfico"], 1],
  ["Quando um número digitado fica alinhado à esquerda da célula por padrão, o que isso indica?", ["Que o Excel o entendeu como texto", "Que ele está em formato de moeda", "Que a fórmula está correta", "Que ele é negativo"], 0],
  ["Ao formatar o valor 0,45 como Porcentagem, o que aparece na célula?", ["0,45%", "4,5%", "45%", "450%"], 2],
  ["Qual é o resultado da fórmula =10+5*2 no Excel?", ["30", "20", "17", "25"], 1],
  ["Qual função conta apenas as células que contêm números em um intervalo?", ["=CONT.VALORES()", "=SOMA()", "=CONT.NÚM()", "=MÉDIA()"], 2],
  ["Para calcular a média das células B2 até B6, qual fórmula usar?", ["=MÉDIA(B2:B6)", "=SOMA(B2:B6)", "=MED(B2;B6)", "=MÁXIMO(B2:B6)"], 0],
  ["Qual tecla alterna os tipos de cifrão ($B$2, B$2, $B2, B2) dentro da fórmula?", ["F2", "F4", "F5", "F9"], 1],
  ["Em =SE(C2>=7;\"Aprovado\";\"Reprovado\"), o que aparece se C2 for 6,5?", ["Aprovado", "Reprovado", "6,5", "#NOME?"], 1],
  ["Para que textos dentro da função SE funcionem sem erro #NOME?, eles devem ficar:", ["Entre parênteses", "Entre aspas duplas", "Em negrito", "Com sinal de $"], 1],
  ["Qual é a finalidade de uma fórmula no Excel?", ["Executar um cálculo ou uma operação automaticamente", "Alterar a cor da planilha", "Criar uma nova pasta no computador", "Proteger o arquivo com senha"], 0],
];

export function aulasDoExcel(cursoId: string): Etapa[] {
  const introducao: Aula = {
    id: `${cursoId}-introducao`,
    tipo: "aula",
    modulo: "Introdução",
    titulo: "Introdução: Comece Aqui",
    conteudo: INTRODUCAO,
  };
  const aulas = AULAS.map((aula, i): Aula => {
    const [pergunta, opcoes, correta, explicacao] = aula.questao;
    return {
      id: `${cursoId}-aula-${i + 1}`,
      tipo: "aula",
      modulo: aula.modulo,
      titulo: `Aula ${i + 1}: ${aula.titulo}`,
      conteudo: conteudoDaAula(aula),
      exercicio: { pergunta, opcoes, correta, explicacao },
    };
  });
  const provaRevisao: Prova = {
    id: `${cursoId}-prova-revisao`,
    tipo: "prova",
    modulo: "Revisão do Curso",
    titulo: "Prova de Revisão",
    questoes: PROVA_REVISAO_EXCEL.map(([pergunta, opcoes, correta]) => ({ pergunta, opcoes, correta })),
  };
  return [introducao, ...aulas.slice(0, 7), provaRevisao, ...aulas.slice(7)];
}
