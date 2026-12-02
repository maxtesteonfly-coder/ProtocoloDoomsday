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
      { floor: 'L1', location: 'Totem de fotos em frente ao Divino Fogão', answer: 'BOFT', mainTip: 'Antes de enfrentar ameaças multiversais, Peter Parker pagava as contas registrando momentos para o Clarim Diário. Na zona demarcada no mapa, procure o lugar onde ele poderia revelar esse material sob a estrutura inclinada; o nome no topo é a primeira senha.', complementaryTips: ['Procure pelo equipamento em frente ao restaurante de culinária brasileira.', 'É um totem de autoatendimento de madeira para imprimir fotos do celular.', 'Leia a marca de 4 letras escrita no alto dele.'] },
      { floor: 'L2', location: 'Loja Hope, vizinha à Centauro', answer: '210', mainTip: 'A primeira senha abre um salto para outro nível no mapa. Como Steve Rogers treinando sem descanso ou preparando seu equipamento tático para a próxima incursão, encontre a base esportiva desse setor. Ao lado dela, existe o território daquilo que Scott Lang mais protegeu no Reino Quântico — e que toda resistência precisa para não cair. A chave é o número que identifica esse espaço.', complementaryTips: ['Vá até a loja que dá nome ao personagem mítico meio cavalo e olhe a vitrine vizinha.', 'O que você procura é o número que te dá esperança.', 'Observe o número de identificação fixado no canto superior esquerdo do local.'] }
    ]
  },
  {
    id: 'M2', trail: 'beta', stoneName: 'Mente', stoneColor: '#fbbf24', nextMissionId: 'M5',
    parts: [
      { floor: 'L1', location: 'Inscrição à direita da Claro, em frente ao Verdemar', answer: 'TOKAI', mainTip: 'Tony Stark nunca entra em combate sem conexão de dados e armadura vermelha. Na área demarcada no mapa, encontre a base vermelha de telecomunicações. O que você procura só o Shang-Chi saberia o significado sem traduzir.', complementaryTips: ['O Namor talvez não ficasse muito feliz com o que é feito nesse lugar.', 'É uma boa ideia levar comida japonesa pro cinema?', 'Procure a loja vermelha da operadora Claro, em frente ao Verdemar; à direita dela está o que você busca.'] },
      { floor: 'L2', location: 'Totem digital em frente à Livraria Leitura', answer: 'APEK', mainTip: 'O radar agora aponta para um novo andar, direto ao grande arquivo de tomos e grimórios onde o Darkhold poderia estar oculto. Mas o Doutor Destino sabe que, quando a magia falha, a tecnologia assume o controle. Na frente desse local ergue-se um monolito digital luminoso. A chave não está no lugar mais óbvio — já pensou em olhar um pouco pro lado?', complementaryTips: ['O que busca está à esquerda do ponto de referência e na lateral do que realmente importa.', 'Se não entendeu ainda, o ponto de referência é onde vendem livros.', 'Contorne o totem digital e procure a pequena etiqueta de identificação na lateral dele.'] }
    ]
  },
  {
    id: 'M3', trail: 'gamma', stoneName: 'Tempo', stoneColor: '#34d399', nextMissionId: 'M6',
    parts: [
      { floor: 'L1', location: 'Tapume “EM BREVE”, ao lado da Simple Organic', answer: 'BREVE', mainTip: 'No assalto no tempo, os Vingadores precisaram de malas e estojos resistentes para transportar as Joias do Infinito. Na zona demarcada no mapa, encontre o ponto especializado nesse tipo de equipamento e siga três espaços para o lado. Talvez você não encontre nada ali pronto, mas a chave que você busca logo encontrará.', complementaryTips: ['Descobriu onde é o ponto de referência? Que tal olhar 3 casas à direita.', 'O ponto de referência vende itens úteis em uma viagem; procure uma palavra que indica o futuro próximo.', 'No tapume bege fechado logo ao lado está escrito “EM...”, mas pegue só a segunda palavra.'] },
      { floor: 'L3', location: 'Totem branco em frente ao Fofíssimo Café / Trattoria Zucco', answer: 'TEATRO', mainTip: 'O sinal agora salta para outro nível no mapa, onde o aroma de grãos torrados encontra uma mesa digna de celebração em família. Nesse exato ponto, Loki ficaria entretido com uma farsa dramática para enganar toda Asgard antes de revelar sua verdadeira face.', complementaryTips: ['O ponto de referência é o lugar que te ajuda a repor sua cafeína.', 'Diante da sua referência tem algo que indica um lugar que deixava Loki entretido, onde são contadas muitas histórias.', 'Olhe para o totem branco de sinalização em pé no corredor, diante da cafeteria. Leia a primeira palavra no topo.'] }
    ]
  },
  {
    id: 'M4', trail: 'alpha', stoneName: 'Poder', stoneColor: '#c084fc', nextMissionId: null,
    parts: [
      { floor: 'L2', location: 'Loja Maria Filó, à esquerda da LIVE!', answer: 'FILO', mainTip: 'No setor demarcado no mapa, tem um lugar onde talvez Nick Fury encontrasse coisas úteis para o dia a dia e para missões; o que você busca está guardado com a sua braço-direito da S.H.I.E.L.D.', complementaryTips: ['Encontre a loja de artigos esportivos, a busca começa ali.', 'A senha está com a personagem que morreu no começo da série do Nick Fury.', 'A barata diz que tem sete saias desse material.'] },
      { floor: 'L3', location: 'Jump Lab, cartaz “Natal Pátio” atrás da rede', answer: 'GOLD', mainTip: 'Mude para o novo nível indicado no radar. Assim como Bruce Banner e Tony Stark passavam madrugadas no laboratório buscando o elemento mais valioso para virar o jogo, encontre esse lugar no setor e busque o metal mais precioso que encontrar nesse lugar.', complementaryTips: ['O que você busca é um presente de Natal no laboratório que não dá pra pular.', 'O metal de maior valor no cartaz laranja é o que você busca.', 'A chave desta missão é a categoria intermediária entre a prata e a platina.'] }
    ]
  },
  {
    id: 'M5', trail: 'beta', stoneName: 'Realidade', stoneColor: '#f87171', nextMissionId: null,
    parts: [
      { floor: 'L2', location: 'Loja imediatamente à direita da Riachuelo', answer: 'RICHARDS', mainTip: 'Aqui você está buscando um aliado para a luta contra o Destino. Procure umas roupas novas antes; talvez o lugar que te ajude a resolver isso também seja um bom ponto de referência, ali perto você já vai achar o que procura.', complementaryTips: ['O que você procura era antes amigo do inimigo, o braço direito.', 'Que tal dar uma esticada? Talvez ajude a relaxar e encontrar o líder que você procura.', 'O sobrenome do líder da família mais famosa da Marvel é a chave.'] },
      { floor: 'L3', location: 'Sacada ao lado da Estripulia, vista para a Swarovski no L2', answer: 'SWAROVSKI', mainTip: 'Avance para o outro nível demarcado no radar, até o ponto onde Scott Lang poderia encolher e viver ali com moradia e carros de sobra. Caminhe até a borda aberta logo ao lado e incline o olhar para baixo para encontrar a resposta que destrava sua recompensa.', complementaryTips: ['Já identificou o ponto de referência? E já comprou o presente do amigo oculto? Esse lugar pode ajudar nisso; depois de achar, siga para a direita.', 'O que procura está na vista da sacada olhando para o andar de baixo.', 'A chave é o nome de 9 letras escrito no letreiro da loja à direita da Estripulia.'] }
    ]
  },
  {
    id: 'M6', trail: 'gamma', stoneName: 'Alma', stoneColor: '#fb923c', nextMissionId: null,
    parts: [
      { floor: 'L1', location: 'Óticas Carol em frente ao Outback Steakhouse', answer: 'CAROL', mainTip: 'Antes do golpe final, o radar exige um retorno a outro nível do mapa, exatamente na extremidade onde Thor foi arremessado em Ragnarok. Ao chegar diante desse território, vire sua atenção para o lugar que é útil para o Ciclope; o que você busca é algo — ou alguém — que deu bastante trabalho para o vilão da última saga.', complementaryTips: ['O ponto de referência é o restaurante com pão de graça.','O lugar principal que tem o que você busca vende coisas importantes para o Ciclope.','A senha é o nome da mulher da força aérea que a galera não é muito fã.'] },
      { floor: 'L3', location: 'Árvore de Natal central, vão entre as escadas rolantes', answer: 'ESTRELA', mainTip: 'Volte ao nível de convergência indicado no radar, no eixo onde todas as rotas se cruzam. Olhe para a imensa estrutura que atravessa os níveis no vão central entre os acessos mecânicos. Aquilo que coroa tudo é o que você busca.', complementaryTips: ['Aqui tudo ao redor é uma referência e o que você procura é o que mais brilha.', 'No resplendor do azul do céu 5 delas se destacam.', 'A sexta chave é o nome do objeto dourado brilhando no topo da maior árvore que encontrar.'] }
    ]
  }
];
