type Reproduction = {
  file: string
  commonsTitle?: string
  exact?: boolean
}

export const printReproductions: Partial<Record<number, Reproduction>> = {
  16: {
    file: 'archive/fall-of-the-giants.webp',
    commonsTitle: 'Rosa - The fall of the Giants in a melée of rocks and figures. 1663.jpg',
  },
  20: {
    file: 'archive/it-rocks.webp',
    commonsTitle: 'Charles Meryon, Coat-of-Arms Symbolic of the City of Paris with the motto - It Rocks But Does Not Sink, 1854.jpg',
  },
  24: {
    file: 'archive/edouard-mole.webp',
    commonsTitle: 'Edouard Molé MET DP832480.jpg',
  },
  27: {
    file: 'archive/remembrance-of-italy.webp',
    commonsTitle: 'Corot - Remembrance of Italy, c. 1866, 1887.272.jpg',
    exact: true,
  },
  28: {
    file: 'archive/souvenir-of-tuscany.webp',
    commonsTitle: 'Corot - Souvenir of Tuscany, c. 1845, 1887.273.jpg',
    exact: true,
  },
  65: {
    file: 'archive/fishing-at-collioure.webp',
    commonsTitle: 'Adolphe Appian, Barque de pecheurs faisant escale dans les rochers de Collioure, NGA 55280.jpg',
  },
  111: {
    file: 'archive/desjardins.webp',
    commonsTitle: 'Martin Vanden Bogaert, called Desjardins MET DP880544.jpg',
  },
  89503: { file: 'great-wave.jpg', commonsTitle: '1952.343 - Under the Wave off Kanagawa (Kanagawa oki nami.jpg' },
  24645: { file: 'great-wave.jpg', commonsTitle: '1952.343 - Under the Wave off Kanagawa (Kanagawa oki nami.jpg' },
  26577: { file: 'plum-garden.jpg' },
  30283: { file: 'rhinoceros.jpg' },
  26027: { file: 'kingfisher.jpg' },
}
