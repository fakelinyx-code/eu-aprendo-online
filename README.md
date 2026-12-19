# EuAprendoOnline

Crie o site completo do portal educacional "Instituto ProSaber" em HTML, CSS (Tailwind CSS via CDN) e JavaScript puro em um único arquivo index.html, sem omitir trechos, sem abreviações e sem placeholders.

Requisitos obrigatórios:
1. Visual e layout:
   - Navbar fixa com marca "Instituto ProSaber", navegação para Vitrine, Área do Aluno (com contador de cursos matriculados), botão de identificação/login do aluno e Painel Admin.
   - Rodapé com "© 2026 Instituto ProSaber - Plataforma de Ensino e Qualificação Profissional."
   - Ícones via Font Awesome (CDN oficial: https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css).
   - Estilos de impressão (@media print) para gerar certificado em PDF/impressão sem header, footer ou modais.

2. Catálogo inicial (14 cursos):
   - Incluir exatamente os 14 cursos: Curso de Excel do Zero, Assistente Administrativo, Atendimento ao Cliente e CRM, Marketing Digital na Prática, Recursos Humanos e Depto. Pessoal, Logística e Controle de Estoque, Gestão Financeira Empresarial, Suporte Técnico e Redes, Vendas Consultivas e Negociação, Noções de Segurança do Trabalho, Power BI para Negócios, Recepção em Clínicas e Saúde, Compras e Gestão de Fornecedores e Empreendedorismo e MEI.
   - Cada curso deve ter id, titulo, categoria, cargaHoraria, preco, descricao, imagem (URL válida de placeholder, ex.: picsum.photos) e grade de etapas (aulas com exercício de múltipla escolha + explicação, e provas com 10 questões objetivas).

3. Fluxo do aluno:
   - Busca por texto e filtro por categoria na vitrine.
   - Modal de checkout simulado (PIX e Cartão) que matricula o aluno e abre a sala de aula.
   - Modal de login/identificação do aluno (nome e e-mail salvos no localStorage, refletindo no certificado).
   - Área do Aluno com barra de progresso por curso.
   - Sala de aula com menu lateral de etapas, correção de exercícios, correção de provas (nota de 0 a 10, aprovação >= 7.0) e marcação de concluída.
   - Tela de certificado com nome do aluno, curso, carga horária e botão de imprimir/salvar PDF.

4. Painel Admin:
   - Cadastrar, editar e excluir cursos.
   - Restaurar catálogo inicial de 14 cursos.
   - Exportar e importar backup completo em JSON.

5. Persistência:
   - Salvar cursos, matrículas e dados do aluno no localStorage.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/cae2b892-3755-554c-b049-07ebe859a045).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
