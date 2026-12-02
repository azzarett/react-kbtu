import { Link } from 'react-router-dom'
export default function AboutView() {
  return (
    <article className="container page">
      <p className="eyebrow">About the studio</p>
      <h1 className="page-title">Inside Printroom</h1>
      <div className="panel" style={{ maxWidth: '52rem', display: 'grid', gap: '1rem' }}>
        <h2>From paper to wall</h2>
        <p>
          Printroom pairs the Art Institute of Chicago’s open-access print archive with a scale planner.
          Search museum records, choose a print, then enter its framed width to see how it fits alongside
          the other works on your wall.
        </p>
        <h2>Your studio</h2>
        <p>
          Wall plans are private to your account and saved in this browser. Frame widths and gaps are
          planning measurements in centimetres. Museum dimensions on a print’s record describe the
          original object.
        </p>
        <h2>Collection and reproductions</h2>
        <p>
          Museum records come from the{' '}
          <a href="https://api.artic.edu/docs/">Art Institute of Chicago API</a>. The home selection uses
          public-domain reproductions. Impressions of the same print can vary in colour, cropping and
          condition.
        </p>
        <Link className="textlink" to="/prints">
          Explore the archive →
        </Link>
      </div>
    </article>
  )
}
