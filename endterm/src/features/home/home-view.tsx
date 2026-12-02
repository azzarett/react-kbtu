import { ArrowDownRight, ArrowRight, ArrowUpRight, Ruler } from 'lucide-react'
import { Link } from 'react-router-dom'
import styles from './home-view.module.css'

const picks = [
  {
    id: 26577,
    file: 'plum-garden',
    title: 'Plum Garden at Kameido',
    artist: 'Utagawa Hiroshige',
    year: '1857',
    technique: 'Woodblock',
  },
  {
    id: 30283,
    file: 'rhinoceros',
    title: 'The Rhinoceros',
    artist: 'Albrecht Dürer',
    year: '1515',
    technique: 'Woodcut',
  },
  {
    id: 26027,
    file: 'kingfisher',
    title: 'Kingfisher and Iris',
    artist: 'Utagawa Hiroshige',
    year: '1830s',
    technique: 'Woodblock',
  },
]
const art = import.meta.env.BASE_URL + 'art/'

export default function HomeView() {
  return (
    <div className="container">
      <section className={styles.hero}>
        <div className={styles.intro}>
          <p className={'eyebrow ' + styles.kicker}>
            <span /> A print curator’s studio
          </p>
          <h1>
            A wall of
            <br />
            <em>your own.</em>
          </h1>
          <p className={styles.lead}>
            Discover prints from the Art Institute of Chicago and arrange a gallery wall that fits your
            space.
          </p>
          <div className={styles.actions}>
            <Link to="/prints" className="button">
              Explore the archive <ArrowRight size={17} />
            </Link>
            <Link to="/walls" className={styles.wallLink}>
              <Ruler size={17} /> Plan a wall
            </Link>
          </div>
        </div>
        <figure className={styles.cover}>
          <Link
            to="/prints/24645"
            className={styles.stage}
            aria-label="View Under the Wave off Kanagawa"
          >
            <div className={styles.mat}>
              <img
                src={art + 'great-wave.jpg'}
                alt="Hokusai’s blue wave curls over three fishing boats, with Mount Fuji on the horizon."
                fetchPriority="high"
              />
            </div>
            <span className={styles.corner}>
              <ArrowUpRight size={17} />
            </span>
          </Link>
          <figcaption>
            <span>
              <b>Under the Wave off Kanagawa</b>
              <small>Katsushika Hokusai · 1830/33</small>
            </span>
            <span className={styles.plate}>Featured print</span>
          </figcaption>
        </figure>
      </section>
      <section className={styles.selection}>
        <div className={styles.sectionHead}>
          <div>
            <p className="eyebrow">
              <ArrowDownRight size={13} /> From the archive
            </p>
            <h2>The print cabinet</h2>
          </div>
          <Link to="/prints" className="textlink">
            Browse all prints <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className={styles.grid}>
          {picks.map((p) => (
            <Link key={p.id} to={'/prints/' + p.id} className={styles.card}>
              <div className={styles.image}>
                <img src={art + p.file + '.jpg'} alt={p.title} loading="lazy" />
              </div>
              <div className={styles.caption}>
                <span className="eyebrow">
                  {p.technique} · {p.year}
                </span>
                <ArrowUpRight size={17} />
              </div>
              <h3>{p.title}</h3>
              <p>{p.artist}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
