// ROTEIRO DA NOITE (capítulos 3 e 4): fechar a igreja, as três batidas, a profanação e a porta da esquerda.
// Só texto; a voz de cada fala é sons/fala_<id>.mp3. "grito": a criatura avança ou bate; "perto": fala de cara colada.
export default {
  "nomes": { "entidade": "?", "menino": "Menino" },
  "antonio": [
    { "id": "t00", "quem": "antonio", "t": "Tomás, a chuva apertou. Vou levar o povo até a rua de baixo e já volto." },
    { "id": "t00b", "quem": "antonio", "t": "Vá fechando tudo. Eu não demoro." }
  ],
  "coleira": [ { "id": "t01", "quem": "tomas", "t": "Tobias..." } ],
  "batidas": [ { "id": "t02", "quem": "tomas", "t": "Antônio?" } ],
  "menino": [
    { "id": "t03", "quem": "tomas", "t": "Quem é você?" },
    { "id": "t04", "quem": "menino", "t": "O senhor foi embora antes de terminar nossa conversa." },
    { "id": "t05", "quem": "menino", "t": "Eu ainda quero saber se Deus perdoa pessoas como nós." },
    { "id": "t06", "quem": "tomas", "t": "São Miguel Arcanjo, defendei-nos no combate. Sede nosso refúgio contra a maldade e as ciladas do demônio." }
  ],
  "profana": [
    { "id": "t07", "quem": "tomas", "t": "Em nome de Nosso Senhor Jesus Cristo, ordeno que deixe este lugar! Você não tem autoridade aqui!" },
    { "id": "x00", "quem": "entidade", "t": "(gargalhada)" },
    { "id": "x01", "quem": "entidade", "t": "AUTORIDADE?" },
    { "id": "x02", "quem": "entidade", "t": "Você realmente acredita que essas paredes significam alguma coisa?" },
    { "id": "x03", "quem": "entidade", "t": "Quantos mentirosos vieram aqui hoje?" },
    { "id": "x04", "quem": "entidade", "t": "Quantos adúlteros? Quantos hipócritas?" },
    { "id": "x05", "quem": "entidade", "t": "E todos eles se ajoelharam diante de você, esperando orientação!" },
    { "id": "x06", "quem": "entidade", "t": "DIANTE DE VOCÊ!" },
    { "id": "x07", "quem": "entidade", "t": "O homem que esconde os próprios pecados enquanto exige a confissão dos outros." },
    { "id": "x08", "quem": "entidade", "t": "Você é a coisa mais deplorável dentro desta igreja." },
    { "id": "x09", "quem": "entidade", "t": "Usa essas vestes porque tem vergonha do que existe por baixo delas." },
    { "id": "t08", "quem": "tomas", "t": "Pai nosso, que estais no céu, santificado seja o vosso nome, venha a nós o vosso reino, seja feita a vossa vontade." },
    { "id": "x10", "quem": "entidade", "t": "CALE ESSA BOCA!" }
  ],
  "cruz": [
    { "id": "x11", "quem": "entidade", "t": "Você fala de perdão como se merecesse algum." },
    { "id": "x12", "quem": "entidade", "t": "Elisa implorou por você até perder a voz." },
    { "id": "x13", "quem": "entidade", "t": "Você ouviu cada grito." },
    { "id": "x14", "quem": "entidade", "t": "E foi embora." },
    { "id": "t09", "quem": "tomas", "t": "Eu estava com medo..." },
    { "id": "x15", "quem": "entidade", "t": "E VOCÊ ACHA QUE ELA NÃO ESTAVA?" },
    { "id": "x16", "quem": "entidade", "t": "Você deveria ter morrido naquele quarto." },
    { "id": "x17", "quem": "entidade", "t": "Mas sobreviveu. Continuou vivendo. Continuou mentindo." },
    { "id": "x18", "quem": "entidade", "t": "E ainda tem coragem de chamar por Deus." }
  ],
  "porta": [
    { "id": "x19", "quem": "entidade", "t": "Vamos mostrar a você o homem que Ele conhece." },
    { "id": "t10", "quem": "tomas", "t": "Não... não..." },
    { "id": "t11", "quem": "tomas", "t": "NÃO!" }
  ],
  "objetivos": { "abrir": "Abra a porta." }
};
