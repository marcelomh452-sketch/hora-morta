// ROTEIRO DA ETAPA 3: o menino do sétimo banco. Só texto, ordem e jeito das falas; nada de código.
// A voz de cada fala é o arquivo sons/fala_<id>.mp3. "jeito" é como o menino se comporta enquanto fala.
export default {
  "nomes": { "menino": "Menino", "mulher": "Mulher", "antonio": "Padre Antônio" },
  "conversa": [
    { "id": "n01", "quem": "tomas", "t": "Ei, meu pequeno. Calma... O que aconteceu?" },
    { "espera": 2.2, "chora": 1 },
    { "id": "n02", "quem": "tomas", "t": "Onde estão seus pais?" },
    { "espera": 1.2, "chora": 0.8 },
    { "id": "n03", "quem": "menino", "jeito": { "triste": 1, "soluco": 0.7, "resp": 2.2, "baixa": 0.42 }, "t": "O Tobias morreu." },
    { "id": "n04", "quem": "tomas", "t": "Quem é Tobias?" },
    { "id": "n05", "quem": "menino", "jeito": { "triste": 1, "soluco": 0.6, "resp": 2.1, "baixa": 0.5, "aperta": 1 }, "t": "Meu cachorro... Ele dormia comigo quando eu tinha medo." },
    { "id": "n06", "quem": "menino", "jeito": { "triste": 1, "soluco": 0.8, "resp": 2.3, "baixa": 0.55, "aperta": 1 }, "t": "Eu prometi que ia proteger ele." },
    { "espera": 0.9, "chora": 0.5 },
    { "id": "n07", "quem": "menino", "isola": 0.12, "olhares": 0.05, "jeito": { "triste": 0.9, "soluco": 0.35, "resp": 1.8, "baixa": 0.12, "olha": 1 }, "t": "Padre... o senhor acredita mesmo em Deus?" },
    { "pergunta": "fe", "opcoes": [
        { "id": "n1_a", "t": "Sim, com todo o meu coração.", "resposta": { "id": "n1_ar", "quem": "menino", "jeito": { "triste": 0.8, "baixa": 0.05, "olha": 1, "resp": 1.7 }, "t": "Então o senhor tem certeza de que Ele está escutando?" } },
        { "id": "n1_b", "t": "Acredito, mesmo quando tenho dúvidas.", "resposta": { "id": "n1_br", "quem": "menino", "jeito": { "triste": 0.8, "baixa": 0.05, "olha": 1, "resp": 1.7 }, "t": "O senhor também tem medo de que Ele não exista?" } },
        { "id": "n1_c", "t": "Por que você está me perguntando isso?", "resposta": { "id": "n1_cr", "quem": "menino", "jeito": { "triste": 1, "baixa": 0.45, "soluco": 0.5, "resp": 2 }, "t": "Porque eu acho que Ele esqueceu de mim." } } ] },
    { "id": "n08", "quem": "menino", "isola": 0.30, "olhares": 0.15, "jeito": { "triste": 0.8, "baixa": 0.3, "resp": 1.7 }, "t": "Deus escuta todas as nossas orações?" },
    { "pergunta": "oracoes", "opcoes": [
        { "id": "n2_a", "t": "Sim, Ele escuta todos nós.", "resposta": { "id": "n2_ar", "quem": "menino", "jeito": { "triste": 0.7, "baixa": 0.35, "resp": 1.6 }, "t": "Então Ele me ouviu ontem." } },
        { "id": "n2_b", "t": "Às vezes precisamos ter paciência.", "resposta": { "id": "n2_br", "quem": "menino", "jeito": { "triste": 0.9, "baixa": 0.5, "soluco": 0.3, "resp": 1.9 }, "t": "Mas o Tobias não podia esperar." } },
        { "id": "n2_c", "t": "Nem sempre entendemos o silêncio de Deus.", "resposta": { "id": "n2_cr", "quem": "menino", "jeito": { "triste": 1, "baixa": 0.5, "soluco": 0.5, "resp": 2 }, "t": "O Tobias ficou gritando. Eu também." } } ] },
    { "id": "n09", "quem": "menino", "isola": 0.46, "olhares": 0.28, "jeito": { "triste": 1, "soluco": 0.6, "resp": 2.1, "baixa": 0.5, "limpa": 1 }, "t": "Eu rezei baixinho... Depois comecei a gritar. Prometi que nunca mais ia desobedecer à minha mãe." },
    { "espera": 0.9 },
    { "id": "n10", "quem": "menino", "jeito": { "triste": 0.8, "soluco": 0.2, "resp": 1.5, "baixa": 0.25, "olha": 1 }, "t": "Será que eu falei alguma coisa errada?" },
    { "espera": 1.6 },
    { "id": "n11", "quem": "menino", "isola": 0.62, "olhares": 0.45, "jeito": { "triste": 0.35, "resp": 1.1, "baixa": 0.5 }, "t": "Se o senhor estivesse lá, teria salvado o Tobias?" },
    { "pergunta": "salvar", "opcoes": [
        { "id": "n3_a", "t": "Eu teria tentado salvá-lo.", "resposta": { "id": "n3_ar", "quem": "menino", "jeito": { "triste": 0.2, "resp": 0.9, "baixa": 0.55 }, "t": "Então por que Deus não tentou?" } },
        { "id": "n3_b", "t": "Faria tudo que estivesse ao meu alcance.", "resposta": { "id": "n3_br", "quem": "menino", "jeito": { "triste": 0.2, "resp": 0.9, "baixa": 0.55 }, "t": "Deus pode fazer muito mais que o senhor, não pode?" } },
        { "id": "n3_c", "t": "Talvez eu não conseguisse, meu filho.", "resposta": { "id": "n3_cr", "quem": "menino", "jeito": { "triste": 0.2, "resp": 0.9, "baixa": 0.55 }, "t": "Mas Deus conseguiria." } } ] },
    { "espera": 1.8, "isola": 0.78, "olhares": 0.65 },
    { "id": "n12", "quem": "menino", "isola": 0.86, "jeito": { "triste": 0.12, "resp": 0.8, "baixa": 0.62 }, "t": "Padre..." },
    { "espera": 2.4 },
    { "id": "n13", "quem": "menino", "voz": 2, "isola": 0.92, "olhares": 0.85, "jeito": { "triste": 0.05, "resp": 0.6, "baixa": 0.62 }, "t": "Por que Deus deixou aquele homem comer a cabeça do meu cachorro?" },
    { "espera": 0.8 },
    { "id": "n14", "quem": "tomas", "t": "Como assim, meu filho?" },
    { "id": "n15", "quem": "menino", "voz": 2, "jeito": { "triste": 0.1, "resp": 0.7, "soluco": 0.25, "baixa": 0.66 }, "t": "Ele estava chorando tanto..." },
    { "id": "n16", "quem": "tomas", "t": "Quem fez isso com o Tobias?", "olhares": 1 }
  ],
  "sorriso": [
    { "id": "n17", "quem": "menino", "voz": 3, "t": "Eu estava com tanta fome, padre." },
    { "id": "n18", "quem": "menino", "voz": 3, "t": "O senhor acha que Ele me perdoa?" }
  ],
  "volta": [
    { "id": "p01", "quem": "mulher", "t": "PADRE TOMÁS!" },
    { "id": "p02", "quem": "mulher", "t": "Padre! O senhor está bem?" },
    { "id": "p03", "quem": "tomas", "t": "Estou... Eu estava conversando com esse menino." },
    { "id": "p04", "quem": "mulher", "t": "Que menino, padre?" },
    { "id": "p05", "quem": "tomas", "t": "O menino que estava chorando... Estava sentado aqui." },
    { "id": "p06", "quem": "mulher", "t": "Padre, não havia ninguém aí." },
    { "id": "p07", "quem": "antonio", "t": "Tomás? Venha comigo um instante." }
  ],
  "sacristia": [
    { "id": "s01", "quem": "antonio", "t": "O que aconteceu?" },
    { "id": "s02", "quem": "tomas", "t": "Havia um menino chorando." },
    { "id": "s03", "quem": "antonio", "t": "Tomás, eu estava olhando para você. Não havia ninguém ali." },
    { "id": "s04", "quem": "tomas", "t": "Eu sei o que vi." },
    { "id": "s05", "quem": "antonio", "t": "Você voltou a ter aqueles pesadelos?" },
    { "id": "s06", "quem": "tomas", "t": "Faz oito anos, Antônio... Eu estava bem." },
    { "id": "s07", "quem": "antonio", "t": "Tente descansar um pouco. Conversaremos depois da missa." }
  ],
  "objetivos": { "seguir": "Siga o padre Antônio.", "respirar": "Recomponha-se." }
};
