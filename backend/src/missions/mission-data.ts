export interface MissionSeed {
  id: string;
  trail: string;
  stoneName: string;
  stoneColor: string;
  nextMissionId: string | null;
  parts: Array<{
    floor: string;
    location: string;
    answer: string;
    mainTip: string;
    complementaryTips: string[];
  }>;
}

export const MISSION_SEEDS: MissionSeed[] = [
  {
    id: 'M1', trail: 'alpha', stoneName: 'Espaço', stoneColor: '#38bdf8', nextMissionId: 'M4',
    parts: [
      { floor: 'L1', location: 'Totem de fotos em frente ao Divino Fogão', answer: 'BOFT', mainTip: 'Antes de enfrentar ameaças multiversais, Peter Parker pagava as contas registrando momentos para o Clarim Diário. Na zona demarcada no mapa, procure, sob a estrutura inclinada que dá acesso a outro local, o lugar onde ele poderia revelar essas fotos para vendê-las. O nome no topo é a primeira senha.', complementaryTips: ['Procure o equipamento que facilitaria o trabalho dele, em frente ao restaurante de culinária brasileira.', 'É um totem de autoatendimento de madeira para imprimir fotos do celular.', 'Leia a marca de quatro letras escrita no alto dele.'] },
      { floor: 'L2', location: 'Loja Hope, vizinha à Centauro', answer: '210', mainTip: 'A primeira senha abre um salto para outro nível no mapa. Como Steve Rogers, que treinava sem descanso e preparava seu equipamento tático para a próxima incursão, encontre a base esportiva desse setor. Ao lado dela fica o território daquilo que Scott Lang mais protegeu no Reino Quântico — e de que toda resistência precisa para não sucumbir. A chave é o número que identifica esse espaço.', complementaryTips: ['Vá até a loja que dá nome ao personagem mítico da mitologia grega que é metade cavalo e, no setor marcado, olhe imediatamente para a vitrine vizinha.', 'O que você procura é o número que representa a esperança.', 'Observe o número de identificação fixado no canto superior esquerdo do local.'] }
    ]
  },
  {
    id: 'M2', trail: 'beta', stoneName: 'Mente', stoneColor: '#fbbf24', nextMissionId: 'M5',
    parts: [
      { floor: 'L1', location: 'Inscrição à direita da Claro, em frente ao Verdemar', answer: 'TOKAI', mainTip: 'Tony Stark nunca entra em combate sem conexão de dados e armadura vermelha. Na área demarcada no mapa, encontre a base vermelha de telecomunicações. O que você procura só Shang-Chi saberia o que significa sem tradução.', complementaryTips: ['Namor talvez não ficasse muito feliz com o que é feito nesse lugar.', 'É uma boa ideia levar comida japonesa para o cinema?', 'Procure a loja vermelha da operadora Claro, no setor indicado, bem em frente ao supermercado Verdemar. À direita dela está o que você busca.'] },
      { floor: 'L2', location: 'Totem digital em frente à Livraria Leitura', answer: 'APEK', mainTip: 'O radar agora aponta para um novo andar, direto ao grande arquivo de tomos e grimórios onde o Darkhold poderia estar oculto. Mas o Doutor Destino sabe que, quando a magia falha, a tecnologia assume o controle. Em frente a esse local ergue-se um monólito digital luminoso. A chave não está no lugar mais óbvio: já pensou em olhar um pouco para o lado?', complementaryTips: ['O que você busca está à esquerda do ponto de referência, na lateral do que realmente importa.', 'Se ainda não entendeu, o ponto de referência é onde vendem livros.', 'Contorne o totem digital e procure a pequena etiqueta de identificação na lateral dele.'] }
    ]
  },
  {
    id: 'M3', trail: 'gamma', stoneName: 'Tempo', stoneColor: '#34d399', nextMissionId: 'M6',
    parts: [
      { floor: 'L1', location: 'Tapume “EM BREVE”, ao lado da Simple Organic', answer: 'BREVE', mainTip: 'No assalto no tempo, os Vingadores precisaram de malas e estojos resistentes para transportar as Joias do Infinito. Na zona demarcada no mapa, encontre o ponto especializado nesse tipo de equipamento e siga três espaços para o lado. Talvez você não encontre nada pronto ali, mas a chave que procura logo encontrará.', complementaryTips: ['Já descobriu o ponto de referência? Que tal olhar três espaços à direita?', 'O ponto de referência vende itens úteis para uma viagem. Ao lado da terceira loja, procure uma palavra que indique o futuro próximo.', 'No tapume amarelo fechado logo ao lado, está escrito “EM BREVE”. Pegue apenas a segunda palavra.'] },
      { floor: 'L3', location: 'Totem branco em frente ao Fofíssimo Café / Trattoria Zucco', answer: 'TEATRO', mainTip: 'O sinal agora salta para outro nível no mapa, onde o aroma de grãos torrados encontra uma mesa digna de uma celebração em família. Nesse ponto exato, Loki ficaria entretido com uma farsa dramática para enganar toda Asgard antes de revelar sua verdadeira face.', complementaryTips: ['O ponto de referência é o lugar que ajuda você a repor a cafeína.', 'Diante do ponto de referência há algo que indica um lugar que manteria Loki entretido, onde muitas histórias são contadas. É exatamente isso que você busca.', 'Olhe para o totem branco de sinalização no corredor, diante da cafeteria. Leia a primeira palavra no topo, logo ao lado da seta para a direita.'] }
    ]
  },
  {
    id: 'M4', trail: 'alpha', stoneName: 'Poder', stoneColor: '#7e22ce', nextMissionId: null,
    parts: [
      { floor: 'L2', location: 'Loja Maria Filó, à esquerda da LIVE!', answer: 'FILO', mainTip: 'No setor demarcado no mapa, há um lugar onde Nick Fury talvez encontrasse coisas úteis para o dia a dia e até para as missões. O que você busca está guardado com sua braço-direita da S.H.I.E.L.D.', complementaryTips: ['Encontre a loja de artigos esportivos; a busca começa ali.', 'A senha está com a personagem que morreu no começo da série do Nick Fury.', 'A barata diz que tem sete saias desse material.'] },
      { floor: 'L3', location: 'Jump Lab, cartaz “Natal Pátio” atrás da rede', answer: 'GOLD', mainTip: 'Mude para o novo nível indicado no radar. Assim como Bruce Banner e Tony Stark, que passavam madrugadas trancados no laboratório em busca do elemento mais valioso e indestrutível para virar o jogo, encontre esse lugar no setor. No UCM, o vibranium é conhecido como um metal de grande valor; procure o metal mais precioso que encontrar nesse local.', complementaryTips: ['O que você busca é um presente de Natal no laboratório onde não dá para pular.', 'O metal de maior valor no cartaz laranja é o que você busca.', 'A chave desta missão é a categoria intermediária entre a prata e a platina.'] }
    ]
  },
  {
    id: 'M5', trail: 'beta', stoneName: 'Realidade', stoneColor: '#b91c1c', nextMissionId: null,
    parts: [
      { floor: 'L2', location: 'Loja imediatamente à direita da Riachuelo', answer: 'RICHARDS', mainTip: 'Você está buscando um aliado para a luta contra o Destino. Para ajudar, sugiro que procure roupas novas primeiro; talvez essa loja também sirva como ponto de referência. O que você procura está logo ali perto.', complementaryTips: ['O que você procura era amigo do inimigo e seu braço-direito.', 'Que tal dar uma esticada? Talvez isso ajude você a relaxar e encontrar o líder que procura.', 'O sobrenome do líder da família mais famosa da Marvel é a chave.'] },
      { floor: 'L3', location: 'Sacada ao lado da Estripulia, vista para a Swarovski no L2', answer: 'SWAROVSKI', mainTip: 'Avance para o outro nível indicado no radar, até o ponto onde Scott Lang poderia encolher. Se vivesse ali, teria moradia e carros de sobra: um verdadeiro arsenal de miniaturas e mundos em escala reduzida. Caminhe até a borda aberta logo ao lado desse ponto e olhe para baixo, como faria o Guardião Vermelho ao vigiar o horizonte gelado de uma fortaleza russa. A resposta que destrava sua recompensa pode lembrar algo dos arquivos secretos que forjaram o Soldado Invernal.', complementaryTips: ['Já identificou o ponto de referência? Já comprou o presente do amigo oculto? Esse lugar pode ajudar nisso. Depois de encontrá-lo, siga à direita.', 'O que você procura pode ser visto da sacada, olhando para o andar de baixo. Só o Guardião Vermelho entende o que está escrito.', 'A chave é o nome de nove letras no letreiro da loja visível do terceiro para o segundo andar, à direita da Estripulia.'] }
    ]
  },
  {
    id: 'M6', trail: 'gamma', stoneName: 'Alma', stoneColor: '#c2410c', nextMissionId: null,
    parts: [
      { floor: 'L1', location: 'Óticas Carol em frente ao Outback Steakhouse', answer: 'CAROL', mainTip: 'Antes do golpe final, o radar exige um retorno a outro nível do mapa, exatamente à extremidade onde Thor foi arremessado em Ragnarok — um lugar cujo nome remete a uma região remota e isolada do outro lado do mundo. Ao chegar a esse território, volte sua atenção para o lugar que é útil para o Ciclope. O que você busca é algo — ou alguém — que deu bastante trabalho ao vilão da última saga.', complementaryTips: ['O ponto de referência é o restaurante caro a que Guilherme foi dias atrás e de que não gostou, mas que serve pão de graça.', 'O lugar que contém o que você busca vende coisas tão importantes para o Ciclope quanto para Ana Laura.', 'A senha é o nome da mulher da Força Aérea de quem muita gente não gosta.'] },
      { floor: 'L3', location: 'Árvore de Natal central, vão entre as escadas rolantes', answer: 'ESTRELA', mainTip: 'Volte ao nível de convergência indicado no radar, no eixo onde todas as rotas se cruzam. Assim como Groot ergue seus galhos no coração da galáxia e Thor forja sua arma no núcleo incandescente de Nidavellir para enfrentar Thanos, olhe para a imensa estrutura que atravessa os níveis, no vão central entre as escadas rolantes. Aquilo que coroa tudo é o que você busca.', complementaryTips: ['Tudo ao redor serve como referência, mas o que você procura é o que mais brilha.', 'No azul resplandecente do céu, cinco delas se destacam.', 'A sexta chave é o nome do objeto dourado que brilha no topo da maior árvore que encontrar.'] }
    ]
  }
];
