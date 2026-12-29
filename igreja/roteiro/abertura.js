// ROTEIRO DA ABERTURA. Só texto e ordem das falas; nada de código.
// Cada fala tem um "id". A voz dela é o arquivo sons/fala_<id>.mp3: para trocar pela dublagem, basta pôr outro arquivo com o mesmo nome.
// "jeito": como a pessoa se comporta enquanto fala (cabeça baixa, soluço, mão no rosto, mãos apertadas).
// Sem arquivo, a fala aparece só na legenda. "extra": fala curta de passagem que o roteiro descreve mas não escreve.
export default {
  "titulo": "Interior do Rio de Janeiro, 1994",
  "nomes": { "tomas": "Tomás", "mulher": "Mulher", "homem": "Homem", "viuva": "Senhora" },
  "confissoes": [
    { "id": "c1", "quem": "mulher", "lado": -1, "falas": [
        { "id": "c1_01", "quem": "mulher", "jeito": { "baixa": 0.35 }, "t": "Perdoe-me, padre, porque pequei." },
        { "id": "c1_02", "quem": "tomas", "t": "Pode falar, minha filha." },
        { "id": "c1_03", "quem": "mulher", "jeito": { "baixa": 0.55, "maos": "aperta", "resp": 1.6 }, "t": "Ontem eu perdi a paciência com meu filho. Ele tem apenas nove anos. Eu disse que preferia nunca ter tido ele." },
        { "id": "c1_04", "quem": "mulher", "jeito": { "baixa": 0.25, "maos": "aperta", "resp": 1.8, "soluco": 0.3 }, "t": "Quando fui colocá-lo para dormir, ele me perguntou se eu ainda o amava." },
        { "id": "c1_05", "quem": "mulher", "jeito": { "baixa": 0.5, "maos": "aperta", "resp": 2.2, "soluco": 0.8, "curva": 0.05 }, "t": "Eu amo meu filho, padre. Mas, às vezes, sinto que estou me tornando igual à minha mãe." },
        { "opcoes": [
            { "id": "c1_a", "t": "Peça perdão ao seu filho. Ele precisa ouvir isso de você.", "resposta": { "id": "c1_ar", "quem": "mulher", "jeito": { "baixa": 0.3, "rosto": 1, "resp": 1.7, "soluco": 0.3 }, "t": "Tem razão, padre. Acho que tenho deixado o meu orgulho falar mais alto." } },
            { "id": "c1_b", "t": "O que aconteceu para a senhora perder o controle?", "resposta": { "id": "c1_br", "quem": "mulher", "jeito": { "baixa": 0.5, "maos": "aperta", "resp": 1.7 }, "t": "Tenho passado por momentos difíceis em casa. Mas sei que ele não tem culpa." } },
            { "id": "c1_c", "t": "Reconhecer seu erro é o primeiro passo. Agora precisa mudar suas atitudes.", "resposta": { "id": "c1_cr", "quem": "mulher", "jeito": { "baixa": 0.1, "resp": 1.5 }, "t": "Vou tentar, padre. Eu realmente quero mudar." } } ] },
        { "id": "c1_06", "quem": "tomas", "t": "Vá em paz, minha filha.", "extra": 1 },
        { "id": "c1_07", "quem": "mulher", "jeito": { "baixa": 0.2 }, "t": "Obrigada, padre.", "extra": 1 } ] },
    { "id": "c2", "quem": "homem", "lado": 1, "falas": [
        { "id": "c2_01", "quem": "homem", "jeito": { "baixa": 0.6, "maos": "aperta" }, "t": "Padre, eu roubei dinheiro do meu patrão." },
        { "id": "c2_02", "quem": "tomas", "t": "Por que fez isso, meu filho?" },
        { "id": "c2_03", "quem": "homem", "jeito": { "baixa": 0.2, "maos": "aperta", "resp": 1.7 }, "t": "Minha esposa está doente. Precisava comprar os medicamentos dela. Eu não tinha mais a quem recorrer.", "choro": 1 },
        { "id": "c2_04", "quem": "homem", "jeito": { "baixa": 0.5, "resp": 1.5 }, "t": "Eu sabia que estava fazendo algo errado, mas, se não fizesse, talvez ela morresse." },
        { "id": "c2_05", "quem": "homem", "jeito": { "maos": "aperta", "resp": 1.6 }, "t": "O senhor acha que Deus vai me punir por isso?" },
        { "opcoes": [
            { "id": "c2_a", "t": "Deus conhece as circunstâncias, mas você precisa reparar aquilo que fez.", "resposta": { "id": "c2_ar", "quem": "homem", "jeito": { "baixa": 0.4 }, "t": "Vou tentar devolver o dinheiro. Só preciso encontrar uma maneira." } },
            { "id": "c2_b", "t": "Compreendo seu desespero. Sua esposa precisa de ajuda, e você também.", "resposta": { "id": "c2_br", "quem": "homem", "jeito": { "baixa": 0.15 }, "t": "Obrigado por me ouvir, padre." } },
            { "id": "c2_c", "t": "Se pudesse voltar no tempo, faria a mesma coisa?", "resposta": { "id": "c2_cr", "quem": "homem", "jeito": { "baixa": 0.6, "rosto": 1, "resp": 1.8 }, "t": "Acho que sim, padre. E é justamente isso que me assusta." } } ] },
        { "id": "c2_06", "quem": "tomas", "t": "Vá em paz, meu filho.", "extra": 1 } ] },
    { "id": "c3", "quem": "viuva", "lado": -1, "falas": [
        { "id": "c3_01", "quem": "viuva", "jeito": { "baixa": 0.3 }, "t": "Padre, meu marido morreu há quase um ano." },
        { "id": "c3_02", "quem": "tomas", "t": "Sinto muito, minha filha." },
        { "id": "c3_03", "quem": "viuva", "jeito": { "maos": "aperta" }, "t": "O problema é que ele continua voltando para casa." },
        { "id": "c3_04", "quem": "tomas", "t": "Como assim?" },
        { "id": "c3_05", "quem": "viuva", "jeito": { "maos": "aperta", "resp": 1.4 }, "t": "Toda madrugada escuto a porta da cozinha abrir. Depois, escuto os sapatos dele pelo corredor." },
        { "id": "c3_06", "quem": "viuva", "jeito": { "baixa": 0.3, "maos": "aperta", "resp": 1.6 }, "t": "Ele entra no quarto e deita ao meu lado." },
        { "opcoes": [
            { "id": "c3_a", "t": "A senhora chegou a vê-lo?", "resposta": { "id": "c3_ar", "quem": "viuva", "jeito": { "baixa": 0.6, "maos": "aperta", "resp": 1.9 }, "t": "Tenho medo de abrir os olhos." } },
            { "id": "c3_b", "t": "Há quanto tempo isso acontece?", "resposta": { "id": "c3_br", "quem": "viuva", "jeito": { "maos": "aperta", "resp": 1.6 }, "t": "Há algumas semanas. Está acontecendo cada vez mais frequentemente." } },
            { "id": "c3_c", "t": "A senhora tem certeza de que está acordada?", "resposta": { "id": "c3_cr", "quem": "viuva", "jeito": { "baixa": 0.3 }, "t": "No começo, também pensei que estivesse sonhando." } } ] },
        { "id": "c3_07", "quem": "viuva", "jeito": { "maos": "aperta", "resp": 1.7 }, "t": "Mas ontem aconteceu uma coisa diferente." },
        { "id": "c3_08", "quem": "viuva", "jeito": { "baixa": 0.2, "rosto": 0.0, "maos": "aperta", "resp": 2.1 }, "t": "Ele colocou a mão no meu ombro e perguntou por que eu continuava fingindo estar dormindo." },
        { "espera": 3.2, "choro": 2, "distrai": 0.6 },
        { "id": "c3_09", "quem": "viuva", "jeito": { "resp": 1.5 }, "t": "Padre? O senhor está me escutando?", "distrai": 0.3 },
        { "id": "c3_10", "quem": "tomas", "t": "Sim, minha filha. Desculpe. Continue.", "distrai": 0.2 },
        { "id": "c3_11", "quem": "viuva", "jeito": { "baixa": 0.4, "maos": "aperta", "resp": 2.2, "soluco": 0.3 }, "t": "Desde aquela noite, eu não consigo mais...", "corta": 0.25 },
        { "espera": 3.6, "choro": 3, "distrai": 1 },
        { "id": "c3_12", "quem": "tomas", "t": "Perdoe-me, minha filha. Preciso verificar uma coisa. Volto em um instante.", "distrai": 0.5 } ] }
  ],
  "objetivo": "Investigue o choro.",
  "missa": [
    { "id": "m01", "quem": "antonio", "pose": "sentado", "t": "Irmãos e irmãs, o Evangelho de hoje nos fala de um pastor que tinha cem ovelhas. Uma noite, ao contar o rebanho, ele percebeu que faltava uma." },
    { "id": "m02", "quem": "antonio", "t": "Qualquer um de nós faria as contas. São noventa e nove em segurança. Por que sair no escuro por causa de uma só?" },
    { "id": "m03", "quem": "antonio", "t": "Mas o pastor não fez essa conta. Ele deixou as noventa e nove e foi buscar a que faltava. E, quando a encontrou, voltou para casa cheio de alegria." },
    { "id": "m04", "quem": "antonio", "t": "Quantas vezes nós somos essa ovelha? Quantas vezes nos afastamos de casa, da família, da igreja, sem perceber que alguém espera por nós?" },
    { "id": "m05", "quem": "antonio", "t": "Nesta semana, eu peço a cada um de vocês. Procurem quem está longe. Um irmão com quem já não se fala. Um vizinho doente. Alguém que ficou sozinho." },
    { "id": "m06", "quem": "antonio", "t": "Deus não se cansa de procurar. Que nós também não nos cansemos. Assim seja." },
    { "id": "m07", "quem": "antonio", "pose": "em_pe", "t": "Irmãos, elevemos a Deus os nossos pedidos. E, depois de cada um, digamos juntos: Senhor, escutai a nossa prece." },
    { "id": "m08", "quem": "povo", "t": "Senhor, escutai a nossa prece." },
    { "id": "m09", "quem": "antonio", "t": "Pelos doentes da nossa comunidade, para que encontrem alívio e cuidado, rezemos ao Senhor." },
    { "id": "m08", "quem": "povo", "t": "Senhor, escutai a nossa prece." },
    { "id": "m10", "quem": "antonio", "t": "Pelos trabalhadores da lavoura e da usina, para que não falte o pão em suas casas, rezemos ao Senhor." },
    { "id": "m08", "quem": "povo", "t": "Senhor, escutai a nossa prece." },
    { "id": "m11", "quem": "antonio", "t": "Pelas famílias da nossa paróquia, para que vivam na paz e no perdão, rezemos ao Senhor." },
    { "id": "m08", "quem": "povo", "t": "Senhor, escutai a nossa prece." },
    { "id": "m12", "quem": "harmonio", "pose": "sentado", "t": "(harmônio)" },
    { "id": "m13", "quem": "antonio", "pose": "em_pe", "t": "O Senhor esteja convosco." },
    { "id": "m14", "quem": "povo", "t": "Ele está no meio de nós." },
    { "id": "m15", "quem": "antonio", "t": "Corações ao alto." },
    { "id": "m16", "quem": "povo", "t": "O nosso coração está em Deus." },
    { "id": "m17", "quem": "sineta", "pose": "ajoelhado", "t": "(sineta)" },
    { "id": "m18", "quem": "antonio", "pose": "em_pe", "t": "Rezemos, com amor e confiança, a oração que o Senhor nos ensinou." },
    { "id": "m19", "quem": "povo", "t": "Pai nosso que estais nos céus, santificado seja o vosso nome. Venha a nós o vosso reino. Seja feita a vossa vontade, assim na terra como no céu. O pão nosso de cada dia nos dai hoje. Perdoai-nos as nossas ofensas, assim como nós perdoamos a quem nos tem ofendido. E não nos deixeis cair em tentação, mas livrai-nos do mal. Amém." }
  ]
};
