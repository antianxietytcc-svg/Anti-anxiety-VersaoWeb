import { ativarVLibras } from "../lib/vlibras";
import React from 'react';
import estilos from './Sobre.module.css'
import Eduardo from '../assets/img/Eduardo.png'
import Gustavo from '../assets/img/Gustavo.png'
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

// Definição da interface para tipar as tecnologias
interface Tecnologia {
  nome: string;
  funcao: string;
}

const Sobre: React.FC = () => {
  const navigate = useNavigate();
  
  // Array de objetos estritamente tipado
  const tecnologias: Tecnologia[] = [
    { nome: "React", funcao: "Interface responsiva para computador e celular" },
    { nome: "TypeScript", funcao: "Tipagem das páginas e dos serviços" },
    { nome: "Vite", funcao: "Servidor de desenvolvimento e build da Web" },
    { nome: "React Router", funcao: "Rotas e proteção das páginas com login" },
    { nome: "Tailwind CSS e Material UI", funcao: "Estilos e componentes de interface" },
    { nome: "Firebase Authentication", funcao: "Login e recuperação de senha" },
    { nome: "Cloud Firestore", funcao: "Cadastro, leitura, edição e exclusão de contatos de apoio" },
    { nome: "Vercel", funcao: "Hospedagem da aplicação Web" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 text-gray-800">

      <button
        onClick={() => navigate('/profile')}
        className="flex items-center gap-2 text-sky-600 hover:text-sky-700 mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        Voltar
      </button>
      {/* Cabeçalho Principal */}
      <header className="text-center mb-12">
        <h1 className="text-4xl font-bold text-blue-600 mb-2">Sobre o Projeto</h1>
        <p className="text-xl text-gray-600 italic">Trabalho de Conclusão de Curso (TCC)</p>
      </header>

      <main className="space-y-10">
        {/* Seção 1: O Projeto */}
        <section className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-gray-900 mb-3 border-b pb-2">
            O que é o projeto?
          </h2>
          <p className="leading-relaxed text-gray-700">
            Percebe-se que muitas pessoas que experienciam crises de ansiedade ou ataques de pânico enfrentam dificuldades para reconhecer os sintomas e compreender o que está acontecendo durante os episódios. 
            Em muitos casos, os sintomas físicos são confundidos com emergências médicas graves, levando indivíduos a procurarem atendimento acreditando estar sofrendo um infarto, acidente vascular cerebral ou outra condição clínica severa. 
            Esse cenário evidencia a necessidade de estratégias de apoio, monitoramento e orientação que auxiliem no manejo dessas crises e contribuam para a redução do sofrimento psicológico.
          
          Com base nessa perspectiva, o nosso trabalho propõe o desenvolvimento de um projeto voltado ao auxílio no manejo de crises de ansiedade e ataques de pânico por meio de recursos tecnológicos.
           A proposta busca oferecer suporte acessível e funcional ao usuário, contribuindo para a identificação de sintomas, aplicação de estratégias de regulação emocional e promoção do cuidado em saúde mental. 
          Dessa forma, o estudo pretende integrar conhecimentos da área da psicologia e da tecnologia, visando desenvolver uma solução capaz de auxiliar indivíduos que enfrentam episódios ansiosos no cotidiano. 
          </p>
        </section>

        <section className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-gray-900 mb-3 border-b pb-2">
            Tecnologias Utilizadas
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4">
            {tecnologias.map((tecnologia, index) => (
              <div
                key={index}
                className="bg-sky-50 border border-sky-100 rounded-lg p-4 transition-transform hover:scale-105"
              >
                <h3 className="text-lg text-sky-700 mb-1">
                  {tecnologia.nome}
                </h3>

                <p className="text-sm text-gray-600">
                  {tecnologia.funcao}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-gray-900 mb-3 border-b pb-2">
            Desenvolvido por:
          </h2>
          <div className={estilos.integrantes}>
            <div className={estilos.integrante}>
            <p className="leading-relaxed text-gray-700">Eduardo Prates</p>
            <img src={Eduardo} className={estilos.integranteImg}></img>
            </div>

            <div className={estilos.integrante}>
            <p className="leading-relaxed text-gray-700">Gustavo Santos</p>
            <img src={Gustavo} className={estilos.integranteImg}></img>
            </div>
          </div>
        </section>

      <button type="button" onClick={() => void ativarVLibras().catch(() => window.alert("Não foi possível carregar o VLibras."))}>Ativar VLibras</button>
      {import.meta.env.EXPO_PUBLIC_DOACAO_EMAIL && <section><h2>Apoie o projeto</h2><p>Doações voluntárias via Pix: {import.meta.env.EXPO_PUBLIC_DOACAO_EMAIL}</p></section>}
    </main>
    </div>
  );
};

export default Sobre;