interface CertificadoInstitucionalProps {
  nomeAluno: string;
  curso: string;
  cargaHoraria: number;
  emitidoEm: string;
  codigo: string;
}

function EmblemaEAO() {
  return (
    <svg
      className="certificado-emblema"
      viewBox="0 0 300 176"
      role="img"
      aria-label="Emblema EuAprendoOnline"
    >
      <defs>
        <linearGradient id="eao-dourado" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f4dc8c" />
          <stop offset=".48" stopColor="#c59b27" />
          <stop offset="1" stopColor="#8c6715" />
        </linearGradient>
        <linearGradient id="eao-escudo" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#123a70" />
          <stop offset="1" stopColor="#061a38" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#eao-dourado)" strokeLinecap="round" strokeWidth="3">
        <path d="M75 132C40 116 31 79 46 43M225 132c35-16 44-53 29-89" />
        <path d="M56 105c-14-2-23-11-25-24 13 1 22 9 25 24ZM47 79C33 76 25 66 25 53c13 3 21 12 22 26ZM52 54C40 48 36 37 40 25c11 7 16 17 12 29ZM71 124c-13 3-24-2-31-13 13-3 24 2 31 13ZM244 105c14-2 23-11 25-24-13 1-22 9-25 24ZM253 79c14-3 22-13 22-26-13 3-21 12-22 26ZM248 54c12-6 16-17 12-29-11 7-16 17-12 29ZM229 124c13 3 24-2 31-13-13-3-24 2-31 13Z" />
      </g>
      <path
        d="M150 14 207 34v48c0 38-25 63-57 79-32-16-57-41-57-79V34l57-20Z"
        fill="url(#eao-escudo)"
        stroke="url(#eao-dourado)"
        strokeWidth="5"
      />
      <path
        d="M150 23 198 40v42c0 30-19 51-48 67-29-16-48-37-48-67V40l48-17Z"
        fill="none"
        stroke="#f4dc8c"
        strokeOpacity=".65"
      />
      <path d="M107 48h86v8h-86z" fill="url(#eao-dourado)" opacity=".8" />
      <text
        x="150"
        y="111"
        fill="url(#eao-dourado)"
        fontFamily="Georgia, serif"
        fontSize="50"
        fontWeight="700"
        letterSpacing="3"
        textAnchor="middle"
      >
        EAO
      </text>
      <path d="M76 137Q150 169 224 137l-9 20q-65 26-130 0l-9-20Z" fill="url(#eao-dourado)" />
      <text
        x="150"
        y="153"
        fill="#09244b"
        fontFamily="Georgia, serif"
        fontSize="12"
        fontWeight="700"
        letterSpacing="1.5"
        textAnchor="middle"
      >
        EUAPRENDOONLINE
      </text>
    </svg>
  );
}

function Medalha() {
  return (
    <svg className="certificado-medalha" viewBox="0 0 120 156" aria-hidden="true">
      <defs>
        <radialGradient id="medalha-brilho" cx=".35" cy=".28" r=".75">
          <stop offset="0" stopColor="#fff7ca" />
          <stop offset=".45" stopColor="#e6c266" />
          <stop offset="1" stopColor="#966e17" />
        </radialGradient>
      </defs>
      <path d="m31 66 6 80 22-17 22 17 7-80Z" fill="#09244b" stroke="#c59b27" strokeWidth="3" />
      <path d="m48 67 11 67 13-67Z" fill="#c59b27" opacity=".8" />
      <circle cx="60" cy="49" r="39" fill="#09244b" stroke="#c59b27" strokeWidth="5" />
      <circle cx="60" cy="49" r="30" fill="url(#medalha-brilho)" stroke="#fff0b0" strokeWidth="2" />
      <circle cx="60" cy="49" r="22" fill="none" stroke="#8c6715" strokeWidth="2" />
      <path
        d="m60 29 5.7 11.6 12.8 1.9-9.2 9 2.2 12.7L60 58.2l-11.5 6 2.2-12.7-9.2-9 12.8-1.9L60 29Z"
        fill="#09244b"
      />
      <circle cx="60" cy="49" r="4" fill="#f4dc8c" />
    </svg>
  );
}

function OndasDouradas() {
  return (
    <svg
      className="certificado-ondas"
      viewBox="0 0 1400 990"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ondas-ouro" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#e6c266" stopOpacity=".08" />
          <stop offset=".45" stopColor="#b8860b" stopOpacity=".55" />
          <stop offset="1" stopColor="#e6c266" stopOpacity=".12" />
        </linearGradient>
        <radialGradient id="pontos-ouro">
          <stop offset="0" stopColor="#c59b27" stopOpacity=".45" />
          <stop offset="1" stopColor="#c59b27" stopOpacity="0" />
        </radialGradient>
        <pattern id="textura-pontilhada" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#b8860b" fillOpacity=".45" />
        </pattern>
      </defs>
      <path
        d="M900 0h500v355c-91-123-170-160-289-174-96-11-154-62-211-181Z"
        fill="url(#ondas-ouro)"
      />
      <path
        d="M990 0c52 97 120 145 221 162 82 14 139 45 189 111M1040 0c56 79 124 118 216 135 59 11 106 31 144 66M1110 0c46 53 94 79 163 94 50 11 88 24 127 49"
        fill="none"
        stroke="#b8860b"
        strokeOpacity=".65"
        strokeWidth="2"
      />
      <path d="M0 638c132 124 220 166 345 177 113 10 200 65 278 175H0Z" fill="url(#ondas-ouro)" />
      <path
        d="M0 708c111 88 192 121 306 132 94 9 164 47 240 124M0 769c93 64 163 89 260 98 77 7 137 30 205 79M0 838c72 39 135 54 215 61 66 6 115 18 174 49"
        fill="none"
        stroke="#b8860b"
        strokeOpacity=".65"
        strokeWidth="2"
      />
      <path
        d="M1120 22h280v292c-69-81-138-112-235-126-40-6-75-18-108-38V22ZM0 684c100 78 184 112 300 123 89 9 151 43 219 113H0V684Z"
        fill="url(#textura-pontilhada)"
        opacity=".8"
      />
      <ellipse cx="1240" cy="130" rx="230" ry="170" fill="url(#pontos-ouro)" />
      <ellipse cx="175" cy="845" rx="250" ry="150" fill="url(#pontos-ouro)" />
      <g fill="none" stroke="#c59b27" strokeOpacity=".72" strokeWidth="2">
        <path d="M1320 22c-45 82-105 121-193 142M1372 53c-35 88-90 143-173 178M82 900c81-31 139-87 176-171M30 951c103-28 181-91 235-183" />
      </g>
    </svg>
  );
}

function ArabescoNome() {
  return (
    <svg className="certificado-arabesco-nome" viewBox="0 0 660 28" aria-hidden="true">
      <path
        d="M18 14h250c18 0 20-11 34-11s17 22 28 22 10-22 28-22 16 11 34 11h250"
        fill="none"
        stroke="#09244b"
        strokeWidth="1.5"
      />
      <path
        d="M12 14c5-7 11-7 16 0-5 7-11 7-16 0ZM632 14c5-7 11-7 16 0-5 7-11 7-16 0ZM325 14c2-6 7-6 9 0-2 6-7 6-9 0ZM326 14h8"
        fill="#c59b27"
        stroke="#09244b"
        strokeWidth="1"
      />
    </svg>
  );
}

function OrnamentosBorda() {
  return (
    <>
      <svg
        className="certificado-ornamento-borda certificado-ornamento-superior"
        viewBox="0 0 500 54"
        aria-hidden="true"
      >
        <path
          d="M22 27h153c15 0 22-8 31-16 7-6 15-7 22-1l22 18 22-18c7-6 15-5 22 1 9 8 16 16 31 16h153"
          fill="none"
          stroke="#b8860b"
          strokeWidth="2"
        />
        <path
          d="M250 7c-8 9-8 28 0 39 8-11 8-30 0-39Zm-24 8c-14-4-25 3-29 17 13 3 25-2 29-17Zm48 0c14-4 25 3 29 17-13 3-25-2-29-17ZM174 27c-12-10-25-9-33 0 8 9 21 10 33 0Zm152 0c12-10 25-9 33 0-8 9-21 10-33 0Z"
          fill="#c59b27"
          stroke="#8c6715"
          strokeWidth="1.2"
        />
        <circle cx="250" cy="27" r="3" fill="#09244b" />
      </svg>
      <svg
        className="certificado-ornamento-borda certificado-ornamento-inferior"
        viewBox="0 0 500 54"
        aria-hidden="true"
      >
        <path
          d="M22 27h153c15 0 22-8 31-16 7-6 15-7 22-1l22 18 22-18c7-6 15-5 22 1 9 8 16 16 31 16h153"
          fill="none"
          stroke="#b8860b"
          strokeWidth="2"
        />
        <path
          d="M250 7c-8 9-8 28 0 39 8-11 8-30 0-39Zm-24 8c-14-4-25 3-29 17 13 3 25-2 29-17Zm48 0c14-4 25 3 29 17-13 3-25-2-29-17ZM174 27c-12-10-25-9-33 0 8 9 21 10 33 0Zm152 0c12-10 25-9 33 0-8 9-21 10-33 0Z"
          fill="#c59b27"
          stroke="#8c6715"
          strokeWidth="1.2"
        />
        <circle cx="250" cy="27" r="3" fill="#09244b" />
      </svg>
    </>
  );
}

function RubricaBW() {
  return (
    <svg
      className="certificado-rubrica"
      viewBox="0 0 320 100"
      aria-label="Rubrica de Bruno Wesley Magalhães Dias Pinheiro"
      role="img"
    >
      <path
        d="M19 76c11-32 19-60 31-61 16-1 16 20 1 29-9 5-18 6-24 7 12-4 34-7 35 9 1 16-26 26-44 20m45-4c10-21 18-51 26-60 6-7 8 6 8 18 0 18 3 32 9 39 5 7 9-1 14-21 4-17 8-34 14-34 6 0 7 10 7 24 0 16 2 28 8 31 5 3 10-5 17-20 8-18 17-33 25-28 9 5 1 27-9 30-9 3-13-4-10-12 5-12 19-10 27 1 11 14 15 28 28 25 11-2 22-17 37-34 12-14 23-18 33-15"
        fill="none"
        stroke="#09244b"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3.2"
      />
      <path
        d="M61 79c44 11 105 8 157-2 35-6 61-16 82-31"
        fill="none"
        stroke="#09244b"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function CertificadoInstitucional({
  nomeAluno,
  curso,
  cargaHoraria,
  emitidoEm,
  codigo,
}: CertificadoInstitucionalProps) {
  return (
    <section className="certificado-folha" aria-label="Certificado de conclusão">
      <div className="certificado-moldura-externa" aria-hidden="true" />
      <div className="certificado-moldura-interna" aria-hidden="true" />
      <OndasDouradas />
      <Medalha />
      <OrnamentosBorda />

      <div className="certificado-conteudo">
        <EmblemaEAO />
        <h1 className="certificado-titulo">Certificado</h1>
        <p className="certificado-subtitulo">Este certificado atesta que</p>
        <p className="certificado-nome">{nomeAluno}</p>
        <ArabescoNome />
        <p className="certificado-texto">
          cumpriu integralmente todas as aulas, atividades e exercícios avaliativos do curso livre
          de <strong>{curso}</strong>, ministrado pelo portal <strong>EuAprendoOnline (EAO)</strong>
          , totalizando a carga horária de <strong>{cargaHoraria} horas</strong>, demonstrando
          comprometimento, dedicação e aproveitamento satisfatório em todas as etapas propostas.
        </p>
        <p className="certificado-autenticidade">
          Emitido em {emitidoEm} <span aria-hidden="true">•</span> Código de Autenticidade:{" "}
          <strong>{codigo}</strong>
        </p>
        <div className="certificado-assinatura">
          <RubricaBW />
          <div className="certificado-linha-assinatura" />
          <p className="certificado-diretor">Bruno Wesley Magalhães Dias Pinheiro</p>
          <p className="certificado-cargo">Diretor — EuAprendoOnline (EAO)</p>
        </div>
      </div>
    </section>
  );
}
