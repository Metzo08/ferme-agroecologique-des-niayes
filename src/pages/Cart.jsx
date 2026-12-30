import { useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { AppContext } from '../context/AppContext';
import { api } from '../services/api';
import { Trash2, Plus, Minus, ShoppingBag, Clock, AlertCircle, Sprout } from 'lucide-react';
import PaymentSimulator from '../components/PaymentSimulator';

const Cart = () => {
  const { cart, removeFromCart, updateCartQty, checkoutCart } = useContext(AppContext);
  const [showPayment, setShowPayment] = useState(false);
  const [customerForm, setCustomerForm] = useState({ name: '', phone: '', delivery_mode: 'delivery', delivery_slot_date: '', delivery_slot_time: '', delivery_slot: '' });
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const totalTransport = cart.reduce((acc, item) => acc + ((item.transportCost || 0) * item.qty), 0);
  // Estimation affichée : le total définitif est recalculé par le serveur.
  const grandTotal = subtotal + totalTransport;

  const handleCheckoutClick = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!customerForm.name || !customerForm.phone) {
      setErrorMessage("Veuillez remplir votre nom complet et votre numéro de téléphone.");
      return;
    }
    setErrorMessage('');
    // Construire le créneau de livraison stocké en base
    const info = { ...customerForm };
    if (info.delivery_mode === 'delivery') {
      info.delivery_slot = `${info.delivery_slot_date || ''} ${info.delivery_slot_time || ''}`.trim() || 'Non précisé';
    } else {
      info.delivery_slot = 'Retrait à la ferme';
    }
    setCustomerForm(info);
    setShowPayment(true);
  };

  const handlePaymentConfirm = async (paymentInfo) => {
    try {
      const order = await checkoutCart(customerForm);
      setShowPayment(false);

      // Initialise la demande de paiement (PayTech si configuré, sinon suivi manuel Mobile Money)
      try {
        const payInit = await api.payments.init({
          reference: order.id,
          documentId: order.id,
          typeDocument: 'commande',
          provider: paymentInfo?.provider || 'Wave',
          montant: order.total,
          telephone: paymentInfo?.phone || customerForm.phone,
          description: `Commande ${order.id} — Ferme des Niayes`,
        });
        if (payInit?.mode === 'gateway' && payInit?.paymentUrl) {
          window.location.href = payInit.paymentUrl;
          return;
        }
      } catch {
        // Le mode manuel reste actif si la passerelle externe est indisponible
      }

      setSuccessMessage(
        `Merci ${customerForm.name} ! Votre commande #${order.id} (${Number(order.total).toLocaleString('fr-FR')} FCFA) est enregistrée. Mode : ${customerForm.delivery_mode === 'delivery' ? 'Livraison ' + customerForm.delivery_slot : 'Retrait ferme'}. Vous recevez une demande de paiement Mobile Money (${paymentInfo?.provider || 'Wave / Orange Money'}) ; elle sera confirmée après réception.`
      );
      setCustomerForm({ name: '', phone: '', delivery_mode: 'delivery', delivery_slot_date: '', delivery_slot_time: '', delivery_slot: '' });
      setTimeout(() => setSuccessMessage(''), 12000);
    } catch (err) {
      setShowPayment(false);
      setErrorMessage(err.message || 'La commande a échoué. Réessayez.');
      setTimeout(() => setErrorMessage(''), 8000);
    }
  };

  if (cart.length === 0 && !successMessage) {
    return (
      <div className="section container text-center" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <SEO title="Panier" description="Consultez votre panier et validez vos commandes de plants, denrées fraîches et équipements agricoles." noIndex />
        <div style={{ width: '80px', height: '80px', backgroundColor: 'var(--bg-sand)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px' }}>
          <ShoppingBag size={40} color="var(--text-muted)" />
        </div>
        <h2>Votre panier est vide</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '480px' }}>Découvrez notre pépinière, notre boutique et notre Marché des denrées pour ajouter des articles.</p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '20px' }}>
          <Link to="/marche" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}><ShoppingBag size={18} /> Le Marché</Link>
          <Link to="/nursery" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}><Sprout size={18} /> Pépinière</Link>
          <Link to="/shop" className="btn btn-secondary">Boutique agricole</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="section" style={{ backgroundColor: '#F9F9F9', minHeight: '100vh' }}>
      <SEO title="Votre Panier" description="Finalisez votre commande à la Ferme Agroécologique des Niayes avec paiement Mobile Money (Wave, Orange Money, Free Money)." noIndex />
      <div className="container">

        <h1 style={{ marginBottom: '40px', color: 'var(--text-charcoal)' }}>Votre Panier</h1>

        {successMessage && (
          <div className="animate-slide" style={{ backgroundColor: '#E8F5E9', border: '2px solid var(--primary)', padding: '24px', borderRadius: 'var(--radius-md)', textAlign: 'center', marginBottom: '40px' }}>
            <h3 style={{ color: 'var(--primary)', margin: 0 }}>{successMessage}</h3>
            <p style={{ marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <Clock size={16} /> Statut : en attente de paiement — la ferme valide après réception.
            </p>
          </div>
        )}

        {errorMessage && (
          <div style={{ backgroundColor: '#FDECEA', border: '1px solid #D32F2F', padding: '16px 24px', borderRadius: 'var(--radius-md)', marginBottom: '40px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={20} color="#D32F2F" />
            <span>{errorMessage}</span>
          </div>
        )}

        {cart.length > 0 && (
          <div className="grid-2" style={{ gap: '40px', alignItems: 'flex-start' }}>

            {/* Liste des articles */}
            <div className="card" style={{ padding: '0' }}>
              {cart.map(item => (
                <div key={item.id} style={{ display: 'flex', flexWrap: 'wrap', padding: '18px', borderBottom: '1px solid var(--border-color)', gap: '16px', alignItems: 'center' }}>
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/garden.webp'; }}
                    style={{ width: '76px', height: '76px', objectFit: 'cover', borderRadius: 'var(--radius-sm)', flexShrink: 0 }}
                  />
                  <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                    <h4 style={{ margin: 0, marginBottom: '8px' }}>{item.name}</h4>
                    <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>
                      {item.price.toLocaleString('fr-FR')} FCFA{item.unite ? ` / ${item.unite}` : ''}
                    </span>
                    {item.transportCost > 0 && (
                      <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        Transport: {item.transportCost.toLocaleString('fr-FR')} FCFA / unité
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#F0F0F0', borderRadius: 'var(--radius-full)' }}>
                      <button onClick={() => updateCartQty(item.id, item.qty - 1)} aria-label="Diminuer la quantité" style={{ border: 'none', background: 'none', padding: '8px', cursor: 'pointer' }}><Minus size={16} /></button>
                      <span style={{ fontWeight: 'bold', width: '30px', textAlign: 'center' }}>{item.qty}</span>
                      <button onClick={() => updateCartQty(item.id, item.qty + 1)} aria-label="Augmenter la quantité" style={{ border: 'none', background: 'none', padding: '8px', cursor: 'pointer' }} disabled={item.qty >= item.stock}><Plus size={16} /></button>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} aria-label="Retirer l'article" style={{ border: 'none', background: 'none', padding: '8px', cursor: 'pointer', color: '#D32F2F' }}>
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Résumé et Paiement */}
            <div className="card" style={{ borderTop: '4px solid var(--primary)' }}>
              <h3 style={{ marginBottom: '24px' }}>Résumé de la commande</h3>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Sous-total articles</span>
                <span>{subtotal.toLocaleString('fr-FR')} FCFA</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Frais de transport & livraison</span>
                <span>{totalTransport > 0 ? `${totalTransport.toLocaleString('fr-FR')} FCFA` : 'Inclus / Gratuit'}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '1.2rem', fontWeight: 'bold' }}>
                <span>Total à régler</span>
                <span style={{ color: 'var(--primary)' }}>{grandTotal.toLocaleString('fr-FR')} FCFA</span>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '32px' }}>
                Total estimé — confirmé au montant exact par la ferme selon les stocks disponibles.
              </p>

              <form onSubmit={handleCheckoutClick}>
                <div className="form-group">
                  <label className="form-label">Nom complet</label>
                  <input type="text" className="form-control" required value={customerForm.name} onChange={e => setCustomerForm({...customerForm, name: e.target.value})} />
                </div>
                <div className="form-group" style={{ marginBottom: '24px' }}>
                  <label className="form-label">Numéro de téléphone (avec ou sans espaces)</label>
                  <input type="tel" className="form-control" required placeholder="77 123 45 67 ou +221 77 123 45 67" value={customerForm.phone} onChange={e => setCustomerForm({...customerForm, phone: e.target.value})} />
                </div>

                {/* ─── Mode de livraison & créneau ─── */}
                <div className="form-group" style={{ marginBottom: '12px' }}>
                  <label className="form-label">Mode de livraison</label>
                  <select
                    className="form-control"
                    required
                    value={customerForm.delivery_mode}
                    onChange={e => {
                      const mode = e.target.value;
                      setCustomerForm({
                        ...customerForm,
                        delivery_mode: mode,
                        delivery_slot: mode === 'pickup' ? 'Retrait à la ferme' : customerForm.delivery_slot || ''
                      });
                    }}
                  >
                    <option value="delivery">🚚 Livraison réfrigérée à domicile (frais selon zone)</option>
                    <option value="pickup">🏪 Retrait à la ferme (gratuit)</option>
                  </select>
                </div>
                {customerForm.delivery_mode === 'delivery' && (
                  <>
                    <div className="form-group" style={{ marginBottom: '12px' }}>
                      <label className="form-label">Date de livraison souhaitée</label>
                      <input
                        type="date" className="form-control" required
                        value={customerForm.delivery_slot_date}
                        onChange={e => setCustomerForm({...customerForm, delivery_slot_date: e.target.value})}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: '24px' }}>
                      <label className="form-label">Créneau horaire</label>
                      <select
                        className="form-control" required
                        value={customerForm.delivery_slot_time}
                        onChange={e => setCustomerForm({...customerForm, delivery_slot_time: e.target.value})}
                      >
                        <option value="">— Choisir un créneau —</option>
                        <option value="Matin (8h-12h)">Matin (8h - 12h)</option>
                        <option value="Après-midi (14h-18h)">Après-midi (14h - 18h)</option>
                      </select>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Livraison réfrigérée sur Dakar, Mboro, Ngaparou et la Petite-Côte.</p>
                    </div>
                  </>
                )}

                <button type="submit" className="btn btn-primary" style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '8px', padding: '12px' }}>
                  <ShoppingBag size={20} /> Commander et payer par Mobile Money
                </button>
              </form>
            </div>

          </div>
        )}

        <PaymentSimulator
          isOpen={showPayment}
          amount={grandTotal}
          onClose={() => setShowPayment(false)}
          onConfirm={handlePaymentConfirm}
        />

      </div>
    </div>
  );
};

export default Cart;
