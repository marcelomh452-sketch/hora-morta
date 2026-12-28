// CATÁLOGO DE MODELOS — para trocar uma peça, coloque o .glb em modelos/ e preencha "arquivo".
// O jogo encaixa o modelo no lugar e no tamanho da peça atual e aplica a luz da igreja sozinho.
//   estado: 'definitivo' | 'provisorio'      origem: quem fez
const P = (id, nome, estado, origem, arquivo = null, extra = {}) => ({ id, nome, estado, origem, arquivo, ...extra });
export const CATALOGO = [
  P('crucifixo', 'Crucifixo do altar', 'definitivo', 'Meshy'), P('retabulo', 'Retábulo-mor', 'definitivo', 'Meshy'), P('altar_lateral_e', 'Altar lateral esquerdo', 'definitivo', 'Meshy'), P('altar_lateral_d', 'Altar lateral direito', 'definitivo', 'Meshy'),
  P('nossa_senhora', 'Nossa Senhora', 'definitivo', 'Meshy'), P('santo_antonio', 'Santo Antônio', 'definitivo', 'Meshy'), P('anjo_e', 'Anjo tocheiro esquerdo', 'definitivo', 'Meshy'), P('anjo_d', 'Anjo tocheiro direito', 'definitivo', 'Meshy'), P('pulpito', 'Púlpito', 'definitivo', 'Meshy'), P('confessionario', 'Confessionário', 'definitivo', 'Meshy'),
  P('padre', 'Padre (protagonista)', 'definitivo', 'Autor do jogo, no Meshy'),
  ...Array.from({ length: 18 }, (_, i) => P('banco_' + String(i + 1).padStart(2, '0'), 'Banco ' + (i + 1), 'provisorio', 'Blender')),
  P('porta_principal_e', 'Porta principal (folha esquerda)', 'provisorio', 'Blender'), P('porta_principal_d', 'Porta principal (folha direita)', 'provisorio', 'Blender'),
  P('lustre_1', 'Lustre da frente', 'provisorio', 'Blender'), P('lustre_2', 'Lustre do fundo', 'provisorio', 'Blender'), P('relogio', 'Relógio de parede', 'provisorio', 'Blender'), P('sino', 'Sino', 'provisorio', 'Blender'), P('harmonio', 'Harmônio do coro', 'provisorio', 'Blender'), P('altar_mesa', 'Mesa do altar', 'provisorio', 'Blender'), P('arcaz', 'Arcaz da sacristia', 'provisorio', 'Blender'), P('velario', 'Velário', 'provisorio', 'Blender'), P('pia_agua_benta_e', 'Pia de água benta esquerda', 'provisorio', 'Blender'), P('pia_agua_benta_d', 'Pia de água benta direita', 'provisorio', 'Blender'), P('cruzeiro', 'Cruzeiro do adro', 'provisorio', 'Blender')
];
