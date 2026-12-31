// De oefenpuzzel bij How to play. Hij staat los van de bank: geen nummer, geen dag, en hij telt nergens mee.
import { t } from './taal.js';

export const practice = {
  id:'practice', op:'+',
  loadModels:() => import('./mini/practice.js'),
  items:[
    { q:t('Hoeveel zwarte en witte vakjes heeft een schaakbord?', 'How many black and white squares are on a chessboard?'), truth:64, palette:'sunset',
      name:t('Schaakbord', 'Chessboard'), lab:t('vakjes', 'squares'), src:'https://en.wikipedia.org/wiki/Chessboard',
      fact:t('Acht rijen van acht. Tel je ook alle grotere vierkanten op het bord mee, dan zijn het er 204.', 'Eight rows of eight. Count the bigger squares they form as well, and there are 204.') },
    { q:t('Hoeveel kaarten zitten er in een spel, zonder jokers?', 'How many cards are in a deck, without jokers?'), truth:52, palette:'teal',
      name:t('Kaartspel', 'Deck of cards'), lab:t('kaarten', 'cards'), src:'https://en.wikipedia.org/wiki/Standard_52-card_deck',
      fact:t('Vier soorten van dertien. Een goed geschud spel lag vrijwel zeker nog nooit in die volgorde.', 'Four suits of thirteen. A well-shuffled deck is almost certainly in an order nobody has ever seen.') },
    { q:t('Hoeveel meter hoog is de hoogste boom ter wereld?', 'How many metres tall is the tallest tree in the world?'), truth:116, palette:'altitude',
      name:t('Hoogste boom', 'Tallest tree'), lab:t('meter', 'metres'), src:'https://en.wikipedia.org/wiki/Hyperion_(tree)',
      fact:t('Hyperion, een sequoia in Californië. Hij werd pas in 2006 ontdekt.', 'Hyperion, a coast redwood in California. It was only discovered in 2006.') },
  ],
};
