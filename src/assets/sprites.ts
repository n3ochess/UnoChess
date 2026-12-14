/**
 * REGISTO DE SPRITES — único ponto onde o jogo liga imagens.
 *
 * Para usar os teus sprites 32x32 (Pixel Studio): exporta em PNG com ESTES nomes e substitui os
 * ficheiros em /assets/pieces e /assets/icons. Não é preciso mexer em mais nada.
 *   assets/pieces/{w|b}{p|n|b|r|q|k}.png   ex.: wp.png = peão branco, bk.png = rei preto
 *   assets/icons/{lock|crown|coin|plus|swap}.png
 * (Os PNG que vêm no projeto foram gerados por tools/gen_sprites.py com o mesmo estilo da referência.)
 * Se quiseres outro nome/pasta, é só mudar o require abaixo (o Metro exige caminhos estáticos).
 */
import type { ImageSourcePropType } from 'react-native';

export const PIECE_IMG: Record<string, ImageSourcePropType> = {
  wp: require('../../assets/pieces/wp.png'), wn: require('../../assets/pieces/wn.png'),
  wb: require('../../assets/pieces/wb.png'), wr: require('../../assets/pieces/wr.png'),
  wq: require('../../assets/pieces/wq.png'), wk: require('../../assets/pieces/wk.png'),
  bp: require('../../assets/pieces/bp.png'), bn: require('../../assets/pieces/bn.png'),
  bb: require('../../assets/pieces/bb.png'), br: require('../../assets/pieces/br.png'),
  bq: require('../../assets/pieces/bq.png'), bk: require('../../assets/pieces/bk.png'),
};

export type IconName = 'lock' | 'crown' | 'coin' | 'plus' | 'swap';
export const ICON_IMG: Record<IconName, ImageSourcePropType> = {
  lock: require('../../assets/icons/lock.png'),
  crown: require('../../assets/icons/crown.png'),
  coin: require('../../assets/icons/coin.png'),
  plus: require('../../assets/icons/plus.png'),
  swap: require('../../assets/icons/swap.png'),
};
