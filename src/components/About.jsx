import React from 'react'

const About = () => {
  return (
    <section id="about" aria-labelledby="about-heading">
      <h2 id="about-heading">Sobre</h2>
      <div className="about-content">
        <img 
          src="/img/img.jpg" 
          alt="Foto de perfil de Bruno Sebastião Carreira" 
          className="profile-image" 
          loading="lazy"
        />
        <div className="about-text">
          <p>
            Sou o <strong>Bruno Sebastião Carreira</strong>, com formação em Técnico de Eletrónica, Automação e Computadores.
            Atualmente, estou a prosseguir os estudos em Tecnologias e Programação em Sistemas de Informação.
            Possuo habilidades na criação e manutenção de websites, além de conhecimentos em eletrónica e
            automação. Estou sempre à procura de novos desafios e oportunidades de aprendizagem para o meu
            crescimento profissional.
          </p>
        </div>
      </div>
    </section>
  )
}

export default About
