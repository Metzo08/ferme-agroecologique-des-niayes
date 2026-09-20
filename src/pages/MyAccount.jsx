import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { AppContext } from '../context/AppContext';
import { clientApi, getClientToken, setClientToken } from '../services/api';
import { User, ShoppingBag, LogOut, CheckCircle } from 'lucide-react';

const MyAccount = () => {
  const { cart } = useContext(AppContext);
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ nom: '', email: '', telephone: '', password: '' });
  const [client, setClient] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Restaure la session client existante
  useEffect(() => {
    if (!getClientToken()) return;
    setLoading(true);
    clientApi.me().then(setClient).finally(() => setLoading(false));
  }, []);

  // Charge l'historique dès que le client est connecté
  useEffect(() => {
    if (!client) return;
    clientApi.orders().then(setOrders);
  }, [client]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = mode === 'register'
        ? await clientApi.register(form)
        : await clientApi.login({ email: form.email, password: form.password });
      if (res.token) setClientToken(res.token);
      setClient(res.client);
      setOrders([]);
    } catch (err) {
      setError(err.message || 'Échec de connexion.');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setClientToken(null);
    setClient(null);
    setOrders([]);
  };
  const ordersTable = client && (
    <div className="card">
      <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
        <ShoppingBag size={24} color="var(--primary)" /> Mes commandes
      </h2>
      {orders.length > 0 ? (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '12px 8px' }}>Référence</th>
                <th style={{ padding: '12px 8px' }}>Articles</th>
                <th style={{ padding: '12px 8px' }}>Total</th>
                <th style={{ padding: '12px 8px' }}>Paiement</th>
                <th style={{ padding: '12px 8px' }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '12px 8px', fontWeight: 700, color: 'var(--primary)' }}>{o.id}</td>
                  <td style={{ padding: '12px 8px', fontSize: '0.85rem' }}>
                    {(o.items || []).map((item, i) => <div key={i}>• {item.qty}x {item.name}</div>)}
                  </td>
                  <td style={{ padding: '12px 8px', fontWeight: 700 }}>{Number(o.total || 0).toLocaleString('fr-FR')} FCFA</td>
                  <td style={{ padding: '12px 8px' }}>
                    <span style={{
                      color: o.statut_paiement === 'Payé' ? 'var(--primary)' : '#E65100',
                      fontWeight: 700, fontSize: '0.85rem'
                    }}>
                      {o.statut_paiement === 'Payé' ? <><CheckCircle size={14} style={{ verticalAlign: '-2px' }} /> Payé</> : (o.statut_paiement || 'En attente')}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{o.date || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p style={{ color: 'var(--text-muted)' }}>Aucune commande pour le moment. <Link to="/nursery">Découvrir la pépinière</Link>.</p>
      )}
    </div>
  );
  const accountForm = !client ? (
    <div className="card" style={{ maxWidth: '480px', margin: '0 auto', padding: 'clamp(28px, 5vw, 48px)', textAlign: 'center' }}>
      <User size={48} color="var(--primary)" style={{ marginBottom: '16px' }} />
      <h1 style={{ marginBottom: '8px' }}>{mode === 'register' ? 'Créer un compte' : 'Mon compte'}</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '28px' }}>
        Suivez vos commandes et commandez plus vite à votre prochaine visite.
      </p>
      <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
        {mode === 'register' && (
          <>
            <div className="form-group">
              <label className="form-label">Nom complet</label>
              <input type="text" className="form-control" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Téléphone</label>
              <input type="tel" className="form-control" placeholder="+221 77 000 00 00" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            </div>
          </>
        )}
        <div className="form-group">
          <label className="form-label">Adresse e-mail</label>
          <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="form-group" style={{ marginBottom: '24px' }}>
          <label className="form-label">Mot de passe (8 caractères minimum)</label>
          <input type="password" className="form-control" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        {error && <p style={{ color: '#D32F2F', marginBottom: '16px' }}>{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '13px' }}>
          {loading ? 'Veuillez patienter…' : (mode === 'register' ? 'Créer mon compte' : 'Se connecter')}
        </button>
      </form>
      <button type="button" className="btn btn-link" style={{ marginTop: '16px' }} onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); }}>
        {mode === 'register' ? "J'ai déjà un compte" : "Je n'ai pas encore de compte"}
      </button>
    </div>
  ) : (
    <div>
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <User size={28} color="var(--primary)" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.6rem' }}>Bonjour, {client.nom || client.email}</h1>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>{client.email} {client.telephone ? `• ${client.telephone}` : ''}</p>
          </div>
        </div>
        <button className="btn btn-secondary" onClick={logout} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <LogOut size={18} /> Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <div className="section" style={{ backgroundColor: '#F5F7FA', minHeight: '80vh', paddingBottom: '80px' }}>
      <SEO title="Mon compte" description="Connectez-vous pour suivre vos commandes passées à la Ferme Agroécologique des Niayes." />
      <div className="container" style={{ maxWidth: '900px' }}>
        {accountForm}
        <div style={{ marginTop: '24px' }}>{ordersTable}</div>
      </div>
    </div>
  );
};

export default MyAccount;


