import React from 'react';

// Attrape toute erreur de rendu React pour éviter l'écran blanc :
// affiche un message clair + bouton de rechargement à la place.
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Erreur de rendu :', error, info);
  }

  handleReload = () => {
    sessionStorage.clear();
    window.location.reload();
  };

  render() {
    if (this.state.error) {
      return (
        <div className="section container" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ maxWidth: '520px', width: '100%', padding: '40px', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }}>
            <h1 style={{ marginBottom: '12px', color: 'var(--text-charcoal)' }}>Oups, une erreur est survenue</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
              Cette section n'a pas pu s'afficher. Cela vient généralement d'un cache obsolète après une mise à jour du site.
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '24px', fontFamily: 'monospace', backgroundColor: '#F5F7FA', padding: '10px', borderRadius: '8px', overflowWrap: 'anywhere' }}>
              {String(this.state.error && this.state.error.message ? this.state.error.message : this.state.error)}
            </p>
            <button
              className="btn btn-primary"
              onClick={this.handleReload}
              style={{ padding: '12px 28px', borderRadius: '999px', fontWeight: 700 }}
            >
              Recharger la page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
