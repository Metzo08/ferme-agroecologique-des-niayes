import { useState, useContext, useEffect } from 'react';
import SEO from '../components/SEO';
import { AppContext } from '../context/AppContext';
import { loginAdmin, checkAdminToken, setAdminToken } from '../services/api';
import { CMS_CONTENT } from '../data/cmsContent';
import { compressImage, formatBytes } from '../utils/compressImage';
import { 
  LayoutDashboard, Users, ShoppingBag, Tent, BookOpen, PlusCircle, 
  CheckCircle, Image, Globe, Tag, Heart, Droplets, Sun, Sparkles, RefreshCw, Upload, LogIn, LogOut,
  Edit, Trash2, Truck, Sliders, X, Download, Film, Bell, Shield
} from 'lucide-react';
import confetti from 'canvas-confetti';

const Admin = () => {
  const { 
    plants, equipment, trainings, campingSpots, denrees,
    campingReservations, trainingInscriptions, devisRequests, partenariatRequests, shopOrders, visitorCount,
    adminAddPlant, adminAddEquipment, adminAddTraining, adminAddCampingSpot, adminAddDenree,
    adminUpdatePlant, adminUpdateEquipment, adminUpdateTraining, adminUpdateCampingSpot, adminUpdateDenree,
    adminDeletePlant, adminDeleteEquipment, adminDeleteTraining, adminDeleteCampingSpot, adminDeleteDenree,
    loadAdminData,
    siteContent, adminUpdateContent,
    adminUsers, adminProfile, loadAdminUsers, adminAddUser, adminUpdateUser, adminDeleteUser,
    notifications, unreadNotifications, loadNotifications, markNotificationRead, markAllNotificationsRead,
    adminSetStatus
  } = useContext(AppContext);

  // Garde défensive : quel que soit l'état renvoyé par le contexte (cache ancien,
  // réponse API inattendue), on garantit des tableaux pour .reduce/.map/.length.
  const orders = Array.isArray(shopOrders) ? shopOrders : [];
  const reservations = Array.isArray(campingReservations) ? campingReservations : [];
  const inscriptions = Array.isArray(trainingInscriptions) ? trainingInscriptions : [];
  const devis = Array.isArray(devisRequests) ? devisRequests : [];
  const partenariats = Array.isArray(partenariatRequests) ? partenariatRequests : [];

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  // Session expirée détectée côté contexte → retour à l'écran de connexion
  useEffect(() => {
    const onExpired = () => {
      setIsLoggedIn(false);
      setActionError('Votre session a expiré. Merci de vous reconnecter.');
    };
    window.addEventListener('ferme:admin-session-expired', onExpired);
    return () => window.removeEventListener('ferme:admin-session-expired', onExpired);
  }, []);

  // Vérifie automatiquement si une session admin existe déjà (token serveur)
  useEffect(() => {
    const restore = async () => {
      const valid = await checkAdminToken();
      setIsLoggedIn(valid);
    };
    restore();
  }, []);

  const [newUserForm, setNewUserForm] = useState({ nom: '', email: '', password: '', role: 'editeur' });
  const [userFormLoading, setUserFormLoading] = useState(false);

  // Charge commandes / réservations / inscriptions / devis / notifications dès que l'admin est connecté
  useEffect(() => {
    if (!isLoggedIn) return;
    loadAdminData();
    loadNotifications();
  }, [isLoggedIn, loadAdminData, loadNotifications]);

  const handleStatusChange = async (table, id, statut) => {
    setActionError('');
    try {
      await adminSetStatus(table, id, statut);
      setSuccessMsg(`Statut mis à jour : ${statut}`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setActionError(err.message || 'Impossible de modifier le statut.');
    }
  };

  const handleOpenUsersTab = async () => {
    setActiveTab('users');
    setActionError('');
    try {
      await loadAdminUsers();
    } catch (err) {
      setActionError(err.message || 'Accès réservé au super administrateur.');
    }
  };

  const handleCreateAdminUser = async (e) => {
    e.preventDefault();
    setUserFormLoading(true);
    setActionError('');
    try {
      await adminAddUser(newUserForm);
      setNewUserForm({ nom: '', email: '', password: '', role: 'editeur' });
      setSuccessMsg('Compte administrateur créé.');
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      setActionError(err.message || 'Impossible de créer ce compte.');
    } finally {
      setUserFormLoading(false);
    }
  };

  const handleToggleAdminUser = async (u) => {
    setActionError('');
    try {
      await adminUpdateUser(u.id, { nom: u.nom, role: u.role, actif: !u.actif });
      setSuccessMsg(`Compte ${!u.actif ? 'activé' : 'désactivé'}.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setActionError(err.message || 'Modification impossible.');
    }
  };

  const handleDeleteAdminUser = async (u) => {
    if (!window.confirm(`Supprimer le compte ${u.email} ?`)) return;
    setActionError('');
    try {
      await adminDeleteUser(u.id);
      setSuccessMsg('Compte supprimé.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setActionError(err.message || 'Suppression impossible.');
    }
  };

  // Onglet actif : 'dashboard', 'manage', 'product', 'training', 'camping'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [manageSubTab, setManageSubTab] = useState('plant'); // 'plant', 'equip', 'training', 'camping'
  const [editingItem, setEditingItem] = useState(null); // { item, type: 'plant'|'equip'|'training'|'camping' }
  const [productType, setProductType] = useState('plant'); // 'plant' or 'equipment'
  const [successMsg, setSuccessMsg] = useState('');

  // Méthode de chargement d'image ('url' ou 'file') pour chaque formulaire
  const [plantUploadMethod, setPlantUploadMethod] = useState('url');
  const [equipUploadMethod, setEquipUploadMethod] = useState('url');
  const [trainingUploadMethod, setTrainingUploadMethod] = useState('url');
  const [campingUploadMethod, setCampingUploadMethod] = useState('url');
  const [denreeUploadMethod, setDenreeUploadMethod] = useState('url');

  // Clés de réinitialisation pour vider les champs file uncontrolled après soumission
  const [plantFileKey, setPlantFileKey] = useState(0);
  const [equipFileKey, setEquipFileKey] = useState(0);
  const [trainingFileKey, setTrainingFileKey] = useState(0);
  const [campingFileKey, setCampingFileKey] = useState(0);
  const [denreeFileKey, setDenreeFileKey] = useState(0);

  // ── Onglet « Contenus du site » (CMS : textes, images, vidéos) ──
  const [contentCle, setContentCle] = useState(CMS_CONTENT[0].cle);
  const [contentForm, setContentForm] = useState({});   // champs édités du contenu courant
  const [contentJson, setContentJson] = useState('');   // éditeur JSON (clés non-hero)
  const [contentUploadMethod, setContentUploadMethod] = useState('url');
  const [contentImageFileKey] = useState(0);
  const [contentVideoFileKey, setContentVideoFileKey] = useState(0);

  const currentContentDef = CMS_CONTENT.find((c) => c.cle === contentCle) || CMS_CONTENT[0];

  // Pré-remplit le formulaire avec la valeur enregistrée (ou les valeurs par défaut)
  const fillContent = (cle) => {
    const def = CMS_CONTENT.find((c) => c.cle === cle) || CMS_CONTENT[0];
    const saved = siteContent[def.cle] || {};
    setContentForm({ ...def.defaut, ...saved });
    setContentJson(JSON.stringify(saved, null, 2));
  };

  const handleContentKeyChange = (cle) => {
    setContentCle(cle);
    setContentUploadMethod('url');
    fillContent(cle);
  };

  const handleContentField = (field, value) => {
    setContentForm((prev) => ({ ...prev, [field]: value }));
  };

  // Image locale → Data URL compressée (WebP adaptatif, héros de page en grand format)
  const handleContentImageFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressImage(file, { maxWidth: 1600, maxHeight: 1600, maxKB: 500 });
      handleContentField('image', result.dataUrl);
      setSuccessMsg(`Image de fond optimisée (${result.format}) : ${formatBytes(result.originalSize)} → ${formatBytes(result.compressedSize)} — le rendu reste net.`);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch {
      setActionError("Impossible de traiter cette image. Essayez un autre fichier (JPG, PNG ou WebP).");
      setTimeout(() => setActionError(''), 8000);
    }
  };

  // Vidéo locale → Data URL (taille limitée : le stockage JSONB et les requêtes HTTP ne supportent pas de gros fichiers)
  const MAX_VIDEO_SIZE = 8 * 1024 * 1024; // 8 Mo
  const handleContentVideoFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_VIDEO_SIZE) {
      setActionError('Vidéo trop lourde (max 8 Mo). Utilisez un lien externe (YouTube, Google Drive, CDN…) dans le champ URL.');
      setTimeout(() => setActionError(''), 12000);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => handleContentField('video', event.target.result);
    reader.readAsDataURL(file);
  };

  const handleContentSave = (e) => {
    e.preventDefault();
    const isHero = currentContentDef.type === 'hero';
    const valeur = isHero
      ? {
          badge: contentForm.badge || '',
          title: contentForm.title || '',
          subtitle: contentForm.subtitle || '',
          image: contentForm.image || '',
          video: contentForm.video || '',
        }
      : JSON.parse(contentJson || '{}');
    runAdminAction(
      () => adminUpdateContent(currentContentDef.cle, valeur),
      `Contenu « ${currentContentDef.label} » mis à jour ! (visible par tous les visiteurs)`
    );
  };


  // États des formulaires
  const [plantForm, setPlantForm] = useState({
    name: '', category: 'Aromatique & Médicinale', price: '', stock: '', transportCost: '', location: 'both',
    soil: '', water: 'moyen', sun: 'plein-soleil', image: '', description: '', tips: ''
  });

  const [equipForm, setEquipForm] = useState({
    name: '', category: 'Matériel Agricole', price: '', stock: '', transportCost: '', location: 'both',
    image: '', description: '', specs: ''
  });

  const [trainingForm, setTrainingForm] = useState({
    title: '', location: 'Mboro (Khondio)', duration: '2 jours (samedi - dimanche)', date: '',
    price: '', availablePlaces: '', image: '', description: ''
  });

  const [campingForm, setCampingForm] = useState({
    name: '', type: 'Nu', price: '', capacity: '', location: 'Mboro', image: '', description: ''
  });

  const [denreeForm, setDenreeForm] = useState({
    name: '', category: 'Légumes', unite: 'kg', price: '', stock: '', transportCost: '', location: 'both',
    date_recolte: '', dlc: '', featured: false, gallery: [],
    image: '', description: ''
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoginLoading(true);
    try {
      await loginAdmin(email, password);
      setIsLoggedIn(true);
    } catch (err) {
      setError(err.message || 'Email ou mot de passe incorrect.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setIsLoggedIn(false);
    setEmail('');
    setPassword('');
  };

  // Télécharger une sauvegarde JSON du catalogue complet
  const handleExport = () => {
    const data = {
      exporte_le: new Date().toISOString(),
      plantes: plants,
      equipements: equipment,
      formations: trainings,
      camping_spots: campingSpots,
      denrees: denrees,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `catalogue-ferme-niayes-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    triggerSuccess('Sauvegarde du catalogue téléchargée (JSON).');
  };

  // Calcul du chiffre d'affaires réel
  const totalVentes = orders.reduce((acc, order) => acc + (order.total || 0), 0);

  // Les dates PostgreSQL (type DATE) arrivent en ISO complet : on n'affiche que la date.
  const formatDateOnly = (value) => {
    if (!value) return '—';
    const str = String(value);
    return str.length >= 10 ? str.slice(0, 10) : str;
  };

  const paymentBadge = (statut) => {
    const s = String(statut || 'Inconnu');
    const isPaid = s === 'Payé' || s === 'Total';
    const color = isPaid ? '#2E7D32' : (s === 'Acompte' ? '#E65100' : '#B71C1C');
    const bg = isPaid ? '#E8F5E9' : (s === 'Acompte' ? '#FFF3E0' : '#FDECEA');
    return (
      <span style={{ backgroundColor: bg, color, padding: '4px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700 }}>
        {s}
      </span>
    );
  };

  const stats = [
    { label: 'Visiteurs (aujourd\'hui)', value: visitorCount == null ? '—' : String(visitorCount), icon: <Users size={24} color="#1565C0" />, bg: '#E3F2FD' },
    { label: 'Ventes e-commerce', value: `${totalVentes.toLocaleString('fr-FR')} F`, icon: <ShoppingBag size={24} color="var(--primary)" />, bg: 'var(--primary-light)' },
    { label: 'Réservations camping', value: reservations.length.toString(), icon: <Tent size={24} color="var(--accent)" />, bg: 'var(--accent-light)' },
    { label: 'Inscrits formations', value: inscriptions.length.toString(), icon: <BookOpen size={24} color="#E65100" />, bg: '#FFF3E0' },
  ];

  // Déclencher les confettis et afficher le succès
  const triggerSuccess = (msg) => {
    setSuccessMsg(msg);
    confetti({
      particleCount: 120,
      spread: 75,
      origin: { y: 0.6 }
    });
    setTimeout(() => {
      setSuccessMsg('');
    }, 4500);
  };

  // Convertir et compresser le fichier local en Data URL légère (WebP adaptatif)
  //via l'utilitaire partagé — le poids avant/après est affiché à l'admin.
  const handleFileChange = async (e, formType) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressImage(file, { maxWidth: 1000, maxHeight: 1000, maxKB: 250 });
      const applyImage = (setter) => setter((prev) => ({ ...prev, image: result.dataUrl }));
      if (formType === 'plant') applyImage(setPlantForm);
      else if (formType === 'equip') applyImage(setEquipForm);
      else if (formType === 'training') applyImage(setTrainingForm);
      else if (formType === 'camping') applyImage(setCampingForm);
      else if (formType === 'denree') applyImage(setDenreeForm);
      else if (formType === 'edit') setEditingItem(prev => ({ ...prev, item: { ...prev.item, image: result.dataUrl } }));
      setSuccessMsg(`Image optimisée (${result.format}) : ${formatBytes(result.originalSize)} → ${formatBytes(result.compressedSize)} (${result.width}×${result.height}px)`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch {
      setActionError("Impossible de traiter cette image. Essayez un autre fichier (JPG, PNG ou WebP).");
      setTimeout(() => setActionError(''), 8000);
    }
  };

  // Soumission des formulaires
  // Toutes les écritures sont attendues : en cas d'échec (session expirée, serveur
  // injoignable), on affiche l'erreur au lieu d'une fausse confirmation.
  const runAdminAction = async (action, successMessage) => {
    setActionError('');
    try {
      await action();
      triggerSuccess(successMessage);
      return true;
    } catch (err) {
      setActionError(err.message || "L'opération a échoué. Merci de réessayer.");
      setTimeout(() => setActionError(''), 12000);
      return false;
    }
  };

  const handleAddPlant = (e) => {
    e.preventDefault();
    const plantName = plantForm.name;
    runAdminAction(
      () => adminAddPlant({
        name: plantForm.name,
        category: plantForm.category,
        price: parseFloat(plantForm.price) || 0,
        stock: parseInt(plantForm.stock) || 0,
        transportCost: parseFloat(plantForm.transportCost) || 0,
        location: plantForm.location,
        soil: plantForm.soil || 'Sableux et riche',
        water: plantForm.water,
        sun: plantForm.sun,
        image: plantForm.image || '/images/garden.webp',
        description: plantForm.description,
        tips: plantForm.tips || 'Arrosage régulier et maintien de l\'humidité.'
      }),
      `La plante "${plantName}" a été ajoutée au catalogue pépinière !`
    ).then(() => {
      setPlantForm({
        name: '', category: 'Aromatique & Médicinale', price: '', stock: '', transportCost: '', location: 'both',
        soil: '', water: 'moyen', sun: 'plein-soleil', image: '', description: '', tips: ''
      });
      setPlantFileKey(prev => prev + 1);
    });
  };

  const handleAddEquipment = (e) => {
    e.preventDefault();
    const equipName = equipForm.name;
    runAdminAction(
      () => adminAddEquipment({
        name: equipForm.name,
        category: equipForm.category,
        price: parseFloat(equipForm.price) || 0,
        stock: parseInt(equipForm.stock) || 0,
        transportCost: parseFloat(equipForm.transportCost) || 0,
        location: equipForm.location,
        image: equipForm.image || '/images/irrigation.webp',
        description: equipForm.description,
        specs: equipForm.specs || '100% naturel et fabriqué localement.'
      }),
      `Le matériel/produit "${equipName}" a été ajouté à la boutique !`
    ).then(() => {
      setEquipForm({
        name: '', category: 'Matériel Agricole', price: '', stock: '', transportCost: '', location: 'both',
        image: '', description: '', specs: ''
      });
      setEquipFileKey(prev => prev + 1);
    });
  };

  const handleAddTraining = (e) => {
    e.preventDefault();
    const trainingTitle = trainingForm.title;
    runAdminAction(
      () => adminAddTraining({
        title: trainingForm.title,
        location: trainingForm.location,
        duration: trainingForm.duration,
        date: trainingForm.date,
        price: parseFloat(trainingForm.price) || 0,
        availablePlaces: parseInt(trainingForm.availablePlaces) || 0,
        image: trainingForm.image || '/images/training.webp',
        description: trainingForm.description
      }),
      `La formation "${trainingTitle}" a été ajoutée avec succès !`
    ).then(() => {
      setTrainingForm({
        title: '', location: 'Mboro (Khondio)', duration: '2 jours (samedi - dimanche)', date: '',
        price: '', availablePlaces: '', image: '', description: ''
      });
      setTrainingFileKey(prev => prev + 1);
    });
  };

  const handleAddCamping = (e) => {
    e.preventDefault();
    const campingName = campingForm.name;
    runAdminAction(
      () => adminAddCampingSpot({
        name: campingForm.name,
        type: campingForm.type,
        price: parseFloat(campingForm.price) || 0,
        capacity: parseInt(campingForm.capacity) || 0,
        location: campingForm.location,
        image: campingForm.image || '/images/camping.webp',
        description: campingForm.description
      }),
      `L'hébergement "${campingName}" a été ajouté au camping !`
    ).then(() => {
      setCampingForm({
        name: '', type: 'Nu', price: '', capacity: '', location: 'Mboro', image: '', description: ''
      });
      setCampingFileKey(prev => prev + 1);
    });
  };

  const handleAddDenree = (e) => {
    e.preventDefault();
    const denreeName = denreeForm.name;
    runAdminAction(
      () => adminAddDenree({
        name: denreeForm.name,
        category: denreeForm.category,
        unite: denreeForm.unite,
        price: parseFloat(denreeForm.price) || 0,
        stock: parseFloat(denreeForm.stock) || 0,
        transportCost: parseFloat(denreeForm.transportCost) || 0,
        location: denreeForm.location,
        date_recolte: denreeForm.date_recolte || '',
        dlc: denreeForm.dlc || '',
        featured: denreeForm.featured === true,
        gallery: Array.isArray(denreeForm.gallery) ? denreeForm.gallery : [],
        image: denreeForm.image || '/images/garden.webp',
        description: denreeForm.description
      }),
      `La denrée "${denreeName}" a été ajoutée au Marché des Niayes !`
    ).then(() => {
      setDenreeForm({
        name: '', category: 'Légumes', unite: 'kg', price: '', stock: '', transportCost: '', location: 'both',
        date_recolte: '', dlc: '', featured: false, gallery: [],
        image: '', description: ''
      });
      setDenreeFileKey(prev => prev + 1);
    });
  };

  // Enregistrer les modifications d'un article édité
  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingItem) return;
    const { item, type } = editingItem;
    const messages = {
      plant: `La plante "${item.name}" a été mise à jour !`,
      equip: `L'équipement "${item.name}" a été mis à jour !`,
      training: `La formation "${item.title}" a été mise à jour !`,
      camping: `L'emplacement "${item.name}" a été mis à jour !`,
      denree: `La denrée "${item.name}" a été mise à jour !`,
    };
    const updates = {
      plant: () => adminUpdatePlant(item.id, item),
      equip: () => adminUpdateEquipment(item.id, item),
      training: () => adminUpdateTraining(item.id, item),
      camping: () => adminUpdateCampingSpot(item.id, item),
      denree: () => adminUpdateDenree(item.id, item),
    };
    runAdminAction(updates[type], messages[type]).then((ok) => {
      if (ok) setEditingItem(null);
    });
  };

  // Supprimer un article
  const handleDeleteItem = (id, name, type) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer "${name}" ?`)) return;
    const deleters = {
      plant: () => adminDeletePlant(id),
      equip: () => adminDeleteEquipment(id),
      training: () => adminDeleteTraining(id),
      camping: () => adminDeleteCampingSpot(id),
      denree: () => adminDeleteDenree(id),
    };
    runAdminAction(deleters[type], `L'article "${name}" a été supprimé avec succès.`);
  };

  if (!isLoggedIn) {
    return (
      <div className="section" style={{ backgroundColor: '#F5F7FA', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <SEO title="Connexion Administration" description="Accès sécurisé à l'espace d'administration de la Ferme Agroécologique des Niayes." noIndex />
        <div className="card" style={{ maxWidth: '400px', width: '100%', padding: '40px', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
          <LayoutDashboard size={48} color="var(--primary)" style={{ marginBottom: '20px' }} />
          <h1 style={{ marginBottom: '20px' }}>Accès Admin</h1>
          <form onSubmit={handleLogin}>
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <input
                type="email"
                className="form-control"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <input
                type="password"
                className="form-control"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p style={{ color: 'red', marginBottom: '20px' }}>{error}</p>}
            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px', fontSize: '1rem' }} disabled={loginLoading}>
              <LogIn size={20} style={{ marginRight: '8px' }} />
              {loginLoading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="section" style={{ backgroundColor: '#F5F7FA', minHeight: '100vh', paddingBottom: '80px' }}>
      <SEO title="Espace Administration" description="Tableau de bord d'administration de la Ferme Agroécologique des Niayes." noIndex />
      <div className="container">

        {/* En-tête admin épuré (ligne 1 : identité & actions rapides) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', backgroundColor: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <LayoutDashboard size={24} />
            </div>
            <div>
              <h1 style={{ margin: 0, color: 'var(--text-charcoal)', fontSize: 'clamp(1.4rem, 3vw, 2rem)', lineHeight: 1.15 }}>Espace administration</h1>
              {adminProfile?.email && (
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Connecté : <strong>{adminProfile.email}</strong>{' '}
                  <span className="badge" style={{ backgroundColor: '#E8F5E9', color: 'var(--primary)', marginLeft: '6px', fontSize: '0.72rem' }}>
                    {adminProfile.role || 'super_admin'}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              onClick={handleExport}
              style={{
                backgroundColor: 'var(--primary)', color: 'white',
                border: 'none', borderRadius: '10px', padding: '9px 14px',
                fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <Download size={16} /> Exporter
            </button>
            <button
              onClick={() => {
                if (window.confirm("Voulez-vous vider le cache et actualiser la plateforme ? Cela affichera toutes les corrections d'images et données immédiatement.")) {
                  localStorage.clear();
                  window.location.reload();
                }
              }}
              style={{
                backgroundColor: '#FFF3E0', color: '#E65100',
                border: '1px solid #FFCC80', borderRadius: '10px', padding: '9px 14px',
                fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <RefreshCw size={16} /> Vider le cache
            </button>
            <button
              onClick={handleLogout}
              style={{
                backgroundColor: 'white', color: '#D32F2F',
                border: '1px solid #FFCDD2', borderRadius: '10px', padding: '9px 14px',
                fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
              }}
            >
              <LogOut size={16} /> Déconnexion
            </button>
          </div>
        </div>

        {/* Barre d'onglets principaux */}
        <div className="card" style={{ padding: '12px 16px', marginBottom: '24px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveTab('dashboard')}
              style={{
                backgroundColor: activeTab === 'dashboard' ? 'var(--text-charcoal)' : '#F8FAFC',
                color: activeTab === 'dashboard' ? 'white' : 'var(--text-charcoal)',
                border: '1px solid var(--border-color)', borderRadius: '9px', padding: '9px 16px',
                fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '7px'
              }}
            >
              <LayoutDashboard size={16} /> Tableau de bord
            </button>
            <button
              onClick={() => setActiveTab('manage')}
              style={{
                backgroundColor: activeTab === 'manage' ? '#2E7D32' : '#F8FAFC',
                color: activeTab === 'manage' ? 'white' : 'var(--text-charcoal)',
                border: '1px solid var(--border-color)', borderRadius: '9px', padding: '9px 16px',
                fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '7px'
              }}
            >
              <Sliders size={16} /> Catalogue
            </button>
            <button
              onClick={() => { setActiveTab('content'); fillContent(contentCle); }}
              style={{
                backgroundColor: activeTab === 'content' ? '#1565C0' : '#F8FAFC',
                color: activeTab === 'content' ? 'white' : 'var(--text-charcoal)',
                border: '1px solid var(--border-color)', borderRadius: '9px', padding: '9px 16px',
                fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '7px'
              }}
            >
              <Globe size={16} /> Contenus (CMS)
            </button>
            <button
              onClick={() => { setActiveTab('notifications'); loadNotifications(); }}
              style={{
                backgroundColor: activeTab === 'notifications' ? '#E65100' : '#F8FAFC',
                color: activeTab === 'notifications' ? 'white' : 'var(--text-charcoal)',
                border: '1px solid var(--border-color)', borderRadius: '9px', padding: '9px 16px',
                fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '7px'
              }}
            >
              <Bell size={16} /> Notifications
              {unreadNotifications > 0 && (
                <span style={{ backgroundColor: '#D32F2F', color: 'white', borderRadius: '999px', padding: '1px 7px', fontSize: '0.72rem', fontWeight: 800 }}>
                  {unreadNotifications}
                </span>
              )}
            </button>
            {(!adminProfile || adminProfile.role === 'super_admin') && (
              <button
                onClick={handleOpenUsersTab}
                style={{
                  backgroundColor: activeTab === 'users' ? '#4A148C' : '#F8FAFC',
                  color: activeTab === 'users' ? 'white' : 'var(--text-charcoal)',
                  border: '1px solid var(--border-color)', borderRadius: '9px', padding: '9px 16px',
                  fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '7px'
                }}
              >
                <Shield size={16} /> Utilisateurs
              </button>
            )}
          </div>

          {/* Barre secondaire : ajouts rapides au catalogue */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginRight: '4px' }}>
              Ajouts rapides :
            </span>
            <button
              onClick={() => setActiveTab('product')}
              style={{
                backgroundColor: activeTab === 'product' ? 'var(--primary)' : 'white',
                color: activeTab === 'product' ? 'white' : 'var(--primary)',
                border: '1px solid var(--primary)', borderRadius: '999px', padding: '6px 14px',
                fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px'
              }}
            >
              <PlusCircle size={14} /> Produit / Plante
            </button>
            <button
              onClick={() => setActiveTab('denree')}
              style={{
                backgroundColor: activeTab === 'denree' ? '#00838F' : 'white',
                color: activeTab === 'denree' ? 'white' : '#00838F',
                border: '1px solid #00838F', borderRadius: '999px', padding: '6px 14px',
                fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px'
              }}
            >
              <ShoppingBag size={14} /> Denrée Marché
            </button>
            <button
              onClick={() => setActiveTab('training')}
              style={{
                backgroundColor: activeTab === 'training' ? '#E65100' : 'white',
                color: activeTab === 'training' ? 'white' : '#E65100',
                border: '1px solid #E65100', borderRadius: '999px', padding: '6px 14px',
                fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px'
              }}
            >
              <PlusCircle size={14} /> Formation
            </button>
            <button
              onClick={() => setActiveTab('camping')}
              style={{
                backgroundColor: activeTab === 'camping' ? 'var(--accent)' : 'white',
                color: activeTab === 'camping' ? 'white' : 'var(--accent)',
                border: '1px solid var(--accent)', borderRadius: '999px', padding: '6px 14px',
                fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px'
              }}
            >
              <PlusCircle size={14} /> Emplacement camping
            </button>
          </div>
        </div>

        {/* Message de succès géré dynamiquement */}
        {successMsg && (
          <div className="animate-slide" style={{
            backgroundColor: '#E8F5E9', borderLeft: '5px solid var(--primary)',
            padding: '16px 24px', borderRadius: '12px', color: '#1B5E20',
            fontWeight: 600, display: 'flex', alignItems: 'center', gap: '12px',
            marginBottom: '32px', boxShadow: '0 4px 14px rgba(0,0,0,0.05)'
          }}>
            <CheckCircle size={24} color="#1B5E20" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Message d'erreur d'opération (session expirée, serveur injoignable…) */}
        {actionError && (
          <div className="animate-slide" style={{
            backgroundColor: '#FDECEA', borderLeft: '5px solid #D32F2F',
            padding: '16px 24px', borderRadius: '12px', color: '#B71C1C',
            fontWeight: 600, display: 'flex', alignItems: 'center', gap: '12px',
            marginBottom: '32px', boxShadow: '0 4px 14px rgba(0,0,0,0.05)'
          }}>
            <X size={24} color="#B71C1C" />
            <span>{actionError}</span>
          </div>
        )}

        {/* ────────── CONTENU DES ONGLETS ────────── */}

        {activeTab === 'dashboard' && (
          <div className="animate-fade">
            {/* Chiffres clés */}
            <div className="grid-4" style={{ marginBottom: '40px' }}>
              {stats.map((stat, idx) => (
                <div key={idx} className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '20px', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.03)' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: stat.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {stat.icon}
                  </div>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>{stat.label}</span>
                    <h3 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-charcoal)', marginTop: '4px' }}>{stat.value}</h3>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid-2" style={{ gap: '30px' }}>
              {/* Dernières réservations Camping */}
              <div className="card" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '16px' }}>
                  <Tent size={24} color="var(--accent)" />
                  <h3 style={{ margin: 0, color: 'var(--text-charcoal)' }}>Dernières réservations camping</h3>
                </div>

                {reservations.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                      <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '12px 8px' }}>Client</th>
                          <th style={{ padding: '12px 8px' }}>Lieu</th>
                          <th style={{ padding: '12px 8px' }}>Dates</th>
                          <th style={{ padding: '12px 8px' }}>Total</th>
                          <th style={{ padding: '12px 8px' }}>Paiement</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reservations.map((booking, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '12px 8px', fontWeight: 600 }}>{booking.nom_client}<br/><span style={{fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'normal'}}>{booking.telephone_client}</span></td>
                            <td style={{ padding: '12px 8px' }}><span className="badge" style={{ backgroundColor: booking.ferme === 'Mboro' ? 'var(--primary-light)' : 'var(--accent-light)', color: booking.ferme === 'Mboro' ? 'var(--primary)' : 'var(--accent)' }}>{booking.ferme}</span></td>
                            <td style={{ padding: '12px 8px' }}>Du {formatDateOnly(booking.date_debut)}<br/>Au {formatDateOnly(booking.date_fin)}</td>
                            <td style={{ padding: '12px 8px', fontWeight: 700 }}>{Number(booking.montant_total || 0).toLocaleString('fr-FR')} F</td>
                            <td style={{ padding: '12px 8px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {paymentBadge(booking.statut_paiement)}
                                <select
                                  value={booking.statut_paiement || 'En attente'}
                                  onChange={(e) => handleStatusChange('reservations_camping', booking.id, e.target.value)}
                                  style={{ fontSize: '0.75rem', padding: '3px 6px', borderRadius: '6px', border: '1px solid var(--border-color)' }}
                                >
                                  {['En attente', 'Acompte', 'Payé', 'Partiel', 'Annulé'].map((st) => <option key={st} value={st}>{st}</option>)}
                                </select>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>Aucune réservation de camping récente.</p>
                )}
              </div>

              {/* Inscriptions Formations */}
              <div className="card" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '16px' }}>
                  <BookOpen size={24} color="#E65100" />
                  <h3 style={{ margin: 0, color: 'var(--text-charcoal)' }}>Dernières inscriptions formations</h3>
                </div>

                {inscriptions.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                      <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '12px 8px' }}>Participant</th>
                          <th style={{ padding: '12px 8px' }}>Contact</th>
                          <th style={{ padding: '12px 8px' }}>Formation</th>
                          <th style={{ padding: '12px 8px' }}>Paiement</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inscriptions.map((t, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '12px 8px', fontWeight: 600 }}>{t.nom_apprenant}</td>
                            <td style={{ padding: '12px 8px' }}>{t.telephone}<br/><span style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>{t.email}</span></td>
                            <td style={{ padding: '12px 8px', fontSize: '0.8rem', fontWeight: 500 }}>{t.formation_titre}</td>
                            <td style={{ padding: '12px 8px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {paymentBadge(t.statut_paiement)}
                                <select
                                  value={t.statut_paiement || 'En attente'}
                                  onChange={(e) => handleStatusChange('inscriptions_formations', t.id, e.target.value)}
                                  style={{ fontSize: '0.75rem', padding: '3px 6px', borderRadius: '6px', border: '1px solid var(--border-color)' }}
                                >
                                  {['En attente', 'Acompte', 'Payé', 'Partiel', 'Annulé'].map((st) => <option key={st} value={st}>{st}</option>)}
                                </select>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>Aucune inscription récente.</p>
                )}
              </div>

              {/* Commandes E-Commerce */}
              <div className="card" style={{ gridColumn: '1 / -1', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '16px' }}>
                  <ShoppingBag size={24} color="var(--primary)" />
                  <h3 style={{ margin: 0, color: 'var(--text-charcoal)' }}>Commandes pépinière & boutique</h3>
                </div>

                {orders.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                      <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '12px 8px' }}>ID commande</th>
                          <th style={{ padding: '12px 8px' }}>Client</th>
                          <th style={{ padding: '12px 8px' }}>Articles</th>
                          <th style={{ padding: '12px 8px' }}>Total</th>
                          <th style={{ padding: '12px 8px' }}>Paiement</th>
                          <th style={{ padding: '12px 8px' }}>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((o, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '12px 8px', fontWeight: 600, color: 'var(--primary)' }}>{o.id}</td>
                            <td style={{ padding: '12px 8px', fontWeight: 600 }}>{o.nom_client}<br/><span style={{fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'normal'}}>{o.telephone}</span></td>
                            <td style={{ padding: '12px 8px', fontSize: '0.8rem' }}>
                              {Array.isArray(o.items) && o.items.length > 0
                                ? o.items.map((item, i) => <div key={i} style={{ padding: '2px 0' }}>• {item.qty}x {item.name}</div>)
                                : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                            </td>
                            <td style={{ padding: '12px 8px', fontWeight: 700 }}>{Number(o.total || 0).toLocaleString('fr-FR')} F</td>
                            <td style={{ padding: '12px 8px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {paymentBadge(o.statut_paiement)}
                                <select
                                  value={o.statut_paiement || 'En attente'}
                                  onChange={(e) => handleStatusChange('commandes', o.id, e.target.value)}
                                  style={{ fontSize: '0.75rem', padding: '3px 6px', borderRadius: '6px', border: '1px solid var(--border-color)' }}
                                >
                                  {['En attente', 'Acompte', 'Payé', 'Partiel', 'Annulé'].map((st) => <option key={st} value={st}>{st}</option>)}
                                </select>
                              </div>
                            </td>
                            <td style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>{o.date || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>Aucune commande e-commerce.</p>
                )}
              </div>

              {/* Demandes de devis (Services) */}
              <div className="card" style={{ gridColumn: '1 / -1', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '16px' }}>
                  <Globe size={24} color="#1565C0" />
                  <h3 style={{ margin: 0, color: 'var(--text-charcoal)' }}>Demandes de devis (aménagements &amp; services)</h3>
                </div>

                {devis.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                      <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '12px 8px' }}>Demandeur</th>
                          <th style={{ padding: '12px 8px' }}>Structure</th>
                          <th style={{ padding: '12px 8px' }}>Contact</th>
                          <th style={{ padding: '12px 8px' }}>Service</th>
                          <th style={{ padding: '12px 8px' }}>Projet</th>
                          <th style={{ padding: '12px 8px' }}>Statut</th>
                          <th style={{ padding: '12px 8px' }}>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {devis.map((d, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '12px 8px', fontWeight: 600 }}>{d.nom_demandeur}</td>
                            <td style={{ padding: '12px 8px' }}>{d.entreprise_collectivite}</td>
                            <td style={{ padding: '12px 8px' }}>{d.telephone}<br/><span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{d.email}</span></td>
                            <td style={{ padding: '12px 8px' }}><span className="badge" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>{d.type_service}</span></td>
                            <td style={{ padding: '12px 8px', fontSize: '0.8rem', maxWidth: '320px' }}>{d.details_projet}</td>
                            <td style={{ padding: '12px 8px' }}>
                              <select
                                value={d.statut || 'Nouveau'}
                                onChange={(e) => handleStatusChange('demandes_devis', d.id, e.target.value)}
                                style={{ fontSize: '0.8rem', padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-color)', fontWeight: 600 }}
                              >
                                {['Nouveau', 'En cours', 'Traité', 'Refusé'].map((st) => <option key={st} value={st}>{st}</option>)}
                              </select>
                            </td>
                            <td style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>{formatDateOnly(d.date)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>Aucune demande de devis.</p>
                )}
              </div>

              {/* Demandes de partenariat */}
              <div className="card" style={{ gridColumn: '1 / -1', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '16px' }}>
                  <Users size={24} color="#2E7D32" />
                  <h3 style={{ margin: 0, color: 'var(--text-charcoal)' }}>Demandes de partenariat</h3>
                </div>

                {partenariats.length > 0 ? (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                      <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                          <th style={{ padding: '12px 8px' }}>Demandeur</th>
                          <th style={{ padding: '12px 8px' }}>Contact</th>
                          <th style={{ padding: '12px 8px' }}>Type</th>
                          <th style={{ padding: '12px 8px' }}>Message</th>
                          <th style={{ padding: '12px 8px' }}>Statut</th>
                          <th style={{ padding: '12px 8px' }}>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {partenariats.map((p, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '12px 8px', fontWeight: 600 }}>{p.nom_demandeur}</td>
                            <td style={{ padding: '12px 8px' }}>{p.telephone}<br/><span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.email}</span></td>
                            <td style={{ padding: '12px 8px' }}><span className="badge" style={{ backgroundColor: '#E8F5E9', color: '#2E7D32' }}>{p.type_partenariat}</span></td>
                            <td style={{ padding: '12px 8px', fontSize: '0.8rem', maxWidth: '320px' }}>{p.message}</td>
                            <td style={{ padding: '12px 8px' }}>
                              <select
                                value={p.statut || 'Nouveau'}
                                onChange={(e) => handleStatusChange('demandes_partenariat', p.id, e.target.value)}
                                style={{ fontSize: '0.8rem', padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--border-color)', fontWeight: 600 }}
                              >
                                {['Nouveau', 'En cours', 'Traité', 'Refusé'].map((st) => <option key={st} value={st}>{st}</option>)}
                              </select>
                            </td>
                            <td style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>{formatDateOnly(p.date)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>Aucune demande de partenariat.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Formulaire d'ajout de produit (Tab 2) ── */}
        {activeTab === 'product' && (
          <div className="card animate-fade" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <ShoppingBag size={28} color="var(--primary)" />
                <h2 style={{ margin: 0 }}>Ajouter un nouveau produit</h2>
              </div>
              
              {/* Type de produit */}
              <div style={{ display: 'flex', backgroundColor: '#F0F2F5', borderRadius: '999px', padding: '4px' }}>
                <button
                  onClick={() => setProductType('plant')}
                  style={{
                    backgroundColor: productType === 'plant' ? 'white' : 'transparent',
                    color: productType === 'plant' ? 'var(--primary)' : 'var(--text-muted)',
                    border: 'none', borderRadius: '999px', padding: '8px 20px', fontWeight: 700, cursor: 'pointer',
                    boxShadow: productType === 'plant' ? '0 2px 8px rgba(0,0,0,0.08)' : 'none'
                  }}
                >
                  Plante (Pépinière)
                </button>
                <button
                  onClick={() => setProductType('equipment')}
                  style={{
                    backgroundColor: productType === 'equipment' ? 'white' : 'transparent',
                    color: productType === 'equipment' ? 'var(--primary)' : 'var(--text-muted)',
                    border: 'none', borderRadius: '999px', padding: '8px 20px', fontWeight: 700, cursor: 'pointer',
                    boxShadow: productType === 'equipment' ? '0 2px 8px rgba(0,0,0,0.08)' : 'none'
                  }}
                >
                  Matériel & intrant (boutique)
                </button>
              </div>
            </div>

            {/* FORMULAIRE PLANTE */}
            {productType === 'plant' ? (
              <form onSubmit={handleAddPlant}>
                <div className="grid-2" style={{ gap: '24px' }}>
                  <div className="form-group">
                    <label className="form-label"><Tag size={16} style={{ marginRight: '6px' }} /> Nom de la plante</label>
                    <input 
                      type="text" className="form-control" placeholder="ex: Hibiscus Rouge" required
                      value={plantForm.name} onChange={e => setPlantForm({...plantForm, name: e.target.value})} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label"><BookOpen size={16} style={{ marginRight: '6px' }} /> Catégorie de plante</label>
                    <select 
                      className="form-control" value={plantForm.category}
                      onChange={e => setPlantForm({...plantForm, category: e.target.value})}
                    >
                      <option value="Aromatique & Médicinale">Aromatique & Médicinale</option>
                      <option value="Ornementale">Ornementale</option>
                      <option value="Fruitier & Maraîcher">Fruitier & Maraîcher</option>
                      <option value="Ombrage">Ombrage</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Prix (FCFA)</label>
                    <input 
                      type="number" className="form-control" placeholder="ex: 3500" required min="0"
                      value={plantForm.price} onChange={e => setPlantForm({...plantForm, price: e.target.value})} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Stock disponible (unités)</label>
                    <input 
                      type="number" className="form-control" placeholder="ex: 150" required min="0"
                      value={plantForm.stock} onChange={e => setPlantForm({...plantForm, stock: e.target.value})} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label"><Truck size={16} style={{ marginRight: '6px' }} /> Frais de transport (FCFA)</label>
                    <input 
                      type="number" className="form-control" placeholder="ex: 1500 (laisser 0 si gratuit)" min="0"
                      value={plantForm.transportCost} onChange={e => setPlantForm({...plantForm, transportCost: e.target.value})} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label"><Globe size={16} style={{ marginRight: '6px' }} /> Localisation / Site</label>
                    <select 
                      className="form-control" value={plantForm.location}
                      onChange={e => setPlantForm({...plantForm, location: e.target.value})}
                    >
                      <option value="both">Disponible sur les deux sites (Mboro et Ngaparou)</option>
                      <option value="mboro">Uniquement à Mboro (Khondio)</option>
                      <option value="ngaparou">Uniquement à Ngaparou (Mbour)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label"><Heart size={16} style={{ marginRight: '6px' }} /> Type de sol recommandé</label>
                    <input 
                      type="text" className="form-control" placeholder="ex: Sableux drainé, riche en compost"
                      value={plantForm.soil} onChange={e => setPlantForm({...plantForm, soil: e.target.value})} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label"><Droplets size={16} style={{ marginRight: '6px' }} /> Besoin en eau</label>
                    <select 
                      className="form-control" value={plantForm.water}
                      onChange={e => setPlantForm({...plantForm, water: e.target.value})}
                    >
                      <option value="faible">Faible (résistant à la sécheresse)</option>
                      <option value="moyen">Moyen (arrosage modéré régulier)</option>
                      <option value="fort">Fort (arrosage fréquent abondant)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label"><Sun size={16} style={{ marginRight: '6px' }} /> Exposition au soleil</label>
                    <select 
                      className="form-control" value={plantForm.sun}
                      onChange={e => setPlantForm({...plantForm, sun: e.target.value})}
                    >
                      <option value="plein-soleil">Plein soleil</option>
                      <option value="mi-ombre">Mi-ombre</option>
                      <option value="ombre">Ombre</option>
                    </select>
                  </div>
                </div>

                {/* Champ Illustration (URL ou Fichier) */}
                <div className="form-group" style={{ marginTop: '24px' }}>
                  <label className="form-label"><Image size={16} style={{ marginRight: '6px' }} /> Illustration (Photo)</label>
                  
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                    <button
                      type="button" onClick={() => setPlantUploadMethod('url')}
                      style={{
                        backgroundColor: plantUploadMethod === 'url' ? 'var(--primary-light)' : 'white',
                        color: plantUploadMethod === 'url' ? 'var(--primary)' : 'var(--text-charcoal)',
                        border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                        fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer'
                      }}
                    >
                      Lien URL de l'image
                    </button>
                    <button
                      type="button" onClick={() => setPlantUploadMethod('file')}
                      style={{
                        backgroundColor: plantUploadMethod === 'file' ? 'var(--primary-light)' : 'white',
                        color: plantUploadMethod === 'file' ? 'var(--primary)' : 'var(--text-charcoal)',
                        border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                        fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                      }}
                    >
                      <Upload size={14} /> Téléverser un fichier local
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ flexGrow: 1 }}>
                      {plantUploadMethod === 'url' ? (
                        <input 
                          type="url" className="form-control" placeholder="Laissez vide pour image par défaut, ou collez le lien d'image"
                          value={plantForm.image} onChange={e => setPlantForm({...plantForm, image: e.target.value})} 
                        />
                      ) : (
                        <div style={{ position: 'relative' }}>
                          <input 
                            key={plantFileKey}
                            type="file" accept="image/*" className="form-control" style={{ padding: '8px 12px' }}
                            onChange={e => handleFileChange(e, 'plant')} 
                          />
                        </div>
                      )}
                    </div>
                    {plantForm.image && (
                      <div style={{ width: '56px', height: '56px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                        <img src={plantForm.image} alt="Aperçu" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '24px' }}>
                  <label className="form-label">Description courte de la plante</label>
                  <textarea 
                    className="form-control" rows="3" required placeholder="ex: Arbuste au feuillage caduc produisant de grandes fleurs rouges de toute beauté..."
                    value={plantForm.description} onChange={e => setPlantForm({...plantForm, description: e.target.value})}
                  ></textarea>
                </div>

                <div className="form-group" style={{ marginTop: '24px' }}>
                  <label className="form-label">Conseils de culture & d'entretien</label>
                  <textarea 
                    className="form-control" rows="3" placeholder="ex: Pailler le pied en saison sèche. Tailler légèrement après la première floraison."
                    value={plantForm.tips} onChange={e => setPlantForm({...plantForm, tips: e.target.value})}
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary" style={{ marginTop: '32px', width: '100%', padding: '14px', fontSize: '1.05rem', display: 'flex', justifyContent: 'center', gap: '8px' }}>
                  <Sparkles size={20} /> Enregistrer la plante dans le catalogue
                </button>
              </form>
            ) : (
              // FORMULAIRE EQUIPEMENT / MATERIEL
              <form onSubmit={handleAddEquipment}>
                <div className="grid-2" style={{ gap: '24px' }}>
                  <div className="form-group">
                    <label className="form-label"><Tag size={16} style={{ marginRight: '6px' }} /> Nom de l'article</label>
                    <input 
                      type="text" className="form-control" placeholder="ex: Brouette renforcée" required
                      value={equipForm.name} onChange={e => setEquipForm({...equipForm, name: e.target.value})} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label"><BookOpen size={16} style={{ marginRight: '6px' }} /> Catégorie de produit</label>
                    <select 
                      className="form-control" value={equipForm.category}
                      onChange={e => setEquipForm({...equipForm, category: e.target.value})}
                    >
                      <option value="Matériel Agricole">Matériel Agricole</option>
                      <option value="Fertilisants">Fertilisants / Terreaux</option>
                      <option value="Apiculture">Apiculture</option>
                      <option value="Transformation">Produits de Transformation</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Prix de vente (FCFA)</label>
                    <input 
                      type="number" className="form-control" placeholder="ex: 18000" required min="0"
                      value={equipForm.price} onChange={e => setEquipForm({...equipForm, price: e.target.value})} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Stock disponible (unités)</label>
                    <input 
                      type="number" className="form-control" placeholder="ex: 45" required min="0"
                      value={equipForm.stock} onChange={e => setEquipForm({...equipForm, stock: e.target.value})} 
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label"><Truck size={16} style={{ marginRight: '6px' }} /> Frais de transport (FCFA)</label>
                    <input 
                      type="number" className="form-control" placeholder="ex: 2000 (laisser 0 si gratuit)" min="0"
                      value={equipForm.transportCost} onChange={e => setEquipForm({...equipForm, transportCost: e.target.value})} 
                    />
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label"><Globe size={16} style={{ marginRight: '6px' }} /> Disponibilité géographique</label>
                    <select 
                      className="form-control" value={equipForm.location}
                      onChange={e => setEquipForm({...equipForm, location: e.target.value})}
                    >
                      <option value="both">Disponible sur les deux sites (Mboro et Ngaparou)</option>
                      <option value="mboro">Uniquement à la ferme de Mboro (Khondio)</option>
                      <option value="ngaparou">Uniquement à Ngaparou (Mbour)</option>
                    </select>
                  </div>
                </div>

                {/* Champ Illustration pour équipement */}
                <div className="form-group" style={{ marginTop: '24px' }}>
                  <label className="form-label"><Image size={16} style={{ marginRight: '6px' }} /> Illustration (Photo)</label>
                  
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                    <button
                      type="button" onClick={() => setEquipUploadMethod('url')}
                      style={{
                        backgroundColor: equipUploadMethod === 'url' ? 'var(--primary-light)' : 'white',
                        color: equipUploadMethod === 'url' ? 'var(--primary)' : 'var(--text-charcoal)',
                        border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                        fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer'
                      }}
                    >
                      Lien URL de l'image
                    </button>
                    <button
                      type="button" onClick={() => setEquipUploadMethod('file')}
                      style={{
                        backgroundColor: equipUploadMethod === 'file' ? 'var(--primary-light)' : 'white',
                        color: equipUploadMethod === 'file' ? 'var(--primary)' : 'var(--text-charcoal)',
                        border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                        fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                      }}
                    >
                      <Upload size={14} /> Téléverser un fichier local
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ flexGrow: 1 }}>
                      {equipUploadMethod === 'url' ? (
                        <input 
                          type="url" className="form-control" placeholder="Coller le lien de l'image (laisser vide pour photo par défaut)"
                          value={equipForm.image} onChange={e => setEquipForm({...equipForm, image: e.target.value})} 
                        />
                      ) : (
                        <div style={{ position: 'relative' }}>
                          <input 
                            key={equipFileKey}
                            type="file" accept="image/*" className="form-control" style={{ padding: '8px 12px' }}
                            onChange={e => handleFileChange(e, 'equip')} 
                          />
                        </div>
                      )}
                    </div>
                    {equipForm.image && (
                      <div style={{ width: '56px', height: '56px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                        <img src={equipForm.image} alt="Aperçu" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '24px' }}>
                  <label className="form-label">Description du produit</label>
                  <textarea 
                    className="form-control" rows="3" required placeholder="Décrivez l'utilité, la provenance ou la composition..."
                    value={equipForm.description} onChange={e => setEquipForm({...equipForm, description: e.target.value})}
                  ></textarea>
                </div>

                <div className="form-group" style={{ marginTop: '24px' }}>
                  <label className="form-label">Spécifications techniques / Dimensions / Matériau</label>
                  <textarea 
                    className="form-control" rows="3" placeholder="ex: Cuve en polyéthylène haute densité, châssis tubulaire en acier traité antirouille."
                    value={equipForm.specs} onChange={e => setEquipForm({...equipForm, specs: e.target.value})}
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary" style={{ marginTop: '32px', width: '100%', padding: '14px', fontSize: '1.05rem', display: 'flex', justifyContent: 'center', gap: '8px' }}>
                  <Sparkles size={20} /> Enregistrer l'article dans la boutique
                </button>
              </form>
            )}
          </div>
        )}

        {/* ── Formulaire d'ajout de formation (Tab 3) ── */}
        {activeTab === 'training' && (
          <div className="card animate-fade" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '32px' }}>
              <BookOpen size={28} color="#E65100" />
              <h2 style={{ margin: 0 }}>Ajouter une session de formation</h2>
            </div>

            <form onSubmit={handleAddTraining}>
              <div className="grid-2" style={{ gap: '24px' }}>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Intitulé de la formation</label>
                  <input 
                    type="text" className="form-control" placeholder="ex: Apiculture pratique et récolte éco-responsable" required
                    value={trainingForm.title} onChange={e => setTrainingForm({...trainingForm, title: e.target.value})} 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label"><Globe size={16} style={{ marginRight: '6px' }} /> Lieu d'enseignement</label>
                  <select 
                    className="form-control" value={trainingForm.location}
                    onChange={e => setTrainingForm({...trainingForm, location: e.target.value})}
                  >
                    <option value="Mboro (Khondio)">Mboro (Khondio) - Région de Thiès</option>
                    <option value="Ngaparou (Mbour)">Ngaparou (Mbour) - Petite-Côte</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Durée & Horaires</label>
                  <input 
                    type="text" className="form-control" placeholder="ex: 2 jours (samedi - dimanche)" required
                    value={trainingForm.duration} onChange={e => setTrainingForm({...trainingForm, duration: e.target.value})} 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Dates de la session</label>
                  <input 
                    type="text" className="form-control" placeholder="ex: 18 - 19 Juillet 2026" required
                    value={trainingForm.date} onChange={e => setTrainingForm({...trainingForm, date: e.target.value})} 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tarif de participation (FCFA)</label>
                  <input 
                    type="number" className="form-control" placeholder="ex: 45000" required min="0"
                    value={trainingForm.price} onChange={e => setTrainingForm({...trainingForm, price: e.target.value})} 
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label">Nombre de places disponibles</label>
                  <input 
                    type="number" className="form-control" placeholder="ex: 12" required min="1"
                    value={trainingForm.availablePlaces} onChange={e => setTrainingForm({...trainingForm, availablePlaces: e.target.value})} 
                  />
                </div>
              </div>

              {/* Champ Illustration pour formation */}
              <div className="form-group" style={{ marginTop: '24px' }}>
                <label className="form-label"><Image size={16} style={{ marginRight: '6px' }} /> Illustration (Photo)</label>
                
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  <button
                    type="button" onClick={() => setTrainingUploadMethod('url')}
                    style={{
                      backgroundColor: trainingUploadMethod === 'url' ? 'var(--primary-light)' : 'white',
                      color: trainingUploadMethod === 'url' ? 'var(--primary)' : 'var(--text-charcoal)',
                      border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                      fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    Lien URL de l'image
                  </button>
                  <button
                    type="button" onClick={() => setTrainingUploadMethod('file')}
                    style={{
                      backgroundColor: trainingUploadMethod === 'file' ? 'var(--primary-light)' : 'white',
                      color: trainingUploadMethod === 'file' ? 'var(--primary)' : 'var(--text-charcoal)',
                      border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                      fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                    }}
                  >
                    <Upload size={14} /> Téléverser un fichier local
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <div style={{ flexGrow: 1 }}>
                    {trainingUploadMethod === 'url' ? (
                      <input 
                        type="url" className="form-control" placeholder="Coller le lien de l'image (ou laisser vide)"
                        value={trainingForm.image} onChange={e => setTrainingForm({...trainingForm, image: e.target.value})} 
                      />
                    ) : (
                      <div style={{ position: 'relative' }}>
                        <input 
                          key={trainingFileKey}
                          type="file" accept="image/*" className="form-control" style={{ padding: '8px 12px' }}
                          onChange={e => handleFileChange(e, 'training')} 
                        />
                      </div>
                    )}
                  </div>
                  {trainingForm.image && (
                    <div style={{ width: '56px', height: '56px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                      <img src={trainingForm.image} alt="Aperçu" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '24px' }}>
                <label className="form-label">Description du programme de formation</label>
                <textarea 
                  className="form-control" rows="4" required placeholder="Décrivez en quelques lignes le programme pédagogique, les travaux pratiques prévus et ce que les élèves obtiendront..."
                  value={trainingForm.description} onChange={e => setTrainingForm({...trainingForm, description: e.target.value})}
                ></textarea>
              </div>

              <button type="submit" className="btn" style={{ backgroundColor: '#E65100', color: 'white', marginTop: '32px', width: '100%', padding: '14px', fontSize: '1.05rem', display: 'flex', justifyContent: 'center', gap: '8px', boxShadow: '0 6px 18px rgba(230,81,0,0.25)' }}>
                <Sparkles size={20} /> Publier la session de formation
              </button>
            </form>
          </div>
        )}

        {/* ── Formulaire d'ajout de camping (Tab 4) ── */}
        {activeTab === 'camping' && (
          <div className="card animate-fade" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '32px' }}>
              <Tent size={28} color="var(--accent)" />
              <h2 style={{ margin: 0 }}>Ajouter un emplacement de camping</h2>
            </div>

            <form onSubmit={handleAddCamping}>
              <div className="grid-2" style={{ gap: '24px' }}>
                <div className="form-group">
                  <label className="form-label">Nom de l'hébergement / emplacement</label>
                  <input 
                    type="text" className="form-control" placeholder="ex: Tente bulle sous les étoiles" required
                    value={campingForm.name} onChange={e => setCampingForm({...campingForm, name: e.target.value})} 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Type d'hébergement</label>
                  <select 
                    className="form-control" value={campingForm.type}
                    onChange={e => setCampingForm({...campingForm, type: e.target.value})}
                  >
                    <option value="Nu">Emplacement Nu (Client apporte sa tente)</option>
                    <option value="Equipe">Tente Équipée (Fournie et montée)</option>
                    <option value="Collectif">Hébergement collectif / Dortoir éco</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Prix de la nuitée (FCFA)</label>
                  <input 
                    type="number" className="form-control" placeholder="ex: 12000" required min="0"
                    value={campingForm.price} onChange={e => setCampingForm({...campingForm, price: e.target.value})} 
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Capacité d'accueil maximale (personnes)</label>
                  <input 
                    type="number" className="form-control" placeholder="ex: 4" required min="1"
                    value={campingForm.capacity} onChange={e => setCampingForm({...campingForm, capacity: e.target.value})} 
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label"><Globe size={16} style={{ marginRight: '6px' }} /> Pôle Camping / Localisation</label>
                  <select 
                    className="form-control" value={campingForm.location}
                    onChange={e => setCampingForm({...campingForm, location: e.target.value})}
                  >
                    <option value="Mboro">Mboro (Khondio) - Cadre boisé sauvage & océan</option>
                    <option value="Ngaparou">Ngaparou (Mbour) - Oasis fleurie confort & Petite-Côte</option>
                  </select>
                </div>
              </div>

              {/* Champ Illustration pour camping */}
              <div className="form-group" style={{ marginTop: '24px' }}>
                <label className="form-label"><Image size={16} style={{ marginRight: '6px' }} /> Illustration (Photo)</label>
                
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  <button
                    type="button" onClick={() => setCampingUploadMethod('url')}
                    style={{
                      backgroundColor: campingUploadMethod === 'url' ? 'var(--primary-light)' : 'white',
                      color: campingUploadMethod === 'url' ? 'var(--primary)' : 'var(--text-charcoal)',
                      border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                      fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    Lien URL de l'image
                  </button>
                  <button
                    type="button" onClick={() => setCampingUploadMethod('file')}
                    style={{
                      backgroundColor: campingUploadMethod === 'file' ? 'var(--primary-light)' : 'white',
                      color: campingUploadMethod === 'file' ? 'var(--primary)' : 'var(--text-charcoal)',
                      border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                      fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                    }}
                  >
                    <Upload size={14} /> Téléverser un fichier local
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <div style={{ flexGrow: 1 }}>
                    {campingUploadMethod === 'url' ? (
                      <input 
                        type="url" className="form-control" placeholder="Coller le lien de l'image (ou laisser vide pour photo par défaut)"
                        value={campingForm.image} onChange={e => setCampingForm({...campingForm, image: e.target.value})} 
                      />
                    ) : (
                      <div style={{ position: 'relative' }}>
                        <input 
                          key={campingFileKey}
                          type="file" accept="image/*" className="form-control" style={{ padding: '8px 12px' }}
                          onChange={e => handleFileChange(e, 'camping')} 
                        />
                      </div>
                    )}
                  </div>
                  {campingForm.image && (
                    <div style={{ width: '56px', height: '56px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                      <img src={campingForm.image} alt="Aperçu" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '24px' }}>
                <label className="form-label">Description de l'hébergement</label>
                <textarea 
                  className="form-control" rows="4" required placeholder="Décrivez le confort, le type d'ombrage, les équipements inclus (électricité solaire, douches, literie)..."
                  value={campingForm.description} onChange={e => setCampingForm({...campingForm, description: e.target.value})}
                ></textarea>
              </div>

              <button type="submit" className="btn" style={{ backgroundColor: 'var(--accent)', color: 'white', marginTop: '32px', width: '100%', padding: '14px', fontSize: '1.05rem', display: 'flex', justifyContent: 'center', gap: '8px', boxShadow: '0 6px 18px rgba(216,67,21,0.25)' }}>
                <Sparkles size={20} /> Publier l'emplacement de camping
              </button>
            </form>
          </div>
        )}
        {/* ── Formulaire d'ajout de denrée alimentaire (Marché) ── */}
        {activeTab === 'denree' && (
          <div className="card animate-fade" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '32px' }}>
              <ShoppingBag size={28} color="#00838F" />
              <div>
                <h2 style={{ margin: 0 }}>Ajouter une denrée alimentaire</h2>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Légumes, viandes, poissons, fruits, œufs, miel… La denrée apparaît immédiatement sur la page « Le Marché des Niayes ».
                </p>
              </div>
            </div>

            <form onSubmit={handleAddDenree}>
              <div className="grid-2" style={{ gap: '24px' }}>
                <div className="form-group">
                  <label className="form-label"><Tag size={16} style={{ marginRight: '6px' }} /> Nom de la denrée</label>
                  <input
                    type="text" className="form-control" placeholder="ex: Tomates fraîches des Niayes" required
                    value={denreeForm.name} onChange={e => setDenreeForm({...denreeForm, name: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Catégorie alimentaire</label>
                  <select
                    className="form-control" value={denreeForm.category}
                    onChange={e => setDenreeForm({...denreeForm, category: e.target.value})}
                  >
                    <option value="Légumes">🥕 Légumes</option>
                    <option value="Viandes">🍗 Viandes</option>
                    <option value="Poissons">🐟 Poissons</option>
                    <option value="Fruits">🥭 Fruits</option>
                    <option value="Œufs & volailles">🥚 Œufs & volailles</option>
                    <option value="Produits de la ruche">🍯 Produits de la ruche</option>
                    <option value="Céréales & légumineuses">🌾 Céréales & légumineuses</option>
                    <option value="Herbes & aromates">🌿 Herbes & aromates</option>
                    <option value="Autres denrées">🧺 Autres denrées</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Unité de vente</label>
                  <select
                    className="form-control" value={denreeForm.unite}
                    onChange={e => setDenreeForm({...denreeForm, unite: e.target.value})}
                  >
                    <option value="kg">Kilogramme (kg)</option>
                    <option value="botte">Botte</option>
                    <option value="pièce">Pièce</option>
                    <option value="barquette">Barquette</option>
                    <option value="pot">Pot</option>
                    <option value="sac">Sac</option>
                    <option value="litre">Litre</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Prix FCFA / unité</label>
                  <input
                    type="number" className="form-control" placeholder="ex: 1200" required min="0"
                    value={denreeForm.price} onChange={e => setDenreeForm({...denreeForm, price: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Quantité disponible (en unités de vente)</label>
                  <input
                    type="number" className="form-control" placeholder="ex: 50" required min="0" step="any"
                    value={denreeForm.stock} onChange={e => setDenreeForm({...denreeForm, stock: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label"><Truck size={16} style={{ marginRight: '6px' }} /> Frais de livraison (FCFA, 0 = gratuit)</label>
                  <input
                    type="number" className="form-control" placeholder="ex: 500" min="0"
                    value={denreeForm.transportCost} onChange={e => setDenreeForm({...denreeForm, transportCost: e.target.value})}
                  />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label"><Globe size={16} style={{ marginRight: '6px' }} /> Ferme productrice</label>
                  <select
                    className="form-control" value={denreeForm.location}
                    onChange={e => setDenreeForm({...denreeForm, location: e.target.value})}
                  >
                    <option value="both">Disponible sur les deux fermes (Mboro et Ngaparou)</option>
                    <option value="mboro">Uniquement à la ferme de Mboro (Khondio)</option>
                    <option value="ngaparou">Uniquement à la ferme de Ngaparou (Mbour)</option>
                  </select>
                </div>
              </div>

              {/* Photo de la denrée */}
              <div className="form-group" style={{ marginTop: '24px' }}>
                <label className="form-label"><Image size={16} style={{ marginRight: '6px' }} /> Photo de la denrée (URL ou fichier local compressé automatiquement)</label>

                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  <button
                    type="button" onClick={() => setDenreeUploadMethod('url')}
                    style={{
                      backgroundColor: denreeUploadMethod === 'url' ? 'var(--primary-light)' : 'white',
                      color: denreeUploadMethod === 'url' ? 'var(--primary)' : 'var(--text-charcoal)',
                      border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                      fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    Lien URL de l'image
                  </button>
                  <button
                    type="button" onClick={() => setDenreeUploadMethod('file')}
                    style={{
                      backgroundColor: denreeUploadMethod === 'file' ? 'var(--primary-light)' : 'white',
                      color: denreeUploadMethod === 'file' ? 'var(--primary)' : 'var(--text-charcoal)',
                      border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                      fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                    }}
                  >
                    <Upload size={14} /> Téléverser un fichier local
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <div style={{ flexGrow: 1 }}>
                    {denreeUploadMethod === 'url' ? (
                      <input
                        type="url" className="form-control" placeholder="Coller le lien de l'image (laisser vide pour photo par défaut)"
                        value={denreeForm.image} onChange={e => setDenreeForm({...denreeForm, image: e.target.value})}
                      />
                    ) : (
                      <input
                        key={denreeFileKey}
                        type="file" accept="image/*" className="form-control" style={{ padding: '8px 12px' }}
                        onChange={e => handleFileChange(e, 'denree')}
                      />
                    )}
                  </div>
                  {denreeForm.image && (
                    <div style={{ width: '56px', height: '56px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)', flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                      <img src={denreeForm.image} alt="Aperçu" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '24px' }}>
                <label className="form-label">Description de la denrée</label>
                <textarea
                  className="form-control" rows="3" required placeholder="Ex : Tomates cultivées en agroécologie, récoltées à maturité le matin même, sans pesticides de synthèse..."
                  value={denreeForm.description} onChange={e => setDenreeForm({...denreeForm, description: e.target.value})}
                ></textarea>
              </div>

              {/* ─── Fraîcheur & mise en avant ─── */}
              <div className="form-group" style={{ marginTop: '24px', backgroundColor: '#F0F7F4', borderRadius: '12px', padding: '16px 20px', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                  <Sparkles size={16} color="#00838F" />
                  <span style={{ fontWeight: 800, color: '#00838F', fontSize: '0.95rem' }}>Récolte & mise en avant</span>
                </div>
                <div className="grid-2" style={{ gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Date de récolte</label>
                    <input
                      type="date" className="form-control"
                      value={denreeForm.date_recolte} onChange={e => setDenreeForm({...denreeForm, date_recolte: e.target.value})}
                    />
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Laissez vide si non applicable.</p>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date limite de consommation (DLC)</label>
                    <input
                      type="date" className="form-control"
                      value={denreeForm.dlc} onChange={e => setDenreeForm({...denreeForm, dlc: e.target.value})}
                    />
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>Optionnel selon la denrée.</p>
                  </div>
                </div>
                <div className="form-group" style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="checkbox" checked={denreeForm.featured === true} onChange={e => setDenreeForm({...denreeForm, featured: e.target.checked})}
                    style={{ width: '18px', height: '18px', accentColor: '#00838F' }}
                  />
                  <label style={{ margin: 0, fontWeight: 700, color: 'var(--text-charcoal)', cursor: 'pointer' }}>
                    Mettre en avant comme « Produit du moment » sur le Marché
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Photos supplémentaires de la galerie (URLs séparées par une virgule)</label>
                  <textarea
                    className="form-control" rows="2"
                    placeholder="https://…/photo1.jpg, https://…/photo2.jpg"
                    value={Array.isArray(denreeForm.gallery) ? denreeForm.gallery.join(', ') : ''}
                    onChange={e => setDenreeForm({...denreeForm, gallery: e.target.value.split(',').map(u => u.trim()).filter(Boolean)})}
                  ></textarea>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>La première photo de la galerie s'affiche en vignette sur la fiche produit.</p>
                </div>
              </div>

              <button type="submit" className="btn" style={{ backgroundColor: '#00838F', color: 'white', marginTop: '32px', width: '100%', padding: '14px', fontSize: '1.05rem', display: 'flex', justifyContent: 'center', gap: '8px', boxShadow: '0 6px 18px rgba(0,131,143,0.25)' }}>
                <Sparkles size={20} /> Publier la denrée sur le Marché
              </button>
            </form>
          </div>
        )}

        {/* ── Onglet Gestion du Catalogue (Tab 5) ── */}
        {activeTab === 'manage' && (
          <div className="card animate-fade" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Sliders size={28} color="#2E7D32" />
                <div>
                  <h2 style={{ margin: 0 }}>Gestion du catalogue & articles</h2>
                  <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.9rem' }}>Modifiez ou supprimez n'importe quel article présent sur la plateforme.</p>
                </div>
              </div>

              {/* Sous-onglets de catégories */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setManageSubTab('plant')}
                  style={{
                    backgroundColor: manageSubTab === 'plant' ? 'var(--primary)' : '#F0F0F0',
                    color: manageSubTab === 'plant' ? 'white' : 'var(--text-charcoal)',
                    border: 'none', borderRadius: '6px', padding: '8px 16px', fontWeight: 700, cursor: 'pointer'
                  }}
                >
                  Plantes ({plants.length})
                </button>
                <button
                  onClick={() => setManageSubTab('equip')}
                  style={{
                    backgroundColor: manageSubTab === 'equip' ? 'var(--primary)' : '#F0F0F0',
                    color: manageSubTab === 'equip' ? 'white' : 'var(--text-charcoal)',
                    border: 'none', borderRadius: '6px', padding: '8px 16px', fontWeight: 700, cursor: 'pointer'
                  }}
                >
                  Matériel ({equipment.length})
                </button>
                <button
                  onClick={() => setManageSubTab('training')}
                  style={{
                    backgroundColor: manageSubTab === 'training' ? '#E65100' : '#F0F0F0',
                    color: manageSubTab === 'training' ? 'white' : 'var(--text-charcoal)',
                    border: 'none', borderRadius: '6px', padding: '8px 16px', fontWeight: 700, cursor: 'pointer'
                  }}
                >
                  Formations ({trainings.length})
                </button>
                <button
                  onClick={() => setManageSubTab('camping')}
                  style={{
                    backgroundColor: manageSubTab === 'camping' ? 'var(--accent)' : '#F0F0F0',
                    color: manageSubTab === 'camping' ? 'white' : 'var(--text-charcoal)',
                    border: 'none', borderRadius: '6px', padding: '8px 16px', fontWeight: 700, cursor: 'pointer'
                  }}
                >
                  Camping ({campingSpots.length})
                </button>
                <button
                  onClick={() => setManageSubTab('denree')}
                  style={{
                    backgroundColor: manageSubTab === 'denree' ? '#00838F' : '#F0F0F0',
                    color: manageSubTab === 'denree' ? 'white' : 'var(--text-charcoal)',
                    border: 'none', borderRadius: '6px', padding: '8px 16px', fontWeight: 700, cursor: 'pointer'
                  }}
                >
                  Denrées ({denrees.length})
                </button>
              </div>
            </div>

            {/* LISTE DES PLANTES */}
            {manageSubTab === 'plant' && (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px' }}>Photo</th>
                      <th style={{ padding: '12px' }}>Nom de la plante</th>
                      <th style={{ padding: '12px' }}>Catégorie</th>
                      <th style={{ padding: '12px' }}>Prix</th>
                      <th style={{ padding: '12px' }}>Stock</th>
                      <th style={{ padding: '12px' }}>Transport</th>
                      <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plants.map(p => (
                      <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px' }}>
                          <img src={p.image} alt={p.name} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/images/garden.webp'; }} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                        </td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{p.name}</td>
                        <td style={{ padding: '12px' }}>{p.category}</td>
                        <td style={{ padding: '12px', fontWeight: 700, color: 'var(--primary)' }}>{p.price.toLocaleString('fr-FR')} F</td>
                        <td style={{ padding: '12px' }}>
                          <span className="badge" style={{ backgroundColor: p.stock > 0 ? '#E8F5E9' : '#FFEBEE', color: p.stock > 0 ? '#2E7D32' : '#C62828' }}>
                            {p.stock > 0 ? `${p.stock} en stock` : 'Rupture'}
                          </span>
                        </td>
                        <td style={{ padding: '12px' }}>{p.transportCost ? `${p.transportCost.toLocaleString('fr-FR')} F` : 'Gratuit'}</td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <button onClick={() => setEditingItem({ item: { ...p }, type: 'plant' })} style={{ border: 'none', backgroundColor: '#E3F2FD', color: '#1565C0', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, marginRight: '8px' }}>
                            <Edit size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Éditer
                          </button>
                          <button onClick={() => handleDeleteItem(p.id, p.name, 'plant')} style={{ border: 'none', backgroundColor: '#FFEBEE', color: '#C62828', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>
                            <Trash2 size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* LISTE DU MATERIEL */}
            {manageSubTab === 'equip' && (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px' }}>Photo</th>
                      <th style={{ padding: '12px' }}>Nom du matériel</th>
                      <th style={{ padding: '12px' }}>Catégorie</th>
                      <th style={{ padding: '12px' }}>Prix</th>
                      <th style={{ padding: '12px' }}>Stock</th>
                      <th style={{ padding: '12px' }}>Transport</th>
                      <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {equipment.map(e => (
                      <tr key={e.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px' }}>
                          <img src={e.image} alt={e.name} onError={(err) => { err.currentTarget.onerror = null; err.currentTarget.src = '/images/irrigation.webp'; }} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                        </td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{e.name}</td>
                        <td style={{ padding: '12px' }}>{e.category}</td>
                        <td style={{ padding: '12px', fontWeight: 700, color: 'var(--primary)' }}>{e.price.toLocaleString('fr-FR')} F</td>
                        <td style={{ padding: '12px' }}>
                          <span className="badge" style={{ backgroundColor: e.stock > 0 ? '#E8F5E9' : '#FFEBEE', color: e.stock > 0 ? '#2E7D32' : '#C62828' }}>
                            {e.stock > 0 ? `${e.stock} en stock` : 'Rupture'}
                          </span>
                        </td>
                        <td style={{ padding: '12px' }}>{e.transportCost ? `${e.transportCost.toLocaleString('fr-FR')} F` : 'Gratuit'}</td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <button onClick={() => setEditingItem({ item: { ...e }, type: 'equip' })} style={{ border: 'none', backgroundColor: '#E3F2FD', color: '#1565C0', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, marginRight: '8px' }}>
                            <Edit size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Éditer
                          </button>
                          <button onClick={() => handleDeleteItem(e.id, e.name, 'equip')} style={{ border: 'none', backgroundColor: '#FFEBEE', color: '#C62828', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>
                            <Trash2 size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* LISTE DES FORMATIONS */}
            {manageSubTab === 'training' && (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px' }}>Photo</th>
                      <th style={{ padding: '12px' }}>Intitulé formation</th>
                      <th style={{ padding: '12px' }}>Lieu</th>
                      <th style={{ padding: '12px' }}>Prix</th>
                      <th style={{ padding: '12px' }}>Places dispo</th>
                      <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trainings.map(t => (
                      <tr key={t.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px' }}>
                          <img src={t.image} alt={t.title} onError={(err) => { err.currentTarget.onerror = null; err.currentTarget.src = '/images/training.webp'; }} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                        </td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{t.title}</td>
                        <td style={{ padding: '12px' }}>{t.location}</td>
                        <td style={{ padding: '12px', fontWeight: 700, color: '#E65100' }}>{t.price.toLocaleString('fr-FR')} F</td>
                        <td style={{ padding: '12px' }}>
                          <span className="badge" style={{ backgroundColor: t.availablePlaces > 0 ? '#FFF3E0' : '#FFEBEE', color: t.availablePlaces > 0 ? '#E65100' : '#C62828' }}>
                            {t.availablePlaces > 0 ? `${t.availablePlaces} places` : 'Complet'}
                          </span>
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <button onClick={() => setEditingItem({ item: { ...t }, type: 'training' })} style={{ border: 'none', backgroundColor: '#E3F2FD', color: '#1565C0', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, marginRight: '8px' }}>
                            <Edit size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Éditer
                          </button>
                          <button onClick={() => handleDeleteItem(t.id, t.title, 'training')} style={{ border: 'none', backgroundColor: '#FFEBEE', color: '#C62828', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>
                            <Trash2 size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* LISTE DES CAMPINGS */}
            {manageSubTab === 'camping' && (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px' }}>Photo</th>
                      <th style={{ padding: '12px' }}>Nom hébergement</th>
                      <th style={{ padding: '12px' }}>Lieu</th>
                      <th style={{ padding: '12px' }}>Prix / nuit</th>
                      <th style={{ padding: '12px' }}>Capacité</th>
                      <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campingSpots.map(c => (
                      <tr key={c.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px' }}>
                          <img src={c.image} alt={c.name} onError={(err) => { err.currentTarget.onerror = null; err.currentTarget.src = '/images/camping.webp'; }} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                        </td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{c.name}</td>
                        <td style={{ padding: '12px' }}>{c.location}</td>
                        <td style={{ padding: '12px', fontWeight: 700, color: 'var(--accent)' }}>{c.price.toLocaleString('fr-FR')} F</td>
                        <td style={{ padding: '12px' }}>{c.capacity} personnes</td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <button onClick={() => setEditingItem({ item: { ...c }, type: 'camping' })} style={{ border: 'none', backgroundColor: '#E3F2FD', color: '#1565C0', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, marginRight: '8px' }}>
                            <Edit size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Éditer
                          </button>
                          <button onClick={() => handleDeleteItem(c.id, c.name, 'camping')} style={{ border: 'none', backgroundColor: '#FFEBEE', color: '#C62828', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>
                            <Trash2 size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* LISTE DES DENRÉES ALIMENTAIRES */}
            {manageSubTab === 'denree' && (
              denrees.length === 0 ? (
                <div className="card text-center" style={{ padding: '48px', border: 'none', backgroundColor: 'var(--bg-sand)' }}>
                  <ShoppingBag size={48} color="var(--text-muted)" style={{ marginBottom: '16px' }} />
                  <h3 style={{ marginBottom: '12px' }}>Aucune denrée publiée</h3>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>
                    Utilisez l'onglet « Ajouter une denrée » pour publier vos premiers produits alimentaires sur le Marché des Niayes.
                  </p>
                  <button className="btn btn-primary" onClick={() => setActiveTab('denree')}>
                    <PlusCircle size={18} style={{ marginRight: '6px' }} /> Ajouter une denrée
                  </button>
                </div>
              ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                      <th style={{ padding: '12px' }}>Photo</th>
                      <th style={{ padding: '12px' }}>Nom de la denrée</th>
                      <th style={{ padding: '12px' }}>Catégorie</th>
                      <th style={{ padding: '12px' }}>Prix / unité</th>
                      <th style={{ padding: '12px' }}>Stock</th>
                      <th style={{ padding: '12px' }}>Ferme</th>
                      <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {denrees.map(d => (
                      <tr key={d.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px' }}>
                          <img src={d.image} alt={d.name} onError={(err) => { err.currentTarget.onerror = null; err.currentTarget.src = '/images/garden.webp'; }} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }} />
                        </td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{d.name}</td>
                        <td style={{ padding: '12px' }}>{d.category}</td>
                        <td style={{ padding: '12px', fontWeight: 700, color: '#00838F' }}>{d.price.toLocaleString('fr-FR')} F / {d.unite || 'kg'}</td>
                        <td style={{ padding: '12px' }}>
                          <span className="badge" style={{ backgroundColor: d.stock > 0 ? '#E8F5E9' : '#FFEBEE', color: d.stock > 0 ? '#2E7D32' : '#C62828' }}>
                            {d.stock > 0 ? `${d.stock} ${d.unite || 'u.'}` : 'Rupture'}
                          </span>
                        </td>
                        <td style={{ padding: '12px' }}>{d.location === 'both' ? 'Les 2 fermes' : (d.location === 'mboro' ? 'Mboro' : 'Ngaparou')}</td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <button onClick={() => setEditingItem({ item: { ...d }, type: 'denree' })} style={{ border: 'none', backgroundColor: '#E3F2FD', color: '#1565C0', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, marginRight: '8px' }}>
                            <Edit size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Éditer
                          </button>
                          <button onClick={() => handleDeleteItem(d.id, d.name, 'denree')} style={{ border: 'none', backgroundColor: '#FFEBEE', color: '#C62828', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>
                            <Trash2 size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              )
            )}
          </div>
        )}

        {/* ── ONGLET CONTENUS DU SITE (CMS : textes, images, vidéos) ── */}
        {activeTab === 'content' && (
          <div className="card animate-fade" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px', marginBottom: '32px', flexWrap: 'wrap' }}>
              <Globe size={28} color="var(--primary)" />
              <h2 style={{ margin: 0, color: 'var(--text-charcoal)' }}>Contenus du site</h2>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                Modifiez les textes, images et vidéos affichés sur chaque page. Les changements sont visibles immédiatement par tous les visiteurs.
              </p>
            </div>

            <form onSubmit={handleContentSave}>
              <div className="form-group">
                <label className="form-label"><Globe size={16} style={{ marginRight: '6px' }} /> Section à modifier</label>
                <select className="form-control" value={contentCle} onChange={(e) => handleContentKeyChange(e.target.value)}>
                  {CMS_CONTENT.map((c) => (
                    <option key={c.cle} value={c.cle}>{c.label}</option>
                  ))}
                </select>
              </div>

              {currentContentDef.type === 'hero' ? (
                <>
                  <div className="grid-2" style={{ gap: '24px' }}>
                    <div className="form-group">
                      <label className="form-label">Badge (petit texte au-dessus du titre)</label>
                      <input
                        type="text" className="form-control" placeholder="ex: Agroécologie & écotourisme"
                        value={contentForm.badge || ''}
                        onChange={(e) => handleContentField('badge', e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Titre principal</label>
                      <input
                        type="text" className="form-control" placeholder="ex: Cultivons l'avenir"
                        value={contentForm.title || ''}
                        onChange={(e) => handleContentField('title', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Sous-titre (paragraphe descriptif)</label>
                    <textarea
                      className="form-control" rows="3"
                      value={contentForm.subtitle || ''}
                      onChange={(e) => handleContentField('subtitle', e.target.value)}
                    ></textarea>
                  </div>
                  {/* IMAGE */}
                  <div className="form-group">
                    <label className="form-label"><Image size={16} style={{ marginRight: '6px' }} /> Image de fond</label>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                      <button
                        type="button" onClick={() => setContentUploadMethod('url')}
                        style={{
                          backgroundColor: contentUploadMethod === 'url' ? 'var(--primary-light)' : 'white',
                          color: contentUploadMethod === 'url' ? 'var(--primary)' : 'var(--text-charcoal)',
                          border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                          fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer'
                        }}
                      >
                        Coller un lien (URL)
                      </button>
                      <button
                        type="button" onClick={() => setContentUploadMethod('file')}
                        style={{
                          backgroundColor: contentUploadMethod === 'file' ? 'var(--primary-light)' : 'white',
                          color: contentUploadMethod === 'file' ? 'var(--primary)' : 'var(--text-charcoal)',
                          border: '1px solid var(--border-color)', borderRadius: '6px', padding: '6px 14px',
                          fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px'
                        }}
                      >
                        <Upload size={14} /> Téléverser un fichier local
                      </button>
                    </div>
                    {contentUploadMethod === 'url' ? (
                      <input
                        type="text" className="form-control" placeholder="https://exemple.com/photo.jpg (ou /images/ma-photo.jpg)"
                        value={contentForm.image || ''}
                        onChange={(e) => handleContentField('image', e.target.value)}
                      />
                    ) : (
                      <input
                        key={contentImageFileKey} type="file" className="form-control" accept="image/*"
                        onChange={handleContentImageFile}
                      />
                    )}
                    {contentForm.image && (
                      <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={contentForm.image} alt="Aperçu"
                          style={{ width: '120px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color)' }}
                        />
                        <button
                          type="button" onClick={() => handleContentField('image', '')}
                          style={{ border: 'none', background: 'none', color: '#D32F2F', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem' }}
                        >
                          <X size={14} style={{ verticalAlign: '-2px' }} /> Retirer l'image
                        </button>
                      </div>
                    )}
                  </div>

                  {/* VIDÉO */}
                  <div className="form-group">
                    <label className="form-label"><Film size={16} style={{ marginRight: '6px' }} /> Vidéo de fond (optionnelle — remplace l'image)</label>
                    <input
                      type="text" className="form-control" placeholder="Lien direct vers la vidéo (https://…/video.mp4) ou utilisez le bouton ci-dessous"
                      value={contentForm.video || ''}
                      onChange={(e) => handleContentField('video', e.target.value)}
                    />
                    <input
                      key={contentVideoFileKey} type="file" className="form-control" accept="video/*"
                      onChange={handleContentVideoFile}
                      style={{ marginTop: '10px' }}
                    />
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                      Fichier local accepté jusqu'à 8 Mo. Pour une vidéo plus longue, hébergez-la (YouTube, Google Drive, CDN…) et collez le lien direct.
                    </p>
                    {contentForm.video && (
                      <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <video
                          src={contentForm.video} muted loop autoPlay playsInline
                          style={{ width: '160px', height: '90px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color)' }}
                        />
                        <button
                          type="button" onClick={() => { handleContentField('video', ''); setContentVideoFileKey((k) => k + 1); }}
                          style={{ border: 'none', background: 'none', color: '#D32F2F', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem' }}
                        >
                          <X size={14} style={{ verticalAlign: '-2px' }} /> Retirer la vidéo
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="form-group">
                  <label className="form-label">Contenu (format JSON)</label>
                  <textarea
                    className="form-control" rows="10" style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}
                    value={contentJson}
                    onChange={(e) => setContentJson(e.target.value)}
                  ></textarea>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                    Modifiez les valeurs entre guillemets. Le JSON doit rester valide (vérifiez les virgules et accolades).
                  </p>
                  {(() => {
                    try { JSON.parse(contentJson || '{}'); return null; }
                    catch { return <p style={{ fontSize: '0.85rem', color: '#D32F2F', fontWeight: 700 }}>⚠️ JSON invalide — la sauvegarde échouera tant que la syntaxe n'est pas corrigée.</p>; }
                  })()}
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ marginTop: '24px', width: '100%', padding: '14px', fontSize: '1.05rem', display: 'flex', justifyContent: 'center', gap: '8px' }}>
                <Sparkles size={20} /> Enregistrer et publier
              </button>
            </form>
          </div>
        )}

        {/* ── MODALE DE MODIFICATION D'UN ARTICLE ── */}
        {editingItem && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }}>
            <div className="card animate-slide" style={{ width: '100%', maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto', margin: '20px', padding: '32px', position: 'relative' }}>
              <button onClick={() => setEditingItem(null)} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={24} />
              </button>

              <h2 style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Edit size={24} color="var(--primary)" /> Modifier l'article
              </h2>

              <form onSubmit={handleSaveEdit}>
                <div className="grid-2" style={{ gap: '20px' }}>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Titre / Nom</label>
                    <input
                      type="text" className="form-control" required
                      value={editingItem.item.name || editingItem.item.title || ''}
                      onChange={e => {
                        const val = e.target.value;
                        setEditingItem(prev => ({
                          ...prev,
                          item: { ...prev.item, name: val, title: val }
                        }));
                      }}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Prix (FCFA)</label>
                    <input
                      type="number" className="form-control" required min="0"
                      value={editingItem.item.price || 0}
                      onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, price: parseFloat(e.target.value) || 0 } }))}
                    />
                  </div>

                  {/* Stock ou Places disponibles */}
                  {(editingItem.type === 'plant' || editingItem.type === 'equip' || editingItem.type === 'denree') && (
                    <div className="form-group">
                      <label className="form-label">Stock disponible</label>
                      <input
                        type="number" className="form-control" required min="0" step="any"
                        value={editingItem.item.stock || 0}
                        onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, stock: parseFloat(e.target.value) || 0 } }))}
                      />
                    </div>
                  )}

                  {editingItem.type === 'denree' && (
                    <div className="form-group">
                      <label className="form-label">Unité de vente</label>
                      <select
                        className="form-control"
                        value={editingItem.item.unite || 'kg'}
                        onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, unite: e.target.value } }))}
                      >
                        <option value="kg">Kilogramme (kg)</option>
                        <option value="botte">Botte</option>
                        <option value="pièce">Pièce</option>
                        <option value="barquette">Barquette</option>
                        <option value="pot">Pot</option>
                        <option value="sac">Sac</option>
                        <option value="litre">Litre</option>
                      </select>
                    </div>
                  )}

                  {editingItem.type === 'denree' && (
                    <div className="form-group">
                      <label className="form-label">Catégorie alimentaire</label>
                      <select
                        className="form-control"
                        value={editingItem.item.category || 'Légumes'}
                        onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, category: e.target.value } }))}
                      >
                        <option value="Légumes">🥕 Légumes</option>
                        <option value="Viandes">🍗 Viandes</option>
                        <option value="Poissons">🐟 Poissons</option>
                        <option value="Fruits">🥭 Fruits</option>
                        <option value="Œufs & volailles">🥚 Œufs & volailles</option>
                        <option value="Produits de la ruche">🍯 Produits de la ruche</option>
                        <option value="Céréales & légumineuses">🌾 Céréales & légumineuses</option>
                        <option value="Herbes & aromates">🌿 Herbes & aromates</option>
                        <option value="Autres denrées">🧺 Autres denrées</option>
                      </select>
                    </div>
                  )}

                  {(editingItem.type === 'plant' || editingItem.type === 'equip' || editingItem.type === 'denree') && (
                    <div className="form-group">
                      <label className="form-label"><Truck size={16} style={{ marginRight: '4px' }} /> Frais de transport (FCFA)</label>
                      <input
                        type="number" className="form-control" min="0"
                        value={editingItem.item.transportCost || 0}
                        onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, transportCost: parseFloat(e.target.value) || 0 } }))}
                      />
                    </div>
                  )}

                  {editingItem.type === 'training' && (
                    <div className="form-group">
                      <label className="form-label">Places disponibles</label>
                      <input
                        type="number" className="form-control" required min="0"
                        value={editingItem.item.availablePlaces || 0}
                        onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, availablePlaces: parseInt(e.target.value) || 0 } }))}
                      />
                    </div>
                  )}

                  {editingItem.type === 'camping' && (
                    <div className="form-group">
                      <label className="form-label">Capacité (personnes)</label>
                      <input
                        type="number" className="form-control" required min="1"
                        value={editingItem.item.capacity || 1}
                        onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, capacity: parseInt(e.target.value) || 1 } }))}
                      />
                    </div>
                  )}
                </div>

                <div className="form-group" style={{ marginTop: '16px' }}>
                  <label className="form-label"><Image size={16} style={{ marginRight: '4px' }} /> Photo / Illustration (URL ou Fichier)</label>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <input
                      type="text" className="form-control" placeholder="URL de l'image"
                      value={editingItem.item.image || ''}
                      onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, image: e.target.value } }))}
                    />
                    <input
                      type="file" accept="image/*" style={{ fontSize: '0.8rem' }}
                      onChange={e => handleFileChange(e, 'edit')}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: '16px' }}>
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control" rows="3" required
                    value={editingItem.item.description || ''}
                    onChange={e => setEditingItem(prev => ({ ...prev, item: { ...prev.item, description: e.target.value } }))}
                  ></textarea>
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                  <button type="submit" className="btn btn-primary" style={{ flexGrow: 1, padding: '12px' }}>
                    Enregistrer les modifications
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setEditingItem(null)} style={{ padding: '12px' }}>
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="card animate-fade" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-charcoal)' }}>
                <Bell size={22} color="#E65100" /> Notifications ({unreadNotifications} non lue{unreadNotifications > 1 ? 's' : ''})
              </h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => loadNotifications()} style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
                  Actualiser
                </button>
                {unreadNotifications > 0 && (
                  <button type="button" className="btn btn-primary" onClick={() => markAllNotificationsRead()} style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
                    Tout marquer comme lu
                  </button>
                )}
              </div>
            </div>
            {notifications.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap',
                      padding: '14px 18px', borderRadius: '10px',
                      backgroundColor: n.lu ? '#F8FAFC' : '#FFF8E1',
                      border: `1px solid ${n.lu ? 'var(--border-color)' : '#FFB74D'}`
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-charcoal)' }}>{n.titre}</div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: '4px' }}>{n.message}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '4px' }}>
                        {n.type} {n.created_at ? `• ${String(n.created_at).slice(0, 16).replace('T', ' ')}` : ''}
                      </div>
                    </div>
                    {!n.lu && (
                      <button type="button" className="btn btn-secondary" onClick={() => markNotificationRead(n.id)} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                        Marquer lu
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '30px' }}>Aucune notification pour le moment.</p>
            )}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="card animate-fade" style={{ border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', padding: '32px' }}>
            <SEO title="Administration — Utilisateurs" description="Gestion des comptes administrateurs." noIndex />
            <h2 style={{ margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-charcoal)' }}>
              <Shield size={22} color="#4A148C" /> Comptes administrateurs
            </h2>
            <form onSubmit={handleCreateAdminUser} autoComplete="off" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '28px', padding: '20px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid var(--border-color)' }}>
              <input className="form-control" name="new_admin_name" autoComplete="off" placeholder="Nom complet" required value={newUserForm.nom} onChange={(e) => setNewUserForm((f) => ({ ...f, nom: e.target.value }))} />
              <input className="form-control" name="new_admin_email" autoComplete="off" type="email" placeholder="Nouvel email admin" required value={newUserForm.email} onChange={(e) => setNewUserForm((f) => ({ ...f, email: e.target.value }))} />
              <input className="form-control" name="new_admin_pass" autoComplete="new-password" type="password" minLength={8} placeholder="Mot de passe (8+ car.)" required value={newUserForm.password} onChange={(e) => setNewUserForm((f) => ({ ...f, password: e.target.value }))} />
              <select className="form-control" value={newUserForm.role} onChange={(e) => setNewUserForm((f) => ({ ...f, role: e.target.value }))}>
                <option value="editeur">Éditeur</option>
                <option value="lecteur">Lecteur</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <button type="submit" className="btn btn-primary" disabled={userFormLoading} style={{ padding: '10px 16px' }}>
                {userFormLoading ? 'Création…' : 'Ajouter le compte'}
              </button>
            </form>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px 8px' }}>Nom</th>
                    <th style={{ padding: '10px 8px' }}>Email</th>
                    <th style={{ padding: '10px 8px' }}>Rôle</th>
                    <th style={{ padding: '10px 8px' }}>Statut</th>
                    <th style={{ padding: '10px 8px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(Array.isArray(adminUsers) ? adminUsers : []).map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '10px 8px', fontWeight: 600 }}>{u.nom || '—'}</td>
                      <td style={{ padding: '10px 8px' }}>{u.email}</td>
                      <td style={{ padding: '10px 8px' }}><span className="badge" style={{ backgroundColor: '#F3E5F5', color: '#4A148C' }}>{u.role}</span></td>
                      <td style={{ padding: '10px 8px' }}>{u.actif ? 'Actif' : 'Désactivé'}</td>
                      <td style={{ padding: '10px 8px', display: 'flex', gap: '8px' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => handleToggleAdminUser(u)} style={{ padding: '5px 10px', fontSize: '0.8rem' }}>
                          {u.actif ? 'Désactiver' : 'Activer'}
                        </button>
                        <button type="button" onClick={() => handleDeleteAdminUser(u)} style={{ padding: '5px 10px', fontSize: '0.8rem', borderRadius: '6px', border: '1px solid #D32F2F', backgroundColor: '#FDECEA', color: '#D32F2F', cursor: 'pointer' }}>
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Admin;
