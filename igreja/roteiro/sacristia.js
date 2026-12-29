// ROTEIRO DA SACRISTIA (O ABANDONO). Só texto; a voz de cada fala é sons/fala_<id>.mp3.
// "mental": true = pensamento de Tomás (só ele ouve). As falas do Antônio dependem do vinho (bebeu / resistiu) e das respostas.
export default {
  "chegada": [
    { "id": "s08", "quem": "antonio", "t": "Sente-se um pouco, Tomás. Tem água e o jornal de hoje na mesa. Tente descansar. Eu termino a missa." }
  ],
  "vinho": [
    { "id": "v01", "quem": "tomas", "mental": true, "t": "O vinho da missa..." },
    { "id": "v02", "quem": "tomas", "mental": true, "t": "Só hoje. Só para conseguir ler até o fim." },
    { "id": "v03", "quem": "tomas", "mental": true, "t": "Não. Assim, não." }
  ],
  "luz": [
    { "id": "l01", "quem": "tomas", "mental": true, "t": "De novo essa lâmpada." },
    { "id": "l02", "quem": "tomas", "t": "Acabou a luz... Preciso de uma vela." }
  ],
  "porta": [
    { "id": "d01", "quem": "tomas", "t": "Trancada?" },
    { "id": "d02", "quem": "tomas", "t": "Antônio! Antônio, abra aqui!" },
    { "id": "d03", "quem": "tomas", "mental": true, "t": "Eu não ouvi ninguém passar a chave." },
    { "id": "d04", "quem": "tomas", "mental": true, "t": "A janela... Se eu levantar a trava, alguém me escuta lá fora." }
  ],
  "bode": [
    { "id": "b01", "quem": "tomas", "t": "Meu Deus!" },
    { "id": "b02", "quem": "tomas", "t": "O que... o que foi isso?" },
    { "id": "b03", "quem": "tomas", "mental": true, "t": "A porta." }
  ],
  "antonio": [
    { "id": "c01", "quem": "antonio", "t": "Meu Deus, Tomás! O que aconteceu aqui?" },
    { "id": "c02", "quem": "tomas", "t": "Um bode... Um bode preto atravessou a janela." },
    { "id": "c03", "quem": "antonio", "se": "bebeu", "t": "Um bode... Tomás, você bebeu? Estou sentindo o cheiro daqui." },
    { "id": "c04", "quem": "antonio", "se": "resistiu", "t": "Pela janela? Tem vidro por toda parte... Você se machucou?" }
  ],
  "explica": {
    "bebeu": [
      { "id": "e1", "vale": 2, "t": "Bebi, sim. Mas eu sei o que vi.", "resposta": { "id": "e1r", "quem": "antonio", "t": "Pelo menos você não mentiu para mim." } },
      { "id": "e2", "vale": 0, "t": "Ele entrou, olhou para mim e foi embora.", "resposta": { "id": "e2r", "quem": "antonio", "t": "Um bicho desses não entra, olha e vai embora, Tomás." } },
      { "id": "e3", "vale": -2, "t": "Eu não bebi nada, Antônio.", "resposta": { "id": "e3r", "quem": "antonio", "t": "Não minta para mim." } }
    ],
    "resistiu": [
      { "id": "e2", "vale": 1, "t": "Ele entrou, olhou para mim e foi embora.", "resposta": { "id": "e4r", "quem": "antonio", "t": "Eu ouvi o barulho lá do altar. Nunca vi você assustado desse jeito." } },
      { "id": "e5", "vale": 1, "t": "A porta estava trancada. Eu não conseguia sair.", "resposta": { "id": "e5r", "quem": "antonio", "t": "Trancada? Essa fechadura não tem chave há anos." } },
      { "id": "e6", "vale": -2, "t": "Deixa para lá. Deve ter sido o vento.", "resposta": { "id": "e6r", "quem": "antonio", "t": "Vento? Você acabou de me dizer que foi um bode." } }
    ]
  },
  "pede": [
    { "id": "q1", "vale": 2, "t": "Fique comigo depois da missa. Por favor." },
    { "id": "q2", "vale": 1, "t": "Primeiro o menino, agora isso. Não é coincidência." },
    { "id": "q3", "vale": -9, "t": "Pode ir para casa. Eu cuido da igreja sozinho." }
  ],
  "decide": {
    "fica": { "id": "r1", "quem": "antonio", "t": "Está bem, Tomás. O povo já está indo embora. Eu fico aqui com você." },
    "vai": { "id": "r2", "quem": "antonio", "t": "Você precisa descansar, Tomás. Amanhã cedo eu volto, e a gente vê essa janela." },
    "vai_bebeu": { "id": "r3", "quem": "antonio", "t": "Vá dormir, Tomás. Amanhã, quando você estiver sóbrio, a gente conversa." },
    "vai_sozinho": { "id": "r4", "quem": "antonio", "t": "Tem certeza? Então feche tudo direito. Amanhã cedo eu passo aqui." }
  },
  "base": { "bebeu": -1, "resistiu": 1 },
  "minimo": 2,
  "objetivos": { "descansar": "Descanse na sacristia.", "sair": "Encontre um jeito de sair.", "vela": "Acenda uma vela.", "porta": "Saia da sacristia.", "livre": "A missa acabou. Cuide da igreja." }
};
